// Fluxus package registry
export class PackageRegistry {
    constructor() {
        this.packages = new Map();
        this.repositories = ['https://registry.fluxus-lang.org'];
    }
    
    async install(packageName, version = 'latest') {
        const pkg = await this.fetchPackage(packageName, version);
        this.packages.set(packageName, pkg);
        
        // Register package operators
        if (pkg.operators) {
            Object.entries(pkg.operators).forEach(([name, operator]) => {
                this.engine.operators.set(name, operator);
            });
        }
    }
    
    async search(query) {
        // Search packages from registry
        return await this.fetchFromRegistry(`/search?q=${query}`);
    }
}
