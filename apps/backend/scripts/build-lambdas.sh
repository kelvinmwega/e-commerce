#!/usr/bin/env bash

set -e

echo "🔨 Building Lambda functions..."

# Create dist directory
rm -rf dist/lambdas
mkdir -p dist/lambdas

# Extract version from package.json
APP_VERSION=$(node -p "require('./package.json').version")
echo "📦 App version: $APP_VERSION"

# List of Lambda functions
FUNCTIONS=("auth" "users" "products" "categories" "health")

# Build each Lambda with ESM format
# Note: We use --format=esm for ES Modules with a banner for CommonJS interop
# This ensures compatibility with external dependencies that may be CommonJS
# See ESM-GUIDE.md for more details on module compatibility
for func in "${FUNCTIONS[@]}"; do
  echo "Building $func..."
  
  # Bundle with esbuild - ESM format with CJS interop
  npx esbuild "src/lambdas/$func/handler.ts" \
    --bundle \
    --platform=node \
    --target=node20 \
    --format=esm \
    --outfile="dist/lambdas/$func/index.js" \
    --external:@aws-sdk/* \
    --external:sharp \
    --external:@layer/* \
    --external:jsonwebtoken \
    --external:bcryptjs \
    --external:mongodb \
    --external:pino \
    --external:zod \
    --banner:js="import { createRequire } from 'module'; const require = createRequire(import.meta.url);" \
    --define:process.env.APP_VERSION=\"$APP_VERSION\" \
    --minify \
    --sourcemap
  
  # Create package.json for ESM support
  echo '{"type":"module"}' > "dist/lambdas/$func/package.json"
  
  # Create zip file
  cd "dist/lambdas/$func"
  zip -rq "../$func.zip" index.js index.js.map package.json
  cd ../../..
  
  echo "✅ $func built: dist/lambdas/$func.zip"
  ls -lh "dist/lambdas/$func.zip"
done

echo "✅ All Lambda functions built successfully"
