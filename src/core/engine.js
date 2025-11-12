// FILENAME: src/core/engine.js
// Fluxus Language Runtime Engine v13.4 - FIXED COMPLEX DATA PARSING

import { FluxusPackageManager } from '../package-manager.js';
import { FluxusLibraryLoader } from '../lib/hybrid-loader.js';
import { OperatorsRegistry } from '../stdlib/core/operators/index.js';
import { EventEmitter } from 'events';

export class RuntimeEngine extends EventEmitter {
    constructor(userConfig = {}) {
        super();
        
        // Simplified configuration
        this.config = {
            maxExecutionSteps: 10000,
            enableMetrics: true,
            logLevel: 'INFO',
            quietMode: false,
            ...userConfig
        };
        
        // Core state management
        this.pools = new Map();
        this.ast = null;
        this.replMode = userConfig.replMode || false;
        
        // Enhanced systems
        this.operatorsRegistry = new OperatorsRegistry();
        this.operators = new Map();
        this.packageManager = new FluxusPackageManager();
        this.libraryLoader = new FluxusLibraryLoader(this);
        this.loadedLibraries = new Set();
        
        // Metrics
        this.metrics = {
            startTime: Date.now(),
            operatorCalls: 0,
            pipelineExecutions: 0,
            valuesProcessed: 0,
            errors: 0,
            warnings: 0
        };

        // Initialize core systems
        this.initializeCoreOperators();

        if (!this.config.quietMode) {
            console.log('🚀 Fluxus Enterprise Engine Initialized');
            if (this.config.enableMetrics) {
                console.log('   📊 Metrics enabled');
            }
        }
    }

    // ==================== OPERATOR MANAGEMENT ====================

    initializeCoreOperators() {
        const allOperators = this.operatorsRegistry.getAllOperators();
        
        for (const [name, opDef] of Object.entries(allOperators)) {
            this.operators.set(name, this.createOperatorWrapper(name, opDef));
        }

        if (this.config.logLevel === 'DEBUG') {
            console.log(`📦 Loaded ${this.operators.size} operators`);
        }
    }

    createOperatorWrapper(name, operatorDef) {
        return (input, args = [], context = {}) => {
            this.metrics.operatorCalls++;
            this.metrics.valuesProcessed++;
            
            try {
                // Enhanced context with engine reference
                const enhancedContext = {
                    engine: this,
                    ...context
                };

                // 🎯 FIX: Extract library name properly
                const libraryName = typeof operatorDef.library === 'string' 
                    ? operatorDef.library 
                    : 'core';

                const result = this.operatorsRegistry.executeOperator(
                    name, 
                    input, 
                    args, 
                    libraryName,
                    enhancedContext
                );

                return result;

            } catch (error) {
                this.metrics.errors++;
                
                if (!this.config.quietMode) {
                    console.error(`❌ Operator '${name}' failed: ${error.message}`);
                }
                
                throw error;
            }
        };
    }

    async importLibrary(libraryName) {
        if (this.loadedLibraries.has(libraryName)) {
            return true;
        }

        try {
            const libraryOperators = await this.libraryLoader.loadLibrary(libraryName);

            if (libraryOperators && typeof libraryOperators === 'object') {
                Object.keys(libraryOperators).forEach(opName => {
                    const operator = libraryOperators[opName];
                    
                    if (operator && typeof operator.implementation === 'function') {
                        this.operators.set(opName, operator.implementation);
                    } else if (typeof operator === 'function') {
                        this.operators.set(opName, operator);
                    }
                });

                this.loadedLibraries.add(libraryName);
                return true;
            }
            
            return false;

        } catch (error) {
            if (!this.config.quietMode) {
                console.error(`❌ Failed to import library '${libraryName}': ${error.message}`);
            }
            return false;
        }
    }

    // ==================== EXECUTION ENGINE ====================

    async start(ast) {
        this.ast = ast;
        
        // Reset metrics for this execution
        this.metrics.startTime = Date.now();
        this.metrics.operatorCalls = 0;
        this.metrics.pipelineExecutions = 0;
        this.metrics.valuesProcessed = 0;
        this.metrics.errors = 0;
        this.metrics.warnings = 0;

        try {
            if (!this.config.quietMode && !this.replMode) {
                console.log('🚀 Executing Fluxus Program...');
            }

            // Load imports
            await this.loadImports();

            // Initialize pools
            this.initializePools();

            // Execute finite streams
            this.runFiniteStreams();

            const executionTime = Date.now() - this.metrics.startTime;
            
            if (!this.config.quietMode && !this.replMode) {
                console.log('✅ Program completed successfully');
                
                if (this.config.enableMetrics) {
                    const successRate = this.metrics.operatorCalls > 0 ? 
                        ((this.metrics.operatorCalls - this.metrics.errors) / this.metrics.operatorCalls * 100) : 100;
                    
                    console.log('   📊 Performance:', {
                        uptime: `${executionTime}ms`,
                        operatorCalls: this.metrics.operatorCalls,
                        pipelineExecutions: this.metrics.pipelineExecutions,
                        valuesProcessed: this.metrics.valuesProcessed,
                        errors: this.metrics.errors,
                        warnings: this.metrics.warnings,
                        opsPerSecond: this.metrics.operatorCalls / (executionTime / 1000),
                        successRate: `${successRate.toFixed(1)}%`
                    });
                }
            }

        } catch (error) {
            this.metrics.errors++;
            
            if (!this.config.quietMode) {
                console.error('❌ Program execution failed:', error.message);
            }
            throw error;
        }
    }

