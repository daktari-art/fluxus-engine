// FILENAME: src/stdlib/core/operators/OperatorsRegistry.js
// Operators Registry - Central registry for all operators

import { CoreOperators } from './CoreOperators.js';
import { MathOperators } from './MathOperators.js';
import { StringOperators } from './StringOperators.js';
import { DataOperators } from './DataOperators.js';

export class OperatorsRegistry {
    constructor() {
        this.libraries = {
            core: CoreOperators,
            math: MathOperators,
            string: StringOperators,
            data: DataOperators
        };
    }

    // Get all available operators from all libraries
    getAllOperators() {
        const allOperators = {};

        for (const [libName, libClass] of Object.entries(this.libraries)) {
            const operators = libClass.getOperators();
            for (const [opName, opDef] of Object.entries(operators)) {
                allOperators[opName] = {
                    ...opDef,
                    library: libName
                };
            }
        }

        return allOperators;
    }

    // Execute an operator
    executeOperator(operatorName, input, args = [], library = 'core', context = {}) {
        const lib = this.libraries[library];
        if (!lib) {
            throw new Error(`Unknown library: ${library}`);
        }

        return lib.executeOperator(operatorName, input, args, context);
    }

    // Generate documentation for all operators
    generateDocumentation() {
        const allOperators = this.getAllOperators();
        const documentation = {};

        for (const [name, operator] of Object.entries(allOperators)) {
            documentation[name] = {
                name: name,
                type: operator.type,
                signature: operator.signature,
                description: operator.description,
                library: operator.library || 'core',
                args: operator.signature.args,
                examples: operator.examples || []
            };
        }

        return documentation;
    }

    // Get operator by name
    getOperator(operatorName, library = 'core') {
        const lib = this.libraries[library];
        if (!lib) {
            throw new Error(`Unknown library: ${library}`);
        }

        const operators = lib.getOperators();
        return operators[operatorName];
    }

    // Get available libraries
    getLibraries() {
        return Object.keys(this.libraries);
    }
}

export default OperatorsRegistry;
