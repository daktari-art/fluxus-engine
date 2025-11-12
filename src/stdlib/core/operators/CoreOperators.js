// FILENAME: src/stdlib/core/operators/CoreOperators.js
// Core Fluxus Operators - ENTERPRISE GRADE WITH ENHANCED PRINT

export class CoreOperators {
    static getOperators() {
        return {
            // ==================== ARITHMETIC OPERATORS ====================
            'add': {
                type: 'arithmetic',
                implementation: (input, args, context) => {
                    const value = CoreOperators.ensureNumber(input, 'add');
                    const addValue = CoreOperators.parseNumber(args[0], 0, 'add operand');
                    return value + addValue;
                },
                signature: { 
                    input: 'Number', 
                    output: 'Number', 
                    args: ['Number'] 
                },
                description: 'Add a number to input',
                examples: ['~ 5 | add(3) // 8', '~ 10.5 | add(2.5) // 13.0']
            },

            'subtract': {
                type: 'arithmetic', 
                implementation: (input, args, context) => {
                    const value = CoreOperators.ensureNumber(input, 'subtract');
                    const subValue = CoreOperators.parseNumber(args[0], 0, 'subtract operand');
                    return value - subValue;
                },
                signature: { input: 'Number', output: 'Number', args: ['Number'] },
                description: 'Subtract a number from input',
                examples: ['~ 10 | subtract(3) // 7']
            },

            'multiply': {
                type: 'arithmetic',
                implementation: (input, args, context) => {
                    const value = CoreOperators.ensureNumber(input, 'multiply');
                    const mulValue = CoreOperators.parseNumber(args[0], 1, 'multiply operand');
                    return value * mulValue;
                },
                signature: { input: 'Number', output: 'Number', args: ['Number'] },
                description: 'Multiply input by a number',
                examples: ['~ 5 | multiply(4) // 20']
            },

            'divide': {
                type: 'arithmetic',
                implementation: (input, args, context) => {
                    const value = CoreOperators.ensureNumber(input, 'divide');
                    const divValue = CoreOperators.parseNumber(args[0], 1, 'divide operand');
                    
                    if (divValue === 0) {
                        throw new Error('Division by zero');
                    }
                    
                    return value / divValue;
                },
                signature: { input: 'Number', output: 'Number', args: ['Number'] },
                description: 'Divide input by a number',
                examples: ['~ 20 | divide(4) // 5']
            },

            // ==================== COLLECTION OPERATORS ====================
            'map': {
                type: 'collection',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('Map operator requires array input');
                    }
                    
                    const transformFn = CoreOperators.parseLensFunction(args[0], context);
                    return input.map((item, index) => transformFn(item, index, input));
                },
                signature: { 
                    input: 'Array', 
                    output: 'Array', 
                    args: ['Function|String'] 
                },
                description: 'Transform each element in array',
                examples: [
                    '~ [1,2,3] | map(x -> x * 2) // [2,4,6]',
                    '~ ["a","b"] | map(str -> str.toUpperCase()) // ["A","B"]'
                ]
            },

            'reduce': {
                type: 'collection',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('Reduce operator requires array input');
                    }
                    
                    const reducerFn = CoreOperators.parseLensFunction(args[0], context);
                    const initialValue = args.length > 1 ? CoreOperators.parseNumber(args[1], 0) : 0;
                    
