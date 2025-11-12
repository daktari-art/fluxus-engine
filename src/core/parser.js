// FILENAME: src/core/parser.js
// Fluxus Language Graph Parser v7.5 - FIXED MULTI-LINE ARRAY PARSING

const generateUUID = () => `node_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`;

export class GraphParser {
    constructor() {
        this.connectionTypes = {
            '|': 'PIPE_FLOW',
            '->': 'POOL_READ_FLOW',
            '<-': 'POOL_WRITE_FLOW'
        };

        this.debugMode = process.env.FLUXUS_PARSER_DEBUG === 'true';
    }

    /**
     * Main parsing entry point - converts Fluxus source to AST
     */
    parse(sourceCode) {
        const ast = {
            nodes: [],
            connections: [],
            pools: {},
            imports: [],
            functions: {},
            liveStreams: [],
            finiteStreams: [],
            metadata: {
                sourceLines: 0,
                parsedAt: new Date().toISOString(),
                version: '4.3.0'
            }
        };

        // 🎯 CRITICAL FIX: Pre-process to join multi-line array/object literals
        const processedSource = this.preprocessMultiLineLiterals(sourceCode);
        const lines = this.preprocessSource(processedSource);
        ast.metadata.sourceLines = lines.length;

        let currentPipeline = null;

        for (const { line, lineNum } of lines) {
            try {
                // Handle imports
                if (this.isImport(line)) {
                    this.parseImport(line, lineNum, ast);
                    continue;
                }

                // Handle pool declarations
                if (this.isPoolDeclaration(line)) {
                    this.parsePoolDeclaration(line, lineNum, ast);
                    continue;
                }

                // Handle stream pipelines with continuation detection
                if (this.isStreamPipeline(line)) {
                    currentPipeline = this.parseStreamPipeline(line, lineNum, ast, currentPipeline);
                } else if (this.isPipelineContinuation(line) && currentPipeline) {
                    // Continue existing pipeline
                    currentPipeline = this.extendPipeline(line, lineNum, ast, currentPipeline);
                } else {
                    // Reset pipeline
                    currentPipeline = null;
                }

            } catch (error) {
                this.logParseError(lineNum, line, error.message);
            }
        }

        this.validateAST(ast);
        return ast;
    }

    /**
     * 🎯 CRITICAL FIX: Join multi-line array and object literals
     */
    preprocessMultiLineLiterals(sourceCode) {
        const lines = sourceCode.split('\n');
        const processedLines = [];
        let inLiteral = false;
        let literalBuffer = '';
        let literalType = ''; // 'array' or 'object'
        let braceDepth = 0;
        let bracketDepth = 0;

        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();

            // Skip empty lines and comments during literal joining
            if (!line || line.startsWith('#')) {
                if (inLiteral) {
                    literalBuffer += ' '; // Preserve line structure with space
                } else {
                    processedLines.push(line);
                }
                continue;
            }

            // Check if we're starting or in a multi-line literal
            if (!inLiteral) {
                // Check if this line starts an array or object literal
                if (line.startsWith('~ [') || line.startsWith('~ {')) {
                    inLiteral = true;
                    literalType = line.startsWith('~ [') ? 'array' : 'object';
                    literalBuffer = line;
                    braceDepth = 0;
                    bracketDepth = 0;
                    
                    // Count opening braces/brackets
                    for (const char of line) {
                        if (char === '[') bracketDepth++;
                        if (char === ']') bracketDepth--;
                        if (char === '{') braceDepth++;
                        if (char === '}') braceDepth--;
                    }
                    continue;
                } else {
                    processedLines.push(line);
                }
            } else {
                // We're inside a multi-line literal
                literalBuffer += ' ' + line;
                
                // Update brace/bracket depth
                for (const char of line) {
                    if (char === '[') bracketDepth++;
                    if (char === ']') bracketDepth--;
                    if (char === '{') braceDepth++;
                    if (char === '}') braceDepth--;
                }

                // Check if literal is complete
                if ((literalType === 'array' && bracketDepth === 0 && braceDepth === 0) ||
                    (literalType === 'object' && braceDepth === 0 && bracketDepth === 0)) {
                    processedLines.push(literalBuffer);
                    inLiteral = false;
                    literalBuffer = '';
                }
            }
        }

        // Handle case where literal continues to end of file
        if (inLiteral) {
            processedLines.push(literalBuffer);
        }