    async loadImports() {
        if (!this.ast?.imports) return;

        for (const importName of this.ast.imports) {
            await this.importLibrary(importName);
        }
    }

    initializePools() {
        if (!this.ast?.pools) return;

        Object.entries(this.ast.pools).forEach(([poolName, poolDef]) => {
            try {
                const initialValue = this.parseLiteralValue(poolDef.initial);
                
                this.pools.set(poolName, {
                    value: initialValue,
                    subscriptions: new Set(),
                    history: [initialValue],
                    _updates: 0
                });

            } catch (error) {
                this.pools.set(poolName, {
                    value: null,
                    subscriptions: new Set(),
                    history: [],
                    _updates: 0,
                    error: error.message
                });
                
                this.metrics.warnings++;
            }
        });
    }

    runFiniteStreams() {
        if (!this.ast?.nodes) return;

        const finiteStreams = this.ast.nodes.filter(n => n.type === 'STREAM_SOURCE_FINITE');
        
        finiteStreams.forEach(streamNode => {
            try {
                this.metrics.pipelineExecutions++;
                const initialData = this.parseLiteralValue(streamNode.value);
                
                if (this.config.logLevel === 'DEBUG') {
                    console.log(`📦 Processing stream: ${streamNode.value.substring(0, 50)}...`);
                    console.log('   Parsed as:', typeof initialData, initialData);
                }
                
                this.executePipelineFromNode(streamNode, initialData);
            } catch (error) {
                this.metrics.errors++;
                if (!this.config.quietMode) {
                    console.error(`❌ Stream execution failed: ${error.message}`);
                }
            }
        });
    }

    // ==================== ENHANCED LITERAL PARSING ====================

    parseLiteralValue(value) {
        if (value === 'null') return null;
        if (value === 'true') return true;
        if (value === 'false') return false;

        // 🎯 ENHANCED: Parse array literals
        if (value.startsWith('[') && value.endsWith(']')) {
            try {
                // Try to parse as JSON first
                const jsonString = this.normalizeToJson(value);
                const result = JSON.parse(jsonString);
                
                if (this.config.logLevel === 'DEBUG') {
                    console.log(`   🔄 Parsed array: ${value.substring(0, 30)}... ->`, typeof result, result);
                }
                
                return result;
            } catch (error) {
                if (this.config.logLevel === 'DEBUG') {
                    console.log(`   ⚠️ JSON parse failed for: ${value.substring(0, 30)}...`);
                }
                // Fallback: manual parsing for simple arrays
                return this.parseSimpleArray(value);
            }
        }

        // 🎯 ENHANCED: Parse object literals  
        if (value.startsWith('{') && value.endsWith('}')) {
            try {
                const jsonString = this.normalizeToJson(value);
                const result = JSON.parse(jsonString);
                
                if (this.config.logLevel === 'DEBUG') {
                    console.log(`   🔄 Parsed object: ${value.substring(0, 30)}... ->`, typeof result, result);
                }
                
                return result;
            } catch (error) {
                if (this.config.logLevel === 'DEBUG') {
                    console.log(`   ⚠️ JSON parse failed for: ${value.substring(0, 30)}...`);
                }
                // Fallback: return as string if not valid JSON
                return value;
            }
        }

        // Number
        if (!isNaN(value) && value.trim() !== '') {
            return parseFloat(value);
        }

        // String (quoted)
        if ((value.startsWith("'") && value.endsWith("'")) || 
            (value.startsWith('"') && value.endsWith('"'))) {
            return value.slice(1, -1);
        }

        // Default: return as string
        return value;
    }

