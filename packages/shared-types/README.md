# @car-parts/shared-types

Shared TypeScript types for the Car Parts E-Commerce platform. This package provides type-safe contracts between the backend API and frontend application.

## Usage

### In Backend (AWS Lambda)

```typescript
import { User, Product, Category, AuthResponse } from '@car-parts/shared-types';

// Use in Lambda handlers
const user: User = await db.collection('users').findOne({ email });
```

### In Frontend (Next.js)

```typescript
import { Product, Category, APIResponse } from '@car-parts/shared-types';

// Use in API calls
const response: APIResponse<Product[]> = await fetch('/api/products');
```

## Type Categories

- **User**: User accounts, roles, authentication
- **Product**: Product catalog, inventory
- **Category**: Product categorization
- **Order**: Order management (future)
- **Auth**: JWT, sessions, authentication responses
- **API**: Generic API responses, errors, pagination

## Development

```bash
# Build types
npm run build

# Type check
npm run type-check

# Clean build artifacts
npm run clean
```
