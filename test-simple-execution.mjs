#!/usr/bin/env node

console.log("🧪 Testing simple Fluxus execution...");

// Test the main entry point directly
try {
  const fluxus = await import('./bin/fluxus.js');
  console.log("✓ bin/fluxus.js loaded successfully");
} catch (error) {
  console.log("✗ Failed to load bin/fluxus.js:", error.message);
  console.log("\nLet's check the specific error...");
  
  // Check the CLI module specifically
  try {
    const cli = await import('./src/cli.js');
    console.log("✓ src/cli.js loaded directly");
  } catch (cliError) {
    console.log("✗ src/cli.js error:", cliError.message);
    
    // Check the operators registry
    try {
      const operators = await import('./src/stdlib/core/operators/index.js');
      console.log("✓ Operators index exports:", Object.keys(operators));
    } catch (opError) {
      console.log("✗ Operators index error:", opError.message);
    }
  }
}
