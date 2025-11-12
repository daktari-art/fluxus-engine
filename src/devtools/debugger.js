// Fluxus debugger
export class FluxusDebugger {
    constructor(engine) {
        this.engine = engine;
        this.breakpoints = new Set();
        this.watchExpressions = new Map();
    }
    
    setBreakpoint(nodeId) {
        this.breakpoints.add(nodeId);
    }
    
    step() {
        // Single-step execution
        return new Promise(resolve => {
            const originalExecute = this.engine.executeNode;
            this.engine.executeNode = (node, data) => {
                if (this.breakpoints.has(node.id)) {
                    this.pauseExecution(node, data);
                }
                return originalExecute.call(this.engine, node, data);
            };
        });
    }
    
    pauseExecution(node, data) {
        console.log('⏸️  Breakpoint hit:', node.name);
        console.log('Current data:', data);
        // Wait for user input to continue
    }
}