                    return input.reduce(reducerFn, initialValue);
                },
                signature: { input: 'Array', output: 'Any', args: ['Function', 'Any?'] },
                description: 'Reduce array to single value',
                examples: ['~ [1,2,3,4] | reduce((acc, curr) -> acc + curr, 0) // 10']
            },

            'filter': {
                type: 'collection',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('Filter operator requires array input');
                    }
                    
                    const predicateFn = CoreOperators.parseLensFunction(args[0], context);
                    return input.filter((item, index) => predicateFn(item, index, input));
                },
                signature: { input: 'Array', output: 'Array', args: ['Function'] },
                description: 'Filter array elements based on predicate',
                examples: ['~ [1,2,3,4,5] | filter(x -> x > 2) // [3,4,5]']
            },

            // ==================== STRING OPERATORS ====================
            'to_upper': {
                type: 'string',
                implementation: (input) => {
                    return String(input).toUpperCase();
                },
                signature: { input: 'String', output: 'String', args: [] },
                description: 'Convert string to uppercase',
                examples: ['~ "hello" | to_upper() // "HELLO"']
            },

            'to_lower': {
                type: 'string',
                implementation: (input) => {
                    return String(input).toLowerCase();
                },
                signature: { input: 'String', output: 'String', args: [] },
                description: 'Convert string to lowercase', 
                examples: ['~ "HELLO" | to_lower() // "hello"']
            },

            'trim': {
                type: 'string',
                implementation: (input) => {
                    return String(input).trim();
                },
                signature: { input: 'String', output: 'String', args: [] },
                description: 'Trim whitespace from string',
                examples: ['~ "  hello  " | trim() // "hello"']
            },

            // ==================== STREAM OPERATORS ====================
            'print': {
                type: 'sink',
                implementation: (input, args, context) => {
                    const prefix = args[0] || '📤';
                    
                    // 🎯 ENHANCED: Format output based on type
                    let formattedOutput;
                    
                    if (Array.isArray(input)) {
                        // Format arrays nicely
                        if (input.length === 0) {
                            formattedOutput = '[]';
                        } else if (input.every(item => typeof item === 'string')) {
                            // Array of strings: join with commas
                            formattedOutput = input.join(',');
                        } else if (input.every(item => typeof item === 'number')) {
                            // Array of numbers: join with commas
                            formattedOutput = input.join(', ');
                        } else {
                            // Complex array: use JSON with 2-space indentation
                            formattedOutput = JSON.stringify(input, null, 2)
                                .split('\n')
                                .map(line => line.trim() ? line : '')
                                .filter(line => line)
                                .join('\n');
                        }
                    } else if (typeof input === 'object' && input !== null) {
                        // Format objects with nice JSON
                        formattedOutput = JSON.stringify(input, null, 2)
                            .split('\n')
                            .map(line => line.trim() ? line : '')
                            .filter(line => line)
                            .join('\n');
                    } else {
                        // Simple values
                        formattedOutput = String(input);
                    }
                    
                    console.log(`${prefix} ${formattedOutput}`);
                    
                    // Pass through for chaining
                    return input;
                },
                signature: { input: 'Any', output: 'Any', args: ['String?'] },
                description: 'Print value to console with enhanced formatting',
                examples: [
                    '~ "Hello" | print() // 📤 Hello',
                    '~ [1,2,3] | print() // 📤 1, 2, 3',
                    '~ {name: "Alice"} | print() // 📤 { "name": "Alice" }'
                ]
            },

            'to_pool': {
                type: 'sink',
                implementation: (input, args, context) => {
                    const poolName = args[0];
                    if (!poolName) {
                        throw new Error('Pool name required for to_pool operator');
                    }
                    
                    if (context.engine && context.engine.pools) {
                        const pool = context.engine.pools.get(poolName);
                        if (pool) {
                            pool.value = input;
                            pool._updates = (pool._updates || 0) + 1;
                            pool.history.push(input);
                            
                            // Notify subscribers
                            if (pool.subscriptions) {
                                pool.subscriptions.forEach(subId => {
                                    context.engine.runPipeline(subId, input);
                                });
                            }
                        } else {
                            throw new Error(`Pool '${poolName}' not found`);
                        }
                    }
                    
                    return input;
                },
                signature: { input: 'Any', output: 'Any', args: ['String'] },
                description: 'Store value in tidal pool and notify subscribers',
                examples: ['~ "data" | to_pool("my_pool")']
            },

            // ==================== UTILITY OPERATORS ====================
            'identity': {
                type: 'utility',
                implementation: (input) => input,
                signature: { input: 'Any', output: 'Any', args: [] },
                description: 'Return input unchanged (useful for testing)',
                examples: ['~ "test" | identity() // "test"']
            },

            'type_of': {
                type: 'utility', 
                implementation: (input) => {
                    if (input === null) return 'null';
                    if (Array.isArray(input)) return 'array';
                    return typeof input;
                },
                signature: { input: 'Any', output: 'String', args: [] },
                description: 'Get type of input value',
                examples: ['~ 42 | type_of() // "number"', '~ "hello" | type_of() // "string"']
            }
        };
    }

    // ==================== ENTERPRISE UTILITY METHODS ====================

    static ensureNumber(value, operatorName) {
        if (typeof value === 'number') return value;
        
        const parsed = parseFloat(value);
        if (isNaN(parsed)) {
            throw new Error(`${operatorName} operator requires numeric input, got: ${typeof value}`);
        }
        
        return parsed;
    }

    static parseNumber(value, defaultValue, context = 'value') {
        if (value === undefined || value === null) return defaultValue;
        
        const parsed = parseFloat(value);
        if (isNaN(parsed)) {
            throw new Error(`Invalid number for ${context}: ${value}`);
        }
        
        return parsed;
    }

    static parseLensFunction(lensCode, context) {
        if (typeof lensCode === 'function') {
            return lensCode;
        }

        if (typeof lensCode === 'string') {
            // Simple lens function parser for common patterns
            if (lensCode === '.value') {
                return (item) => item?.value !== undefined ? item.value : item;
            }
            
            if (lensCode.includes('->')) {
                // Simple arrow function parsing
                const match = lensCode.match(/(\w+)\s*->\s*(.+)/);
                if (match) {
                    const [, param, body] = match;
                    // Note: In production, this would use a proper parser
                    return new Function(param, `return ${body};`);
                }
            }
            
            // Default identity function for unknown patterns
            return (x) => x;
        }

        // Default identity function
        return (x) => x;
    }

    static executeOperator(name, input, args = [], context = {}) {
        const operators = this.getOperators();
        const operator = operators[name];

        if (!operator) {
            throw new Error(`Unknown core operator: ${name}`);
        }

        return operator.implementation(input, args, context);
    }
}

export default CoreOperators;
