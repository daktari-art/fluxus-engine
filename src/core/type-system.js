// FILENAME: src/core/type-system.js
// Runtime Type System for Fluxus

export class TypeSystem {
    static validateType(value, expectedType) {
        const actualType = this.getType(value);
        
        if (expectedType === 'Any') return true;
        
        // Handle optional types (ending with ?)
        if (expectedType.endsWith('?')) {
            const baseType = expectedType.slice(0, -1);
            return value === null || value === undefined || this.validateType(value, baseType);
        }
        
        // Handle union types (separated by |)
        if (expectedType.includes('|')) {
            return expectedType.split('|').some(type => 
                this.validateType(value, type.trim())
            );
        }
        
        return actualType === expectedType;
    }
    
    static getType(value) {
        if (value === null) return 'null';
        if (value === undefined) return 'undefined';
        if (Array.isArray(value)) return 'Array';
        if (value instanceof Date) return 'Date';
        if (typeof value === 'object') return 'Object';
        return typeof value;
    }
    
    static inferSignature(inputType, operatorName) {
        // Auto-infer output types based on input and operator
        const signatures = {
            // Arithmetic operators
            'add': { input: 'Number', output: 'Number' },
            'subtract': { input: 'Number', output: 'Number' },
            'multiply': { input: 'Number', output: 'Number' },
            'divide': { input: 'Number', output: 'Number' },
            
            // String operators
            'to_upper': { input: 'String', output: 'String' },
            'to_lower': { input: 'String', output: 'String' },
            'trim': { input: 'String', output: 'String' },
            
            // Collection operators
            'map': { input: 'Array', output: 'Array' },
            'filter': { input: 'Array', output: 'Array' },
            'reduce': { input: 'Array', output: 'Any' },
            
            // Data operators
            'group_by': { input: 'Array', output: 'Object' },
            'sort_by': { input: 'Array', output: 'Array' },
            'filter_by': { input: 'Array', output: 'Array' },
            'pluck': { input: 'Array', output: 'Array' },
            'unique': { input: 'Array', output: 'Array' },
            'count': { input: 'Array|Object', output: 'Number' },
            
            // Sink operators
            'print': { input: 'Any', output: 'Any' },
            'to_pool': { input: 'Any', output: 'Any' }
        };
        
        return signatures[operatorName] || { input: 'Any', output: 'Any' };
    }
    
    static validateOperatorSignature(operatorName, input, args = []) {
        const inputType = this.getType(input);
        const signature = this.inferSignature(inputType, operatorName);
        
        if (!this.validateType(input, signature.input)) {
            throw new Error(
                `Operator '${operatorName}' expects ${signature.input}, ` +
                `but received ${inputType}`
            );
        }
        
        return signature;
    }
    
    static getTypeDescription(value) {
        const type = this.getType(value);
        
        switch (type) {
            case 'Array':
                return `Array[${value.length}]`;
            case 'Object':
                return `Object{${Object.keys(value).join(', ')}}`;
            case 'String':
                return `String["${value}"]`;
            case 'Number':
                return `Number[${value}]`;
            default:
                return type;
        }
    }
}

export default TypeSystem;
