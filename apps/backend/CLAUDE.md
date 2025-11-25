# Backend CLAUDE.md — Serverless API

> Lambda-based REST API for Car Parts E-Commerce

## Stack

- **Runtime**: Node.js 20.x (ESM)
- **Framework**: AWS Lambda + API Gateway
- **Database**: MongoDB Atlas
- **Validation**: Zod
- **Middleware**: Middy
- **Logging**: Pino

## Structure

```
src/lambdas/
├── auth/handler.ts       # signup, signin, JWT
├── users/handler.ts      # user CRUD
├── products/handler.ts   # product CRUD + S3 images
├── categories/handler.ts # category management
└── health/handler.ts     # health check

layers/shared/            # Lambda Layer utilities
├── db-client.ts          # MongoDB connection (cached)
├── http.ts               # Response helpers (ok, badRequest, etc.)
├── logger.ts             # Pino structured logging
├── validation.ts         # Zod helpers
├── jwt.ts                # Token sign/verify
├── bcrypt.ts             # Password hashing
├── s3-utils.ts           # S3 + image processing
└── secrets.ts            # AWS Secrets Manager
```

## Commands

```bash
npm run build:lambdas    # Build Lambda functions
npm run build:layer      # Build shared layer
npm run build            # Build all
npm test                 # Run tests
npm run test:e2e         # E2E tests
```

## Lambda Handler Pattern

```typescript
import {
  APIGatewayProxyEventV2,
  APIGatewayProxyResultV2,
  Context
} from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import { z } from 'zod';

import { getMongoClient } from '@layer/db-client';
import { ok, badRequest, serverError } from '@layer/http';
import { createContextLogger } from '@layer/logger';
import { validateBody, isValidationError } from '@layer/validation';

const InputSchema = z.object({
  name: z.string().min(1)
});

const baseHandler = async (
  event: APIGatewayProxyEventV2,
  context: Context
): Promise<APIGatewayProxyResultV2> => {
  const log = createContextLogger(context);
  const method = event.requestContext.http.method;

  try {
    const db = await getMongoClient();

    if (method === 'POST') {
      const validated = validateBody(InputSchema, event.body);
      if (isValidationError(validated)) return validated;

      const result = await db.collection('items').insertOne(validated);
      return ok({ id: result.insertedId });
    }

    return badRequest('Unsupported route');
  } catch (error) {
    log.error({ error }, 'Handler error');
    return serverError('Processing error');
  }
};

export const handler = middy(baseHandler).use(httpJsonBodyParser());
```

## Layer Import Convention

```typescript
// In Lambda handlers - use @layer/* alias
import { getMongoClient } from '@layer/db-client';
import { ok, badRequest } from '@layer/http';

// In layer modules - use .js extension (ESM)
import { getSecret } from './secrets.js';
```

## Validation Patterns

```typescript
import { z } from 'zod';

// Common schemas
const EmailSchema = z.string().email().toLowerCase();
const PasswordSchema = z
  .string()
  .min(8)
  .regex(/[A-Z]/, 'Needs uppercase')
  .regex(/[0-9]/, 'Needs number');
const ObjectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/);

// Request schema
const SignupSchema = z.object({
  name: z.string().min(1).max(32),
  email: EmailSchema,
  password: PasswordSchema
});
```

## HTTP Response Helpers

```typescript
import {
  ok,
  created,
  badRequest,
  unauthorized,
  notFound,
  serverError
} from '@layer/http';

return ok({ data }); // 200
return created({ id }); // 201
return badRequest('Invalid'); // 400
return unauthorized(); // 401
return notFound('Not found'); // 404
return serverError('Error'); // 500
```

## Constraints

❌ **Forbidden**

- No Express/NestJS frameworks
- No hardcoded secrets
- No synchronous inter-Lambda calls
- No `any` types

✅ **Required**

- Middy middleware
- Zod validation
- Pino logging
- AWS SDK v3 (modular imports)

## API Endpoints

| Route              | Method  | Auth  | Lambda     |
| ------------------ | ------- | ----- | ---------- |
| `/auth/signup`     | POST    | No    | auth       |
| `/auth/signin`     | POST    | No    | auth       |
| `/users/:id`       | GET/PUT | Yes   | users      |
| `/products`        | GET     | No    | products   |
| `/product/:id`     | GET     | No    | products   |
| `/product/create`  | POST    | Admin | products   |
| `/categories`      | GET     | No    | categories |
| `/category/create` | POST    | Admin | categories |
| `/health`          | GET     | No    | health     |

## Environment Variables

```bash
AWS_REGION=us-east-1
MONGODB_URI_SECRET=arn:aws:secretsmanager:...
JWT_SECRET_ARN=arn:aws:secretsmanager:...
S3_BUCKET_NAME=carparts-products-prod
```

---

See `ADR-001-SERVERLESS-INFRASTRUCTURE.md` for architecture decisions.
type SignupInput = z.infer<typeof SignupSchema>;

````

### Validation Helper Usage

```typescript
import { validateBody, isValidationError } from '@layer/validation';

const validated = validateBody(SignupSchema, event.body);

if (isValidationError(validated)) {
  return validated; // Already formatted as badRequest() response
}

// Type is now SignupInput (safe to use)
const { name, email, password } = validated;
````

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
