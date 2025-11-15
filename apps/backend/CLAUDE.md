# CLAUDE.md — Car Parts E-Commerce Serverless Project

> **AI Development Guide**: This document defines coding standards, architectural patterns, and best practices for AI-assisted development of this serverless e-commerce platform.

---

## 📋 Project Context

### Overview

A **fully serverless**, cloud-native e-commerce API for automotive parts built on AWS Lambda, API Gateway, and MongoDB Atlas. The architecture prioritizes cost efficiency, automatic scaling, and operational simplicity through Infrastructure as Code (Terraform).

### Key Facts

- **Runtime**: Node.js 20.x (ESM modules)
- **Language**: TypeScript 5.x (strict mode enabled)
- **Architecture**: Event-driven serverless microservices
- **Database**: MongoDB Atlas (carparts database)
- **Infrastructure**: Terraform 1.6+ (modular design)
- **CI/CD**: GitHub Actions
- **Deployment Target**: AWS (multi-region capable)

### Migration Status

✅ **Complete** - Migrated from NestJS monolith to native serverless (v3.0.0)

---

## 🏗️ Architecture Principles

### Core Tenets

1. **Serverless-First**: No servers, no containers—pure Lambda functions
2. **Domain Isolation**: Each Lambda owns its domain (auth, users, products, etc.)
3. **Shared Utilities**: Common logic lives in Lambda Layers, not duplicated
4. **Infrastructure as Code**: 100% Terraform—no manual AWS Console changes
5. **Type Safety**: TypeScript everywhere with strict null checks
6. **Security by Default**: Secrets Manager, IAM least privilege, encrypted at rest/transit

### Architectural Constraints

❌ **Forbidden**:

- No NestJS or Express frameworks
- No monolithic architectures
- No hardcoded secrets or credentials
- No direct database connection strings in code
- No synchronous inter-function calls

✅ **Required**:

- Event-driven Lambda handlers
- Middy middleware for request/response lifecycle
- Zod schemas for all input validation
- Pino structured logging
- AWS SDK v3 (modular imports only)

---

## 📁 Project Structure

```
car-parts-e-commerce/
├── src/
│   └── lambdas/              # Lambda function handlers
│       ├── auth/
│       │   └── handler.ts    # Signup, signin, JWT generation
│       ├── users/
│       │   └── handler.ts    # User CRUD operations
│       ├── products/
│       │   └── handler.ts    # Product CRUD + S3 image uploads
│       ├── categories/
│       │   └── handler.ts    # Category management
│       └── health/
│           └── handler.ts    # Health check endpoint
│
├── layers/
│   └── shared/               # Lambda Layer (reusable utilities)
│       ├── package.json      # Layer dependencies (production only)
│       ├── db-client.ts      # MongoDB connection pooling
│       ├── http.ts           # Standardized HTTP responses
│       ├── logger.ts         # Pino logger with context
│       ├── validation.ts     # Zod schemas + validators
│       ├── jwt.ts            # Token sign/verify
│       ├── bcrypt.ts         # Password hashing
│       ├── s3-utils.ts       # S3 upload/delete + Sharp processing
│       └── secrets.ts        # AWS Secrets Manager integration
│
├── deployment/               # Terraform infrastructure
│   ├── main.tf              # Main orchestration
│   ├── variables.tf         # Input variables
│   ├── outputs.tf           # Stack outputs
│   ├── backend.tf           # Remote state (S3 + DynamoDB)
│   ├── versions.tf          # Provider version constraints
│   ├── modules/             # Reusable Terraform modules
│   │   ├── networking/      # VPC, subnets, NAT, peering
│   │   ├── security/        # IAM, Secrets Manager, KMS, WAF
│   │   ├── lambda/          # Lambda function module
│   │   ├── api-gateway/     # API Gateway + authorizer
│   │   ├── storage/         # S3 + CloudFront
│   │   ├── mongodb-atlas/   # MongoDB cluster
│   │   └── observability/   # CloudWatch, X-Ray, alarms
│   ├── environments/
│   │   ├── test.tfvars      # Test environment config
│   │   └── prod.tfvars      # Production config
│   └── scripts/
│       ├── init.sh          # Initialize Terraform backend
│       ├── apply.sh         # Deploy infrastructure
│       └── destroy.sh       # Teardown infrastructure
│
├── scripts/
│   ├── build-lambdas.sh     # esbuild → ESM bundles → zip
│   └── build-layer.sh       # Compile layer → nodejs/ structure → zip
│
├── .github/workflows/
│   ├── deploy.yml           # CI/CD deployment pipeline
│   └── destroy.yml          # Infrastructure teardown
│
├── package.json             # Root dependencies (dev only)
├── tsconfig.json            # TypeScript config (ESM + strict)
├── README.md                # User-facing documentation
├── ADR-001-SERVERLESS-INFRASTRUCTURE.md  # Architecture decisions
└── CLAUDE.md                # This file
```