        return processedLines.join('\n');
    }

    /**
     * Parse stream pipelines with proper multi-line support
     */
    parseStreamPipeline(line, lineNum, ast, currentPipeline = null) {
        const pipelineId = currentPipeline?.id || generateUUID();
        const parts = this.splitPipeline(line);
        
        if (parts.length === 0) return currentPipeline;

        let previousNodeId = currentPipeline?.lastNodeId || null;

        for (let i = 0; i < parts.length; i++) {
            const part = parts[i].trim();
            if (!part) continue;

            let currentNode = null;

            // Handle stream source
            if (part.startsWith('~')) {
                const isLive = part.startsWith('~?');
                const valuePart = part.substring(isLive ? 2 : 1).trim();

                currentNode = {
                    id: generateUUID(),
                    pipelineId: pipelineId,
                    type: isLive ? 'STREAM_SOURCE_LIVE' : 'STREAM_SOURCE_FINITE',
                    name: isLive ? 'LIVE_SOURCE' : 'FINITE_SOURCE',
                    value: valuePart,
                    line: lineNum,
                    isTerminal: false
                };

                ast.nodes.push(currentNode);

                if (isLive) {
                    ast.liveStreams.push(currentNode.id);
                } else {
                    ast.finiteStreams.push(currentNode.id);
                }

            } 
            // Handle operators (including print)
            else {
                currentNode = this.parseOperator(part, lineNum, pipelineId);
                ast.nodes.push(currentNode);
            }

            // Create connection from previous node to current node
            if (previousNodeId && currentNode) {
                const connection = {
                    id: generateUUID(),
                    from: previousNodeId,
                    to: currentNode.id,
                    type: this.connectionTypes['|'],
                    line: lineNum
                };
                ast.connections.push(connection);
            }

            // Update previous node for next iteration
            if (currentNode) {
                previousNodeId = currentNode.id;
            }
        }

        return {
            id: pipelineId,
            lastNodeId: previousNodeId,
            lineNum: lineNum
        };
    }

    /**
     * Continue an existing pipeline
     */
    extendPipeline(line, lineNum, ast, currentPipeline) {
        // Remove the pipe character and parse as continuation
        const continuationLine = line.substring(1).trim();
        return this.parseStreamPipeline(continuationLine, lineNum, ast, currentPipeline);
    }

    /**
     * Parse operator with arguments
     */
    parseOperator(part, lineNum, pipelineId) {
        let name = part;
        let args = [];

        // Handle operators with parentheses like "print()"
        if (part.includes('(') && part.includes(')')) {
            const openParen = part.indexOf('(');
            const closeParen = part.lastIndexOf(')');

            if (openParen < closeParen) {
                name = part.substring(0, openParen).trim();
                const argString = part.substring(openParen + 1, closeParen).trim();

                if (argString) {
                    args = this.parseArgs(argString);
                }
            }
        }

        const isTerminal = this.isTerminalOperator(name);

        return {
            id: generateUUID(),
            pipelineId: pipelineId,
            type: 'FUNCTION_OPERATOR',
            name: name,
            args: args,
            value: part,
            line: lineNum,
            isTerminal: isTerminal
        };
    }

    /**
     * Enhanced argument parsing with array/object literal support
     */
    parseArgs(argString) {
        if (!argString.trim()) return [];

        const args = [];
        let current = '';
        let inQuotes = false;
        let quoteChar = null;
        let parenDepth = 0;
        let bracketDepth = 0;
        let braceDepth = 0;

        for (let i = 0; i < argString.length; i++) {
            const char = argString[i];

            // Handle quotes
            if (char === '"' || char === "'") {
                if (!inQuotes) {
                    inQuotes = true;
                    quoteChar = char;
                } else if (char === quoteChar) {
                    inQuotes = false;
                    quoteChar = null;
                }
            }

            // Handle brackets/parens/braces (when not in quotes)
            if (!inQuotes) {
                if (char === '(') parenDepth++;
                if (char === ')') parenDepth--;
                if (char === '[') bracketDepth++;
                if (char === ']') bracketDepth--;
                if (char === '{') braceDepth++;
                if (char === '}') braceDepth--;
            }

            // Split on comma when not in quotes or nested structures
            if (char === ',' && !inQuotes && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
                if (current.trim()) {
                    args.push(this.cleanArgument(current.trim()));
                }
                current = '';
            } else {
                current += char;
            }
        }

        // Add the last argument
        if (current.trim()) {
            args.push(this.cleanArgument(current.trim()));
        }

        return args;
    }

    /**
     * Enhanced argument cleaning with array/object literal preservation
     */
    cleanArgument(arg) {
        // Don't process array/object literals - they'll be parsed by the engine
        if ((arg.startsWith('[') && arg.endsWith(']')) || 
            (arg.startsWith('{') && arg.endsWith('}'))) {
            return arg;
        }

        // Remove surrounding quotes if present for simple strings
        if ((arg.startsWith("'") && arg.endsWith("'")) ||
            (arg.startsWith('"') && arg.endsWith('"'))) {
            return arg.slice(1, -1);
        }

        return arg;
    }

    /**
     * Split pipeline by pipes, handling quoted strings and nested structures
     */
    splitPipeline(line) {
        const parts = [];
        let current = '';
        let inQuotes = false;
        let quoteChar = null;
        let parenDepth = 0;
        let bracketDepth = 0;
        let braceDepth = 0;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            // Handle quotes
            if (char === '"' || char === "'") {
                if (!inQuotes) {
                    inQuotes = true;
                    quoteChar = char;
                } else if (char === quoteChar) {
                    inQuotes = false;
                    quoteChar = null;
                }
            }

            // Handle brackets/parens/braces (when not in quotes)
            if (!inQuotes) {
                if (char === '(') parenDepth++;
                if (char === ')') parenDepth--;
                if (char === '[') bracketDepth++;
                if (char === ']') bracketDepth--;
                if (char === '{') braceDepth++;
                if (char === '}') braceDepth--;
            }

            // Split on pipe when not in quotes or nested structures
            if (char === '|' && !inQuotes && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
                if (current.trim()) {
                    parts.push(current.trim());
                }
                current = '';
            } else {
                current += char;
            }
        }

        // Add the last part
        if (current.trim()) {
            parts.push(current.trim());
        }

        return parts;
    }

    isTerminalOperator(operatorName) {
        const terminalOps = ['print', 'to_pool', 'ui_render', 'write_file'];
        return terminalOps.includes(operatorName);
    }

    isStreamPipeline(line) {
        return line.startsWith('~');
    }

    isPipelineContinuation(line) {
        return line.startsWith('|');
    }

    // ==================== EXISTING METHODS ====================

    preprocessSource(sourceCode) {
        const lines = sourceCode.split('\n');
        const processed = [];
        let inMultilineComment = false;

        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();

            // Skip empty lines
            if (!line) continue;

            // Handle multiline comments
            if (inMultilineComment) {
                if (line.includes('*/')) {
                    inMultilineComment = false;
                    line = line.substring(line.indexOf('*/') + 2).trim();
                } else {
                    continue;
                }
            }

            // Check for multiline comment start
            if (line.includes('/*')) {
                inMultilineComment = true;
                line = line.substring(0, line.indexOf('/*')).trim();
                if (!line) continue;
            }

            // Remove single-line comments
            const commentIndex = line.indexOf('#');
            if (commentIndex !== -1) {
                line = line.substring(0, commentIndex).trim();
            }

            // Remove JavaScript-style comments
            const jsCommentIndex = line.indexOf('//');
            if (jsCommentIndex !== -1) {
                line = line.substring(0, jsCommentIndex).trim();
            }

            if (line) {
                processed.push({ line, lineNum: i + 1 });
            }
        }

        return processed;
    }

    isImport(line) {
        return line.startsWith('FLOW') || line.startsWith('IMPORT') || line.startsWith('FROM') || line.startsWith('import ');
    }

    isPoolDeclaration(line) {
        return line.includes('<|>') && line.startsWith('let ');
    }

    parseImport(line, lineNum, ast) {
        if (line.startsWith('import ')) {
            const importMatch = line.match(/import\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
            if (importMatch) {
                ast.imports.push(importMatch[1]);
            }
        }
    }

    parsePoolDeclaration(line, lineNum, ast) {
        const match = line.match(/let\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*<\|>\s*(.*)/);
        if (match) {
            const poolName = match[1];
            let initialValue = match[2].trim() || 'null';

            ast.pools[poolName] = {
                id: generateUUID(),
                name: poolName,
                initial: initialValue,
                line: lineNum,
                value: null
            };
        }
    }

    validateAST(ast) {
        const warnings = [];

        // Check for disconnected nodes
        const connectedNodes = new Set();
        ast.connections.forEach(conn => {
            connectedNodes.add(conn.from);
            connectedNodes.add(conn.to);
        });

        ast.nodes.forEach(node => {
            if (!connectedNodes.has(node.id) && node.type !== 'STREAM_SOURCE_FINITE' && node.type !== 'STREAM_SOURCE_LIVE') {
                warnings.push(`Node '${node.name}' (line ${node.line}) is disconnected`);
            }
        });

        if (warnings.length > 0 && this.debugMode) {
            console.log('🔍 Parser Validation Warnings:');
            warnings.forEach(warning => console.log(`   ⚠️ ${warning}`));
        }
    }

    logParseError(lineNum, line, message) {
        console.error(`❌ [Line ${lineNum}] Parse Error: ${message}`);
        console.error(`   Code: ${line}`);
    }
}
