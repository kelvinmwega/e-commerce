#!/usr/bin/env bash

set -e

echo "🚀 Starting full build process..."

# Build layer first
echo "================================"
echo "Step 1: Building shared layer..."
echo "================================"
bash scripts/build-layer.sh

# Build Lambda functions
echo ""
echo "================================"
echo "Step 2: Building Lambda functions..."
echo "================================"
bash scripts/build-lambdas.sh

echo ""
echo "✅ Build completed successfully!"
echo ""
echo "📦 Artifacts created:"
echo "  - dist/shared-layer.zip (Lambda Layer)"
for func in auth users products categories health; do
  echo "  - dist/lambdas/$func.zip (Lambda Function)"
done
echo ""
echo "🚀 Ready for deployment!"
