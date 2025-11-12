// Smart REPL with autocomplete
export class EnhancedREPL {
    constructor(engine) {
        this.engine = engine;
        this.history = [];
        this.autoComplete = new AutoComplete(engine);
    }
    
    async start() {
        console.log('🔄 Fluxus Enhanced REPL');
        console.log('Type .help for commands');
        
        while (true) {
            const input = await this.prompt('fluxus> ');
            if (input === '.exit') break;
            await this.executeInput(input);
        }
    }
    
    async executeInput(input) {
        try {
            const ast = this.parser.parse(input);
            const result = await this.engine.start(ast);
            console.log('=>', result);
        } catch (error) {
            console.error('Error:', error.message);
        }
    }
}