    /**
     * Normalize Fluxus-style literals to proper JSON
     */
    normalizeToJson(str) {
        const content = str.slice(1, -1).trim();
        
        if (str.startsWith('[')) {
            // Array normalization
            if (!content) return '[]';
            
            // Handle array of objects
            const normalized = content.replace(/\{([^}]*)\}/g, (match) => {
                return this.normalizeToJson(match); // Recursively normalize objects in arrays
            });
            
            // Handle single-quoted strings
            const singleToDouble = normalized.replace(/'([^']*)'/g, '"$1"');
            return `[${singleToDouble}]`;
        }
        
        if (str.startsWith('{')) {
            // Object normalization - CRITICAL FIX
            if (!content) return '{}';
            
            // Convert {key: value} to {"key": value}
            // Handle nested objects and arrays
            const normalized = content
                .replace(/([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '"$1":')  // Quote keys
                .replace(/'([^']*)'/g, '"$1"')   // Single to double quotes for strings
                .replace(/:\s*([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*[,}])/g, ':"$1"') // Quote string values without quotes
                .replace(/:\s*(\d+)/g, ':$1')     // Keep numbers as numbers
                .replace(/:\s*(true|false)/g, ':$1') // Keep booleans
                .replace(/:\s*(null)/g, ':$1');   // Keep null
            
            return `{${normalized}}`;
        }
        
        return str;
    }

    /**
     * Parse simple array format as fallback
     */
    parseSimpleArray(arrayStr) {
        const content = arrayStr.slice(1, -1).trim();
        if (!content) return [];
        
        const items = [];
        let current = '';
        let inQuotes = false;
        let quoteChar = null;
        let braceDepth = 0;
        let bracketDepth = 0;
        
        for (let i = 0; i < content.length; i++) {
            const char = content[i];
            
            if (char === '"' || char === "'") {
                if (!inQuotes) {
                    inQuotes = true;
                    quoteChar = char;
                } else if (char === quoteChar) {
                    inQuotes = false;
                    quoteChar = null;
                }
            }
            
            if (!inQuotes) {
                if (char === '{') braceDepth++;
                if (char === '}') braceDepth--;
                if (char === '[') bracketDepth++;
                if (char === ']') bracketDepth--;
            }
            
            if (char === ',' && !inQuotes && braceDepth === 0 && bracketDepth === 0) {
                if (current.trim()) {
                    items.push(this.parseLiteralValue(current.trim()));
                }
                current = '';
            } else {
                current += char;
            }
        }
        
        if (current.trim()) {
            items.push(this.parseLiteralValue(current.trim()));
        }
        
        return items;
    }

    // ==================== PIPELINE EXECUTION ====================

    executePipelineFromNode(startNode, initialData) {
        let currentNode = startNode;
        let currentData = initialData;
        let stepCount = 0;

        while (currentNode && stepCount < this.config.maxExecutionSteps) {
            stepCount++;

            // Execute the current node
            currentData = this.executeNode(currentNode, currentData);
            
            // Check if this is a terminal node
            if (this.isTerminalNode(currentNode)) {
                break;
            }

            // Find next node in pipeline
            const nextConnection = this.ast.connections.find(c => 
                c.from === currentNode.id && c.type === 'PIPE_FLOW'
            );
            
            if (!nextConnection) {
                break;
            }

            currentNode = this.ast.nodes.find(n => n.id === nextConnection.to);
            
            if (!currentNode) {
                break;
            }
        }

        return currentData;
    }

    executeNode(node, inputData) {
        switch (node.type) {
            case 'STREAM_SOURCE_FINITE':
                return inputData;

            case 'FUNCTION_OPERATOR':
                return this.executeFunctionOperator(node, inputData);

            case 'LENS_OPERATOR':
                return this.executeLensOperator(node, inputData);

            default:
                return inputData;
        }
    }

    executeFunctionOperator(node, inputData) {
        const operatorName = this.cleanOperatorName(node.name);
        const args = node.args || [];

        const operator = this.operators.get(operatorName);
        if (!operator) {
            throw new Error(`Unknown operator: ${operatorName}`);
        }

        return operator(inputData, args, { engine: this });
    }

    executeLensOperator(node, inputData) {
        // Simplified lens execution
        return inputData;
    }

    // ==================== UTILITY METHODS ====================

    cleanOperatorName(nodeName) {
        const openParen = nodeName.indexOf('(');
        if (openParen !== -1) {
            return nodeName.substring(0, openParen).trim();
        }
        return nodeName.trim();
    }

    isTerminalNode(node) {
        const terminalOperators = ['print', 'to_pool', 'ui_render'];
        const operatorName = this.cleanOperatorName(node.name);
        return terminalOperators.includes(operatorName) || node.isTerminal;
    }

    getEngineStats() {
        const uptime = Date.now() - this.metrics.startTime;
        const successRate = this.metrics.operatorCalls > 0 ? 
            ((this.metrics.operatorCalls - this.metrics.errors) / this.metrics.operatorCalls * 100) : 100;

        return {
            pools: this.pools.size,
            operators: this.operators.size,
            libraries: this.loadedLibraries.size,
            metrics: {
                uptime: `${uptime}ms`,
                operatorCalls: this.metrics.operatorCalls,
                pipelineExecutions: this.metrics.pipelineExecutions,
                valuesProcessed: this.metrics.valuesProcessed,
                errors: this.metrics.errors,
                warnings: this.metrics.warnings,
                successRate: `${successRate.toFixed(1)}%`
            }
        };
    }

    async shutdown() {
        this.pools.clear();
        this.operators.clear();
        this.loadedLibraries.clear();
        this.ast = null;
        
        if (!this.config.quietMode) {
            console.log('🛑 Engine shutdown complete');
        }
    }
}
