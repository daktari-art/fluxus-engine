#!/bin/bash
echo "🧪 Testing simple Fluxus execution..."
echo "console.log('Hello Fluxus');" | node bin/fluxus.js

echo ""
echo "🧪 Testing with a basic Fluxus expression..."
echo "1 + 2 * 3" | node bin/fluxus.js

echo ""
echo "🧪 Testing file execution..."
cat > test_hello.flux << 'INNER_EOF'
// Simple test file
stream {
  emit "Hello from Fluxus file!"
}
INNER_EOF

node bin/fluxus.js test_hello.flux
