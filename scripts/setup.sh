#!/usr/bin/env bash
# Setup script for Car Parts E-Commerce Monorepo

set -e

echo "🚀 Setting up Car Parts E-Commerce Monorepo..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js version
echo -e "${BLUE}Checking Node.js version...${NC}"
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
  echo -e "${YELLOW}Warning: Node.js 20+ is recommended. You have $(node -v)${NC}"
else
  echo -e "${GREEN}✓ Node.js $(node -v)${NC}"
fi

# Install root dependencies
echo ""
echo -e "${BLUE}Installing dependencies...${NC}"
npm install

# Build shared types
echo ""
echo -e "${BLUE}Building shared types package...${NC}"
npm run build -w packages/shared-types

# Setup frontend environment
echo ""
echo -e "${BLUE}Setting up frontend environment...${NC}"
if [ ! -f "apps/frontend/.env.local" ]; then
  cp apps/frontend/.env.example apps/frontend/.env.local
  echo -e "${GREEN}✓ Created apps/frontend/.env.local${NC}"
  echo -e "${YELLOW}⚠ Please update apps/frontend/.env.local with your configuration${NC}"
else
  echo -e "${GREEN}✓ apps/frontend/.env.local already exists${NC}"
fi

# Setup backend environment
echo ""
echo -e "${BLUE}Setting up backend environment...${NC}"
if [ ! -f "apps/backend/.env" ]; then
  if [ -f "apps/backend/.env.example" ]; then
    cp apps/backend/.env.example apps/backend/.env
    echo -e "${GREEN}✓ Created apps/backend/.env${NC}"
    echo -e "${YELLOW}⚠ Please update apps/backend/.env with your configuration${NC}"
  else
    echo -e "${YELLOW}⚠ apps/backend/.env.example not found${NC}"
  fi
else
  echo -e "${GREEN}✓ apps/backend/.env already exists${NC}"
fi

# Success message
echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "1. Update environment variables:"
echo "   - apps/frontend/.env.local"
echo "   - apps/backend/.env"
echo ""
echo "2. Start development:"
echo "   npm run dev:frontend   # Start Next.js dev server"
echo "   npm run dev:backend    # Build and test backend"
echo ""
echo "3. Run tests:"
echo "   npm run test           # Test all workspaces"
echo ""
echo -e "${BLUE}For more information, see README.md or CLAUDE.md${NC}"