---

## 🔧 Coding Standards

### TypeScript Configuration

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  }
}
```

### Import Conventions

**Lambda Handlers** (src/lambdas/\*/handler.ts):

```typescript
// AWS Lambda types (always first)
import {
  APIGatewayProxyEventV2,
  APIGatewayProxyResultV2,
  Context
} from 'aws-lambda';

// Middleware (Middy)
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';

// Validation (Zod)
import { z } from 'zod';

// MongoDB (if needed)
import { ObjectId } from 'mongodb';

// Shared layer utilities (use @layer/* paths)
import { getMongoClient } from '@layer/db-client';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  serverError
} from '@layer/http';
import { createContextLogger } from '@layer/logger';
import { validateBody, isValidationError } from '@layer/validation';
import { signToken, verifyToken } from '@layer/jwt';
import { hashPassword, comparePassword } from '@layer/bcrypt';
import { processAndUploadImage, deleteFromS3 } from '@layer/s3-utils';
```

**Shared Layer Modules** (layers/shared/\*.ts):

```typescript
// Use .js extensions for ESM imports (required for Lambda)
import { getSecret } from './secrets.js';
import { logger } from './logger.js';
```

### Naming Conventions

| Type                      | Convention                       | Example                                |
| ------------------------- | -------------------------------- | -------------------------------------- |
| **Lambda Functions**      | lowercase-hyphen                 | `carparts-auth-prod`                   |
| **Handler Files**         | handler.ts                       | `src/lambdas/auth/handler.ts`          |
| **Layer Modules**         | kebab-case.ts                    | `db-client.ts`, `s3-utils.ts`          |
| **Validation Schemas**    | PascalCase + Schema suffix       | `SignupSchema`, `CreateProductSchema`  |
| **Type Definitions**      | PascalCase + Input/Output suffix | `SignupInput`, `ProductOutput`         |
| **Environment Variables** | UPPER_SNAKE_CASE                 | `JWT_SECRET_ARN`, `MONGODB_URI_SECRET` |
| **Terraform Resources**   | snake_case                       | `lambda_functions`, `api_gateway`      |

---

## 🎯 Lambda Handler Pattern

### Standard Handler Template

Every Lambda handler MUST follow this structure:

```typescript
import {
  APIGatewayProxyEventV2,
  APIGatewayProxyResultV2,
  Context
} from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import { z } from 'zod';

import { getMongoClient } from '@layer/db-client';
import { ok, badRequest, serverError } from '@layer/http';
import { createContextLogger } from '@layer/logger';
import { validateBody, isValidationError } from '@layer/validation';

// 1. Define Zod validation schemas
const CreateResourceSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional()
});

type CreateResourceInput = z.infer<typeof CreateResourceSchema>;

