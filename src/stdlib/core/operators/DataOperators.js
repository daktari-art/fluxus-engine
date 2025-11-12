// FILENAME: src/stdlib/core/operators/DataOperators.js
// Data Transformation Operators - Enterprise Grade

export class DataOperators {
    static getOperators() {
        return {
            'group_by': {
                type: 'data',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('group_by operator requires array input');
                    }
                    const field = args[0];
                    if (!field) {
                        throw new Error('group_by requires a field name');
                    }
                    
                    return input.reduce((groups, item) => {
                        const key = item[field];
                        if (key === undefined) {
                            throw new Error(`Field '${field}' not found in object`);
                        }
                        if (!groups[key]) groups[key] = [];
                        groups[key].push(item);
                        return groups;
                    }, {});
                },
                signature: { 
                    input: 'Array', 
                    output: 'Object', 
                    args: ['String'] 
                },
                description: 'Group array elements by specified field',
                examples: [
                    '~ [{name: "Alice", age: 30}, {name: "Bob", age: 25}] | group_by("name")',
                    '~ users | group_by("department")'
                ]
            },
            
            'sort_by': {
                type: 'data', 
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('sort_by operator requires array input');
                    }
                    const field = args[0];
                    if (!field) {
                        throw new Error('sort_by requires a field name');
                    }
                    
                    return [...input].sort((a, b) => {
                        const aVal = a[field];
                        const bVal = b[field];
                        
                        if (aVal === bVal) return 0;
                        return aVal < bVal ? -1 : 1;
                    });
                },
                signature: { 
                    input: 'Array', 
                    output: 'Array', 
                    args: ['String'] 
                },
                description: 'Sort array by specified field in ascending order',
                examples: [
                    '~ [{name: "Bob"}, {name: "Alice"}] | sort_by("name")',
                    '~ products | sort_by("price")'
                ]
            },
            
            'filter_by': {
                type: 'data',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('filter_by operator requires array input');
                    }
                    const field = args[0];
                    const value = args[1];
                    
                    return input.filter(item => item[field] === value);
                },
                signature: { 
                    input: 'Array', 
                    output: 'Array', 
                    args: ['String', 'Any'] 
                },
                description: 'Filter array by field value',
                examples: [
                    '~ users | filter_by("active", true)',
                    '~ orders | filter_by("status", "completed")'
                ]
            },
            
            'pluck': {
                type: 'data',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('pluck operator requires array input');
                    }
                    const field = args[0];
                    if (!field) {
                        throw new Error('pluck requires a field name');
                    }
                    
                    return input.map(item => item[field]);
                },
                signature: { 
                    input: 'Array', 
                    output: 'Array', 
                    args: ['String'] 
                },
                description: 'Extract field values from array of objects',
                examples: [
                    '~ users | pluck("name")',
                    '~ products | pluck("price")'
                ]
            },
            
            'unique': {
                type: 'data',
                implementation: (input, args, context) => {
                    if (!Array.isArray(input)) {
                        throw new Error('unique operator requires array input');
                    }
                    return [...new Set(input)];
                },
                signature: { 
                    input: 'Array', 
                    output: 'Array', 
                    args: [] 
                },
                description: 'Remove duplicate values from array',
                examples: [
                    '~ [1,2,2,3,1] | unique() // [1,2,3]',
                    '~ tags | unique()'
                ]
            },
            
            'count': {
                type: 'data',
                implementation: (input, args, context) => {
                    if (Array.isArray(input)) {
                        return input.length;
                    }
                    if (typeof input === 'object' && input !== null) {
                        return Object.keys(input).length;
                    }
                    throw new Error('count operator requires array or object input');
                },
                signature: { 
                    input: 'Array|Object', 
                    output: 'Number', 
                    args: [] 
                },
                description: 'Count elements in array or keys in object',
                examples: [
                    '~ [1,2,3] | count() // 3',
                    '~ {a:1, b:2} | count() // 2'
                ]
            }
        };
    }

    static executeOperator(name, input, args = [], context = {}) {
        const operators = this.getOperators();
        const operator = operators[name];

        if (!operator) {
            throw new Error(`Unknown data operator: ${name}`);
        }

        return operator.implementation(input, args, context);
    }
}

export default DataOperators;
