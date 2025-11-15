#!/usr/bin/env bash

set -e

echo "🔨 Building Lambda shared layer..."

# Create dist directories
rm -rf dist/layers
mkdir -p dist/layers/nodejs

# Copy layer's package.json and package-lock.json
cp layers/shared/package.json dist/layers/nodejs/
cp layers/shared/package-lock.json dist/layers/nodejs/

# Install dependencies with correct platform binaries
echo "📦 Installing dependencies..."

# Check if running in CI environment
if [ "$CI" = "true" ] || [ "$GITHUB_ACTIONS" = "true" ]; then
  echo "🔧 CI environment detected - using native npm install (Linux binaries)"
  cd dist/layers/nodejs
  npm ci --production --omit=dev 2>&1 | grep -v 'npm notice' || true
  cd ../../..
else
  # Local environment - check OS
  if [[ "$OSTYPE" == "darwin"* ]] || [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
    echo "🐳 Local macOS/Windows detected - using Docker for Linux binaries"

    # Check if Docker is running
    if ! docker info > /dev/null 2>&1; then
      echo "❌ Docker is not running. Please start Docker and try again."
      echo "   Sharp library requires Linux binaries for Lambda runtime."
      exit 1
    fi

    # Use Amazon Linux 2 image with Node.js 20 (compatible with Lambda)
    docker run --rm \
      -v "$PWD/dist/layers/nodejs":/var/task \
      -w /var/task \
      --platform linux/amd64 \
      node:20-alpine \
      sh -c "apk add --no-cache python3 make g++ && npm ci --production --omit=dev 2>&1 | grep -v 'npm notice' || true"

    echo "✅ Dependencies installed with Linux binaries via Docker"
  else
    echo "🐧 Linux environment detected - using native npm install"
    cd dist/layers/nodejs
    npm ci --production --omit=dev 2>&1 | grep -v 'npm notice' || true
    cd ../../..
  fi
fi

# Now create @layer modules directory
mkdir -p dist/layers/nodejs/node_modules/@layer

# List of layer modules
MODULES=("db-client" "secrets" "s3-utils" "http" "logger" "validation" "jwt" "bcrypt" "middleware")

# Build each module with ESM format
# Note: We use --format=esm for ES Modules with a banner for CommonJS interop
# This allows the bundled ESM code to work with external CJS dependencies (mongodb, bcryptjs, etc.)
# See ESM-GUIDE.md for more details on module compatibility
for module in "${MODULES[@]}"; do
  echo "Building @layer/$module..."

  # Create module directory
  mkdir -p "dist/layers/nodejs/node_modules/@layer/$module"

  # Compile TypeScript to JavaScript using esbuild with ESM/CJS interop
  npx esbuild "layers/shared/$module.ts" \
    --bundle \
    --platform=node \
    --target=node20 \
    --format=esm \
    --outfile="dist/layers/nodejs/node_modules/@layer/$module/index.js" \
    --external:@aws-sdk/* \
    --external:mongodb \
    --external:bcryptjs \
    --external:jsonwebtoken \
    --external:sharp \
    --external:pino \
    --external:zod \
    --banner:js="import { createRequire } from 'module'; const require = createRequire(import.meta.url);" \
    --minify \
    --sourcemap

  # Create package.json for ESM support with main entry point
  echo '{"type":"module","main":"index.js"}' > "dist/layers/nodejs/node_modules/@layer/$module/package.json"
done

# Remove any TypeScript source files that might have been copied
rm -f dist/layers/nodejs/*.ts

# Bundle the layer
cd dist/layers
zip -rq ../shared-layer.zip nodejs
cd ../..

echo "✅ Layer built successfully: dist/shared-layer.zip"
ls -lh dist/shared-layer.zip
echo ""
echo "📦 Layer modules:"
ls -1 dist/layers/nodejs/node_modules/@layer/