// 2. Base handler function (async)
const baseHandler = async (
  event: APIGatewayProxyEventV2,
  context: Context
): Promise<APIGatewayProxyResultV2> => {
  const log = createContextLogger(context);
  const method = event.requestContext.http.method;
  const path = event.requestContext.http.path;

  log.info({ method, path }, 'Request received');

  try {
    const db = await getMongoClient();
    const collection = db.collection('resources');

    // 3. Route by HTTP method and path
    if (method === 'POST' && path.includes('/create')) {
      const validated = validateBody(CreateResourceSchema, event.body);

      if (isValidationError(validated)) {
        return validated; // Returns badRequest() automatically
      }

      const result = await collection.insertOne({
        ...validated,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      log.info({ id: result.insertedId }, 'Resource created');
      return ok({ id: result.insertedId, ...validated });
    }

    return badRequest('Unsupported route');
  } catch (error) {
    log.error({ error }, 'Handler error');
    return serverError('An error occurred processing your request');
  }
};

// 4. Export wrapped handler with Middy
export const handler = middy(baseHandler)
  .use(httpJsonBodyParser())
  .use(httpErrorHandler());
```

### Handler Responsibilities

Each Lambda handler should:

1. **Log Request Context**: Use `createContextLogger(context)` for structured logging
2. **Validate Input**: Use Zod schemas via `validateBody()` helper
3. **Route Logic**: Switch on HTTP method + path segments
4. **Database Operations**: Use cached MongoDB client from layer
5. **Error Handling**: Catch all errors and return standardized responses
6. **Return Properly**: Always return `APIGatewayProxyResultV2` objects

---

## 📦 Shared Layer Guidelines

### Layer Module Structure

Each module in `layers/shared/` MUST:

- Export named functions (no default exports)
- Use `.js` extensions in imports (ESM requirement)
- Handle errors gracefully with logging
- Cache expensive resources (DB connections, secrets)
- Be stateless (no global mutable state)

### Example: db-client.ts

```typescript
import { MongoClient, Db } from 'mongodb';
import { getSecret } from './secrets.js';
import { logger } from './logger.js';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

/**
 * Get MongoDB database connection (cached across invocations)
 * @returns {Promise<Db>} MongoDB database instance
 */
export async function getMongoClient(): Promise<Db> {
  if (cachedDb && cachedClient) {
    logger.info('Using cached MongoDB connection');
    return cachedDb;
  }

  try {
    const mongoUri = await getSecret('MONGODB_URI_SECRET');

    cachedClient = new MongoClient(mongoUri);
    await cachedClient.connect();

    cachedDb = cachedClient.db('carparts');

    logger.info('MongoDB connection established');
    return cachedDb;
  } catch (error) {
    logger.error({ error }, 'Failed to connect to MongoDB');
    throw new Error('Database connection failed');
  }
}

/**
 * Close MongoDB connection (use sparingly, Lambda reuses containers)
 */
export async function closeConnection(): Promise<void> {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    cachedDb = null;
    logger.info('MongoDB connection closed');
  }
}
```

### Layer Usage Rules

1. **Import Paths**: Use `@layer/*` in Lambda handlers (configured in tsconfig.json)
2. **Dependencies**: Layer has its own `package.json` with production deps only
3. **Build Process**: esbuild bundles each module into `nodejs/node_modules/@layer/*/index.js`
4. **Size Limit**: Keep layer under 50MB (unzipped) for optimal cold starts
5. **Versioning**: Update layer version when shared code changes

---

## ✅ Validation with Zod

### Schema Patterns

```typescript
import { z } from 'zod';

// Email validation
export const EmailSchema = z.string().email().toLowerCase();

// Password requirements
export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

// MongoDB ObjectId validation
export const ObjectIdSchema = z
  .string()
  .refine(val => /^[0-9a-fA-F]{24}$/.test(val), {
    message: 'Invalid ObjectId format'
  });

// Request body schema composition
const SignupSchema = z.object({
  name: z.string().min(1).max(32),
  email: EmailSchema,
  password: PasswordSchema,
  about: z.string().optional().default('')
});

type SignupInput = z.infer<typeof SignupSchema>;
```

### Validation Helper Usage

```typescript
import { validateBody, isValidationError } from '@layer/validation';

const validated = validateBody(SignupSchema, event.body);

if (isValidationError(validated)) {
  return validated; // Already formatted as badRequest() response
}

// Type is now SignupInput (safe to use)
const { name, email, password } = validated;
```

---

## 🔐 Security Best Practices

### Secrets Management

**❌ NEVER**:

```typescript
const JWT_SECRET = 'hardcoded-secret'; // NEVER DO THIS
const mongoUri = 'mongodb+srv://user:pass@...'; // NEVER DO THIS
```

**✅ ALWAYS**:

```typescript
import { getSecret } from '@layer/secrets';

const jwtSecret = await getSecret('JWT_SECRET_ARN');
const mongoUri = await getSecret('MONGODB_URI_SECRET');
```

### Authentication Flow

```typescript
// 1. Password Hashing (signup)
import { hashPassword } from '@layer/bcrypt';
const hashedPassword = await hashPassword(plainTextPassword);

// 2. Password Verification (signin)
import { comparePassword } from '@layer/bcrypt';
const isValid = await comparePassword(plainTextPassword, hashedPassword);

// 3. JWT Generation
import { signToken } from '@layer/jwt';
const token = await signToken({
  sub: user._id.toString(),
  email: user.email,
  role: user.role.toString()
});

// 4. JWT Verification (authorizer)
import { verifyToken } from '@layer/jwt';
const payload = await verifyToken(token);
```

### IAM Least Privilege

Lambda functions get ONLY the permissions they need:

- **auth**: Secrets Manager (JWT secret + MongoDB URI)
- **products**: S3 (PutObject, GetObject, DeleteObject) + Secrets Manager (MongoDB URI)
- **users/categories**: Secrets Manager (MongoDB URI only)
- **health**: No special permissions (just CloudWatch Logs)

---

## 🧪 Testing Standards

### Unit Test Structure

```typescript
// src/lambdas/auth/handler.test.ts
import { handler } from './handler';
import { APIGatewayProxyEventV2 } from 'aws-lambda';

describe('Auth Handler', () => {
  describe('POST /auth/signup', () => {
    it('should create a new user with valid input', async () => {
      const event = {
        requestContext: {
          http: { method: 'POST', path: '/auth/signup' }
        },
        body: JSON.stringify({
          name: 'Test User',
          email: 'test@example.com',
          password: 'Test123!'
        })
      } as APIGatewayProxyEventV2;

      const result = await handler(event);

      expect(result.statusCode).toBe(201);
      expect(JSON.parse(result.body).success).toBe(true);
    });

    it('should reject invalid email format', async () => {
      const event = {
        requestContext: {
          http: { method: 'POST', path: '/auth/signup' }
        },
        body: JSON.stringify({
          name: 'Test',
          email: 'invalid-email',
          password: 'Test123!'
        })
      } as APIGatewayProxyEventV2;

      const result = await handler(event);

      expect(result.statusCode).toBe(400);
    });
  });
});
```

### Testing Requirements

- **Coverage Target**: ≥80% for all Lambda handlers
- **Test Files**: Co-located with handlers (`*.test.ts`)
- **Mock External Services**: MongoDB, S3, Secrets Manager
- **Test Isolation**: Each test should be independent
- **Run Tests**: `npm test` (before every commit)

---

## 🚀 Build & Deployment

### Build Process

```bash
# Build all Lambda functions
npm run build:lambdas
# Output: dist/lambdas/{auth,users,products,categories,health}.zip

# Build shared layer
npm run build:layer
# Output: dist/shared-layer.zip

# Build everything
npm run build
```

### Build Script Details (scripts/build-lambdas.sh)

```bash
#!/usr/bin/env bash
set -e

FUNCTIONS=("auth" "users" "products" "categories" "health")

for func in "${FUNCTIONS[@]}"; do
  npx esbuild "src/lambdas/$func/handler.ts" \
    --bundle \
    --platform=node \
    --target=node20 \
    --format=esm \
    --outfile="dist/lambdas/$func/index.js" \
    --external:@aws-sdk/* \
    --external:sharp \
    --external:@layer/* \
    --minify \
    --sourcemap

  # ESM support
  echo '{"type":"module"}' > "dist/lambdas/$func/package.json"

  # Create deployment package
  cd "dist/lambdas/$func"
  zip -rq "../$func.zip" index.js index.js.map package.json
  cd ../../..
done
```

### Deployment Workflow

**Local Deployment**:

```bash
cd deployment
terraform init
terraform plan -var-file="environments/test.tfvars"
terraform apply -var-file="environments/test.tfvars"
```

**CI/CD (GitHub Actions)**:

- Push to `develop` → deploys to test
- Push to `main` → deploys to prod
- Workflow: Build → Test → Terraform Apply

---

## 📊 Infrastructure Patterns

### Lambda Function Configuration

```hcl
module "lambda_functions" {
  source   = "./modules/lambda"
  for_each = local.lambda_functions

  function_name = "${local.project_name}-${each.value.name}-${var.environment}"
  handler       = "index.handler"  # MUST match build output
  runtime       = "nodejs20.x"
  memory_size   = each.value.memory_size
  timeout       = each.value.timeout

  source_path      = "../dist/lambdas/${each.value.name}.zip"
  source_code_hash = filebase64sha256("../dist/lambdas/${each.value.name}.zip")

  layers = [aws_lambda_layer_version.shared.arn]

  environment_variables = {
    NODE_ENV                            = var.environment
    LOG_LEVEL                           = var.environment == "prod" ? "info" : "debug"
    MONGODB_URI_SECRET                  = module.security.secret_arns["mongodb_uri"]
    AWS_NODEJS_CONNECTION_REUSE_ENABLED = "1"  # Keep HTTP connections alive
  }
}
```

### Resource Naming Convention

Format: `{project}-{resource}-{environment}`

Examples:

- `carparts-auth-prod`
- `carparts-products-test`
- `carparts-shared-layer-prod`

---

## 🐛 Troubleshooting Guide

### Common Issues

**Issue**: Lambda cold starts > 1s

**Solution**:

- Enable provisioned concurrency (auth, products)
- Reduce bundle size (check externals)
- Use lazy loading for heavy dependencies

**Issue**: MongoDB connection timeout

**Solution**:

- Check VPC peering configuration
- Verify security group rules
- Ensure NAT Gateway is running (private subnets)
- Check MongoDB Atlas IP whitelist

**Issue**: Import errors (`Cannot find module '@layer/*'`)

**Solution**:

- Verify tsconfig.json paths are configured
- Check layer build output structure: `nodejs/node_modules/@layer/*/index.js`
- Ensure layer is attached to Lambda function in Terraform

**Issue**: Validation always fails

**Solution**:

- Check event.body is being parsed (use httpJsonBodyParser middleware)
- Verify schema matches expected input shape
- Log the raw input: `log.debug({ body: event.body })`

---

## 📝 Development Workflow

### Adding a New Lambda Function

1. **Create handler**: `src/lambdas/{name}/handler.ts`
2. **Define schemas**: Add Zod validation schemas
3. **Implement logic**: Follow handler pattern above
4. **Write tests**: Create `handler.test.ts`
5. **Update build script**: Add to FUNCTIONS array in `build-lambdas.sh`
6. **Add to Terraform**: Update `local.lambda_functions` in `deployment/main.tf`
7. **Configure API Gateway**: Add route in `api-gateway` module
8. **Deploy**: Run `terraform apply`

### Adding a New Layer Module

1. **Create module**: `layers/shared/{name}.ts`
2. **Export functions**: Use named exports only
3. **Add dependencies**: Update `layers/shared/package.json` if needed
4. **Update build script**: Add to MODULES array in `build-layer.sh`
5. **Import in handlers**: Use `import { ... } from '@layer/{name}'`
6. **Rebuild layer**: Run `npm run build:layer`
7. **Deploy**: Terraform will detect layer changes automatically

---

## 🎓 Learning Resources

### Essential Reading

- **ADR-001-SERVERLESS-INFRASTRUCTURE.md**: Complete architecture decisions
- **deployment/README.md**: Infrastructure deployment guide
- **AWS Lambda Best Practices**: https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html
- **Middy Documentation**: https://middy.js.org/
- **Zod Documentation**: https://zod.dev/

### Performance Optimization

- **Power Tuning**: Use AWS Lambda Power Tuning to find optimal memory
- **Bundle Analysis**: Run `esbuild --metafile=meta.json --analyze`
- **Cold Start Reduction**: Minimize dependencies, use layers, enable provisioned concurrency
- **Connection Pooling**: Always reuse MongoDB connections across invocations

---

## ✨ Code Quality Checklist

Before committing code, ensure:

- [ ] TypeScript compiles without errors (`npm run build`)
- [ ] All tests pass (`npm test`)
- [ ] Code is formatted (`npm run format`)
- [ ] Linting passes (`npm run lint`)
- [ ] No secrets or credentials in code
- [ ] All inputs are validated with Zod
- [ ] Errors are logged with structured logging
- [ ] HTTP responses use standardized helpers
- [ ] Layer imports use `@layer/*` paths
- [ ] ESM imports use `.js` extensions
- [ ] Handler exports `handler` function wrapped in Middy

---

## 🔄 Version History

- **v3.0.0** (2025-01-01): Serverless migration complete
- **v2.0.0** (2024): NestJS monolith
- **v1.0.0** (2023): Express.js initial version

---

**Maintained by**: Kelvin Mwega (App Artery)
**Last Updated**: 2025-01-01
**Architecture**: Native AWS Serverless
