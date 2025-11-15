# DynamoDB Migration Plan: Phase 2

> **Migration Strategy**: MongoDB Atlas → AWS DynamoDB
> **Target Start Date**: February 2025
> **Estimated Duration**: 2-3 weeks
> **Status**: 📋 Planning Phase

---

## Executive Summary

This document outlines the **complete migration strategy** from MongoDB Atlas to AWS DynamoDB for the Car Parts E-Commerce serverless application. The migration aims to:

- ✅ **Reduce database costs by 90%** ($57/month → $5/month)
- ✅ **Eliminate network latency** (DynamoDB in same AWS region as Lambda)
- ✅ **Improve scalability** (DynamoDB auto-scales to millions of requests)
- ✅ **Native AWS integration** (IAM auth, VPC endpoints, X-Ray tracing)

---

## Table of Contents

1. [Migration Rationale](#migration-rationale)
2. [Access Pattern Analysis](#access-pattern-analysis)
3. [Single-Table Design](#single-table-design)
4. [DynamoDB Schema](#dynamodb-schema)
5. [Global Secondary Indexes](#global-secondary-indexes)
6. [Layer Refactoring](#layer-refactoring)
7. [Lambda Function Updates](#lambda-function-updates)
8. [Data Migration Strategy](#data-migration-strategy)
9. [Terraform Infrastructure](#terraform-infrastructure)
10. [Testing Strategy](#testing-strategy)
11. [Rollback Plan](#rollback-plan)
12. [Migration Checklist](#migration-checklist)

---

## Migration Rationale

### Cost Comparison (Monthly)

| Component                | MongoDB Atlas (M10) | DynamoDB On-Demand | Savings |
| ------------------------ | ------------------- | ------------------ | ------- |
| Base cost                | $57.00              | $0.00              | -       |
| Write requests (100K/mo) | Included            | $1.25              | -       |
| Read requests (900K/mo)  | Included            | $0.22              | -       |
| Storage (5GB)            | Included            | $1.25              | -       |
| Data transfer (1GB)      | $0.00 (same region) | $0.00              | -       |
| Backups (PITR)           | Extra               | $2.50              | -       |
| **Total**                | **$57.00/month**    | **$5.22/month**    | **91%** |

### Performance Benefits

| Metric                | MongoDB Atlas      | DynamoDB         |
| --------------------- | ------------------ | ---------------- |
| Average read latency  | 15-30ms            | 5-10ms (same AZ) |
| Average write latency | 20-40ms            | 10-15ms          |
| Cold start overhead   | 150ms (connection) | 0ms (HTTP API)   |
| Auto-scaling          | Manual             | Automatic        |
| Max throughput        | Cluster-dependent  | Unlimited        |

### Operational Benefits

- **No connection pooling needed**: DynamoDB uses HTTP API (no persistent connections)
- **No VPC peering required**: DynamoDB uses VPC endpoints (private connectivity)
- **IAM-based authentication**: No credentials to manage (uses Lambda execution role)
- **Built-in encryption**: Encryption at rest with KMS (no configuration)
- **Point-in-Time Recovery**: Native backup with 35-day retention

---

## Access Pattern Analysis

### Current Application Access Patterns

#### **Users Domain**

| Access Pattern              | Frequency | MongoDB Query                                         |
| --------------------------- | --------- | ----------------------------------------------------- |
| Get user by ID              | High      | `users.findOne({ _id: ObjectId(userId) })`            |
| Get user by email (login)   | High      | `users.findOne({ email: 'user@example.com' })`        |
| Update user profile         | Medium    | `users.updateOne({ _id }, { $set: {...} })`           |
| Get user's purchase history | Medium    | `users.findOne({ _id }, { projection: { history } })` |
| List all users (admin)      | Low       | `users.find({}).limit(100)`                           |

#### **Products Domain**

| Access Pattern               | Frequency | MongoDB Query                                             |
| ---------------------------- | --------- | --------------------------------------------------------- |
| Get product by ID            | High      | `products.findOne({ _id: ObjectId(productId) })`          |
| Get products by category     | High      | `products.find({ category: categoryId })`                 |
| Search products by name      | Medium    | `products.find({ name: { $regex: /search/ } })`           |
| Get all products (paginated) | Medium    | `products.find({}).skip(0).limit(20)`                     |
| Get products by price range  | Low       | `products.find({ price: { $gte: 10, $lte: 50 } })`        |
| Update product inventory     | Medium    | `products.updateOne({ _id }, { $inc: { quantity: -1 } })` |

#### **Categories Domain**

| Access Pattern         | Frequency | MongoDB Query                                    |
| ---------------------- | --------- | ------------------------------------------------ |
| Get category by ID     | Medium    | `categories.findOne({ _id: ObjectId(id) })`      |
| Get all categories     | High      | `categories.find({})`                            |
| Get category hierarchy | Medium    | `categories.find({ parentId: categoryId })`      |
| Update category        | Low       | `categories.updateOne({ _id }, { $set: {...} })` |

#### **Orders Domain** (Future)

| Access Pattern       | Frequency | MongoDB Query                                |
| -------------------- | --------- | -------------------------------------------- |
| Create order         | Medium    | `orders.insertOne({ userId, items, total })` |
| Get order by ID      | High      | `orders.findOne({ _id: ObjectId(orderId) })` |
| Get user's orders    | High      | `orders.find({ userId })`                    |
| Get orders by status | Medium    | `orders.find({ status: 'pending' })`         |

---

## Single-Table Design

### Design Principles

**Why Single-Table?**

1. **Minimize costs**: Each table has fixed overhead costs
2. **Optimize for access patterns**: Pre-join related data
3. **Atomic transactions**: Multiple entity types in one table = one transaction
4. **Reduce latency**: One query instead of multiple joins

**Trade-offs**:

- ❌ More complex initial design (requires upfront access pattern analysis)
- ❌ Harder to understand for relational database developers
- ✅ Faster queries (no joins, pre-materialized relationships)
- ✅ Lower costs (one table vs. multiple tables)

### Entity Type Mapping

**MongoDB Collections** → **DynamoDB Single Table**

```
MongoDB:                          DynamoDB:
┌─────────────┐                  ┌──────────────────────────┐
│ users       │                  │  carparts-data-{env}     │
├─────────────┤                  ├──────────────────────────┤
│ products    │   ────────→      │  PK            SK        │
├─────────────┤                  │  USER#123      PROFILE   │
│ categories  │                  │  USER#123      ORDER#456 │
├─────────────┤                  │  PRODUCT#789   METADATA  │
│ orders      │                  │  CATEGORY#abc  INFO      │
└─────────────┘                  └──────────────────────────┘
```

### Partition Key (PK) and Sort Key (SK) Strategy

**Pattern**: `{ENTITY_TYPE}#{ID}` for PK, descriptive SK for entity variant.

```
PK Format:
- USER#{userId}
- PRODUCT#{productId}
- CATEGORY#{categoryId}
- ORDER#{orderId}

SK Format:
- PROFILE (for main entity data)
- METADATA (for additional attributes)
- ORDER#{timestamp} (for user's orders)
- REVIEW#{reviewId} (for product reviews)
```

---

## DynamoDB Schema

### Table Structure

**Table Name**: `carparts-data-{environment}`

**Primary Key**:

- **Partition Key (PK)**: `string` - Entity identifier
- **Sort Key (SK)**: `string` - Entity type or relationship

**Attributes**:

```typescript
interface DynamoDBItem {
  // Primary Keys (required)
  PK: string; // Partition key
  SK: string; // Sort key

  // Common Attributes
  EntityType: string; // "USER" | "PRODUCT" | "CATEGORY" | "ORDER"
  CreatedAt: string; // ISO 8601 timestamp
  UpdatedAt: string; // ISO 8601 timestamp

  // Entity-Specific Attributes (conditional)
  // User
  Email?: string; // Indexed via GSI1
  Name?: string;
  PasswordHash?: string;
  Role?: number; // 0 = user, 1 = admin
  About?: string;

  // Product
  ProductName?: string; // Indexed via GSI2 (search)
  Description?: string;
  Price?: number;
  Quantity?: number;
  Shipping?: number;
  CategoryId?: string; // Reference to CATEGORY#{id}
  ImageUrl?: string;

  // Category
  CategoryName?: string;
  Slug?: string;

  // Order
  OrderId?: string;
  UserId?: string;
  Items?: object[]; // Array of {productId, quantity, price}
  Total?: number;
  Status?: string; // "pending" | "shipped" | "delivered"
}
```

### Entity Patterns

#### **1. User Entity**

```typescript
// Primary user record
{
  PK: "USER#69078447338",
  SK: "PROFILE",
  EntityType: "USER",
  Email: "john@example.com",
  Name: "John Doe",
  PasswordHash: "$2b$10$...",
  Role: 0,
  About: "Car enthusiast",
  CreatedAt: "2025-01-15T10:30:00Z",
  UpdatedAt: "2025-01-20T14:45:00Z"
}

// User's order (denormalized for fast access)
{
  PK: "USER#69078447338",
  SK: "ORDER#2025-01-15T10:30:00Z#ORDER123",
  EntityType: "USER_ORDER",
  OrderId: "ORDER123",
  Total: 129.99,
  Status: "delivered",
  Items: [
    { productId: "PRODUCT#789", name: "Brake Pads", quantity: 2, price: 49.99 },
    { productId: "PRODUCT#456", name: "Oil Filter", quantity: 1, price: 29.99 }
  ],
  CreatedAt: "2025-01-15T10:30:00Z"
}
```

**Access Patterns Supported**:

- ✅ Get user by ID: `Query(PK = "USER#123", SK = "PROFILE")`
- ✅ Get user's orders: `Query(PK = "USER#123", SK begins_with "ORDER#")`

#### **2. Product Entity**

```typescript
// Product record
{
  PK: "PRODUCT#789",
  SK: "METADATA",
  EntityType: "PRODUCT",
  ProductName: "Premium Brake Pads",
  Description: "High-performance ceramic brake pads",
  Price: 49.99,
  Quantity: 150,
  Shipping: 5.99,
  CategoryId: "CATEGORY#abc",
  CategoryName: "Brakes",  // Denormalized for display
  ImageUrl: "https://cdn.example.com/products/789.jpg",
  CreatedAt: "2025-01-10T08:00:00Z",
  UpdatedAt: "2025-01-20T16:00:00Z"
}

// Product review (future)
{
  PK: "PRODUCT#789",
  SK: "REVIEW#USER#123#2025-01-18",
  EntityType: "PRODUCT_REVIEW",
  UserId: "USER#123",
  UserName: "John Doe",  // Denormalized
  Rating: 5,
  Comment: "Excellent quality, highly recommend!",
  CreatedAt: "2025-01-18T12:00:00Z"
}
```

**Access Patterns Supported**:

- ✅ Get product by ID: `Query(PK = "PRODUCT#789", SK = "METADATA")`
- ✅ Get product reviews: `Query(PK = "PRODUCT#789", SK begins_with "REVIEW#")`

#### **3. Category Entity**

```typescript
{
  PK: "CATEGORY#abc",
  SK: "INFO",
  EntityType: "CATEGORY",
  CategoryName: "Brakes",
  Slug: "brakes",
  CreatedAt: "2025-01-01T00:00:00Z",
  UpdatedAt: "2025-01-01T00:00:00Z"
}
```

#### **4. Order Entity**

```typescript
{
  PK: "ORDER#ORDER123",
  SK: "DETAILS",
  EntityType: "ORDER",
  OrderId: "ORDER123",
  UserId: "USER#69078447338",
  UserEmail: "john@example.com",  // Denormalized
  Items: [
    { productId: "PRODUCT#789", name: "Brake Pads", quantity: 2, price: 49.99 },
    { productId: "PRODUCT#456", name: "Oil Filter", quantity: 1, price: 29.99 }
  ],
  Total: 129.99,
  Status: "delivered",
  ShippingAddress: {
    street: "123 Main St",
    city: "New York",
    zip: "10001"
  },
  CreatedAt: "2025-01-15T10:30:00Z",
  UpdatedAt: "2025-01-16T14:00:00Z"
}
```

---

## Global Secondary Indexes

### GSI1: Email Lookup (User Login)

**Purpose**: Enable user lookup by email (login use case).

**Index Keys**:

- **Partition Key**: `Email` (string)
- **Sort Key**: `EntityType` (string)

**Projection**: `ALL` (include all attributes)

**Access Pattern**:

```typescript
// Query user by email
const params = {
  TableName: 'carparts-data-test',
  IndexName: 'GSI1-Email',
  KeyConditionExpression: 'Email = :email',
  ExpressionAttributeValues: {
    ':email': 'john@example.com'
  }
};
```

**Cost**: ~$0.50/month (100K reads, sparse index)

### GSI2: Product Name Search

**Purpose**: Enable product search by name (keyword search).

**Index Keys**:

- **Partition Key**: `EntityType` (string) - Always "PRODUCT"
- **Sort Key**: `ProductName` (string)

**Projection**: `KEYS_ONLY` (minimize storage costs)

**Access Pattern**:

```typescript
// Search products by name prefix
const params = {
  TableName: 'carparts-data-test',
  IndexName: 'GSI2-ProductSearch',
  KeyConditionExpression:
    'EntityType = :type AND begins_with(ProductName, :search)',
  ExpressionAttributeValues: {
    ':type': 'PRODUCT',
    ':search': 'Brake'
  }
};
```

**Cost**: ~$0.30/month (50K reads, keys-only projection)

### GSI3: Category Products

**Purpose**: Get all products in a category.

**Index Keys**:

- **Partition Key**: `CategoryId` (string)
- **Sort Key**: `ProductName` (string)

**Projection**: `ALL`

**Access Pattern**:

```typescript
// Get all products in category
const params = {
  TableName: 'carparts-data-test',
  IndexName: 'GSI3-CategoryProducts',
  KeyConditionExpression: 'CategoryId = :categoryId',
  ExpressionAttributeValues: {
    ':categoryId': 'CATEGORY#abc'
  }
};
```

**Cost**: ~$0.40/month (80K reads)

### GSI4: Order Status (Admin)

**Purpose**: Get all orders by status (admin dashboard).

**Index Keys**:

- **Partition Key**: `Status` (string)
- **Sort Key**: `CreatedAt` (string)

**Projection**: `ALL`

**Access Pattern**:

```typescript
// Get all pending orders
const params = {
  TableName: 'carparts-data-test',
  IndexName: 'GSI4-OrderStatus',
  KeyConditionExpression: 'Status = :status',
  ExpressionAttributeValues: {
    ':status': 'pending'
  },
  ScanIndexForward: false // Newest first
};
```

**Cost**: ~$0.20/month (30K reads)

---

## Layer Refactoring

### Replace `db-client.ts` with `dynamodb-client.ts`

#### New DynamoDB Client ([layers/shared/dynamodb-client.ts](layers/shared/dynamodb-client.ts))

```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  DeleteCommand
} from '@aws-sdk/lib-dynamodb';
import { logger } from './logger.js';

// Singleton client (reused across invocations)
let cachedClient: DynamoDBDocumentClient | null = null;

/**
 * Get DynamoDB Document Client (cached)
 */
export function getDynamoDBClient(): DynamoDBDocumentClient {
  if (cachedClient) {
    logger.info('Using cached DynamoDB client');
    return cachedClient;
  }

  const client = new DynamoDBClient({
    region: process.env.AWS_REGION || 'us-east-1'
  });

  // Document client for easier object mapping
  cachedClient = DynamoDBDocumentClient.from(client, {
    marshallOptions: {
      removeUndefinedValues: true, // Remove undefined fields
      convertEmptyValues: false // Don't convert empty strings to null
    },
    unmarshallOptions: {
      wrapNumbers: false // Return numbers as native JS numbers
    }
  });

  logger.info('DynamoDB client initialized');
  return cachedClient;
}

/**
 * Get table name for current environment
 */
export function getTableName(): string {
  const env = process.env.NODE_ENV || 'test';
  return `carparts-data-${env}`;
}

/**
 * Helper: Get item by PK and SK
 */
export async function getItem(PK: string, SK: string) {
  const client = getDynamoDBClient();
  const result = await client.send(
    new GetCommand({
      TableName: getTableName(),
      Key: { PK, SK }
    })
  );
  return result.Item;
}

/**
 * Helper: Put item
 */
export async function putItem(item: Record<string, any>) {
  const client = getDynamoDBClient();
  await client.send(
    new PutCommand({
      TableName: getTableName(),
      Item: {
        ...item,
        UpdatedAt: new Date().toISOString()
      }
    })
  );
}

/**
 * Helper: Query items by PK
 */
export async function queryByPK(PK: string, SKPrefix?: string) {
  const client = getDynamoDBClient();

  const params: any = {
    TableName: getTableName(),
    KeyConditionExpression: SKPrefix
      ? 'PK = :pk AND begins_with(SK, :sk)'
      : 'PK = :pk',
    ExpressionAttributeValues: SKPrefix
      ? { ':pk': PK, ':sk': SKPrefix }
      : { ':pk': PK }
  };

  const result = await client.send(new QueryCommand(params));
  return result.Items || [];
}

/**
 * Helper: Query GSI
 */
export async function queryGSI(
  indexName: string,
  keyCondition: string,
  values: Record<string, any>
) {
  const client = getDynamoDBClient();

  const result = await client.send(
    new QueryCommand({
      TableName: getTableName(),
      IndexName: indexName,
      KeyConditionExpression: keyCondition,
      ExpressionAttributeValues: values
    })
  );

  return result.Items || [];
}

/**
 * Helper: Update item
 */
export async function updateItem(
  PK: string,
  SK: string,
  updates: Record<string, any>
) {
  const client = getDynamoDBClient();

  // Build update expression
  const updateExpressionParts: string[] = [];
  const expressionAttributeNames: Record<string, string> = {};
  const expressionAttributeValues: Record<string, any> = {};

  Object.entries(updates).forEach(([key, value], index) => {
    const nameKey = `#attr${index}`;
    const valueKey = `:val${index}`;

    updateExpressionParts.push(`${nameKey} = ${valueKey}`);
    expressionAttributeNames[nameKey] = key;
    expressionAttributeValues[valueKey] = value;
  });

  // Add UpdatedAt timestamp
  updateExpressionParts.push('#updatedAt = :updatedAt');
  expressionAttributeNames['#updatedAt'] = 'UpdatedAt';
  expressionAttributeValues[':updatedAt'] = new Date().toISOString();

  await client.send(
    new UpdateCommand({
      TableName: getTableName(),
      Key: { PK, SK },
      UpdateExpression: `SET ${updateExpressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues
    })
  );
}

/**
 * Helper: Delete item
 */
export async function deleteItem(PK: string, SK: string) {
  const client = getDynamoDBClient();
  await client.send(
    new DeleteCommand({
      TableName: getTableName(),
      Key: { PK, SK }
    })
  );
}

/**
 * Generate unique ID (for Orders, Reviews, etc.)
 */
export function generateId(prefix: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}#${timestamp}${random}`;
}
```

### Update Layer Build Script

**Add DynamoDB Client to Layer** ([scripts/build-layer.sh](scripts/build-layer.sh)):

```bash
MODULES=(
  "dynamodb-client"  # ← Add this
  "secrets"
  "s3-utils"
  "http"
  "logger"
  "validation"
  "jwt"
  "bcrypt"
  "middleware"
)
```

---

## Lambda Function Updates

### Auth Lambda Migration

**Before** (MongoDB):

```typescript
// src/lambdas/auth/handler.ts (MongoDB)

import { getMongoClient } from '@layer/db-client';

// Signup
const db = await getMongoClient();
const usersCollection = db.collection('users');

const existingUser = await usersCollection.findOne({ email });
if (existingUser) {
  return badRequest('User already exists');
}

const result = await usersCollection.insertOne({
  name,
  email,
  password: hashedPassword,
  role: 0,
  createdAt: new Date(),
  updatedAt: new Date()
});

const user = await usersCollection.findOne({ _id: result.insertedId });
```

**After** (DynamoDB):

```typescript
// src/lambdas/auth/handler.ts (DynamoDB)

import { queryGSI, putItem, getItem, generateId } from '@layer/dynamodb-client';

// Signup
// Check if user exists (GSI1 lookup by email)
const existingUsers = await queryGSI('GSI1-Email', 'Email = :email', {
  ':email': email.toLowerCase()
});

if (existingUsers.length > 0) {
  return badRequest('User already exists');
}

// Generate user ID
const userId = generateId('USER');

// Create user
await putItem({
  PK: userId,
  SK: 'PROFILE',
  EntityType: 'USER',
  Email: email.toLowerCase(),
  Name: name,
  PasswordHash: hashedPassword,
  Role: 0,
  About: '',
  CreatedAt: new Date().toISOString(),
  UpdatedAt: new Date().toISOString()
});

// Retrieve user
const user = await getItem(userId, 'PROFILE');
```

### Products Lambda Migration

**Before** (MongoDB):

```typescript
// Get products by category
const products = await productsCollection
  .find({ category: categoryId })
  .limit(20)
  .toArray();
```

**After** (DynamoDB):

```typescript
// Get products by category (GSI3)
const products = await queryGSI(
  'GSI3-CategoryProducts',
  'CategoryId = :categoryId',
  { ':categoryId': `CATEGORY#${categoryId}` }
);
```

### Migration Checklist per Lambda

- [ ] **Auth Lambda**
  - [ ] Replace `getMongoClient()` with `getDynamoDBClient()`
  - [ ] Update signup: `insertOne()` → `putItem()`
  - [ ] Update signin: `findOne({ email })` → `queryGSI('GSI1-Email', ...)`
  - [ ] Test signup flow
  - [ ] Test signin flow

- [ ] **Users Lambda**
  - [ ] Update getUserProfile: `findOne({ _id })` → `getItem(userId, 'PROFILE')`
  - [ ] Update updateProfile: `updateOne()` → `updateItem()`
  - [ ] Test profile retrieval
  - [ ] Test profile update

- [ ] **Products Lambda**
  - [ ] Update getProducts: `find()` → `queryGSI('GSI3-CategoryProducts', ...)`
  - [ ] Update getProductById: `findOne({ _id })` → `getItem(productId, 'METADATA')`
  - [ ] Update createProduct: `insertOne()` → `putItem()`
  - [ ] Update searchProducts: `find({ name: regex })` → `queryGSI('GSI2-ProductSearch', ...)`
  - [ ] Test product CRUD operations

- [ ] **Categories Lambda**
  - [ ] Update getCategories: `find()` → `queryByPK('CATEGORY', 'INFO')`
  - [ ] Update getCategoryById: `findOne({ _id })` → `getItem(categoryId, 'INFO')`
  - [ ] Test category retrieval

---

## Data Migration Strategy

### Phase 1: Parallel Writes (Dual-Write Pattern)

**Strategy**: Write to both MongoDB and DynamoDB simultaneously.

**Implementation**:

```typescript
// Example: Auth signup with dual writes

// 1. Write to MongoDB (existing)
await usersCollection.insertOne({ name, email, password });

// 2. Write to DynamoDB (new)
await putItem({
  PK: `USER#${userId}`,
  SK: 'PROFILE',
  EntityType: 'USER',
  Email: email,
  Name: name,
  PasswordHash: password
});

// Read from MongoDB (existing behavior)
const user = await usersCollection.findOne({ _id: userId });
```

**Benefits**:

- ✅ Zero downtime migration
- ✅ Data validation (compare MongoDB vs. DynamoDB)
- ✅ Easy rollback (just stop DynamoDB writes)

**Duration**: 1 week (write to both, read from MongoDB)

### Phase 2: Backfill Historical Data

**Strategy**: Migrate existing MongoDB data to DynamoDB.

**Migration Script** ([scripts/migrate-to-dynamodb.ts](scripts/migrate-to-dynamodb.ts)):

```typescript
import { MongoClient } from 'mongodb';
import { putItem } from '../layers/shared/dynamodb-client';

async function migrateUsers() {
  const mongoClient = new MongoClient(process.env.MONGODB_URI);
  await mongoClient.connect();

  const db = mongoClient.db('carparts');
  const users = await db.collection('users').find({}).toArray();

  console.log(`Migrating ${users.length} users...`);

  for (const user of users) {
    await putItem({
      PK: `USER#${user._id.toString()}`,
      SK: 'PROFILE',
      EntityType: 'USER',
      Email: user.email,
      Name: user.name,
      PasswordHash: user.password,
      Role: user.role,
      About: user.about || '',
      CreatedAt: user.createdAt.toISOString(),
      UpdatedAt: user.updatedAt.toISOString()
    });

    console.log(`Migrated user: ${user.email}`);
  }

  await mongoClient.close();
  console.log('✅ User migration complete');
}

async function migrateProducts() {
  // Similar implementation
}

async function migrateCategories() {
  // Similar implementation
}

// Run migrations
await migrateUsers();
await migrateProducts();
await migrateCategories();
```

**Execution**:

```bash
# Set environment variables
export MONGODB_URI="mongodb+srv://..."
export AWS_REGION="us-east-1"
export NODE_ENV="test"

# Run migration
npx tsx scripts/migrate-to-dynamodb.ts
```

**Duration**: 1 day (depends on data volume)

### Phase 3: Switch to DynamoDB Reads

**Strategy**: Read from DynamoDB, continue dual-write.

**Implementation**: Update Lambda handlers to read from DynamoDB.

```typescript
// Change: Read from DynamoDB instead of MongoDB
const user = await getItem(`USER#${userId}`, 'PROFILE');
```

**Validation**:

- Run E2E tests against DynamoDB reads
- Monitor error rates in CloudWatch
- Compare response times (DynamoDB should be faster)

**Duration**: 3 days (careful monitoring)

### Phase 4: Stop MongoDB Writes

**Strategy**: Disable MongoDB writes, use DynamoDB exclusively.

**Implementation**:

```typescript
// Remove MongoDB write code
// await usersCollection.insertOne({ ... }); ← DELETE THIS

// Keep only DynamoDB writes
await putItem({ PK, SK, ... });
```

**Validation**:

- Verify all writes go to DynamoDB
- Run full E2E test suite
- Monitor DynamoDB CloudWatch metrics

**Duration**: 2 days

### Phase 5: Decommission MongoDB

**Strategy**: Delete MongoDB cluster after 2-week validation period.

**Steps**:

1. Backup MongoDB data to S3 (safety net)
2. Pause MongoDB cluster (test environment first)
3. Monitor for 1 week (no errors)
4. Delete MongoDB cluster (prod environment)
5. Remove MongoDB dependencies from layer
6. Update Terraform to remove MongoDB module

**Cost Savings**: $57/month → $0 (immediate savings)

---

## Terraform Infrastructure

### DynamoDB Table Module

**New Module**: `deployment/modules/dynamodb/main.tf`

```hcl
resource "aws_dynamodb_table" "main" {
  name         = "${var.project_name}-data-${var.environment}"
  billing_mode = "PAY_PER_REQUEST"  # On-demand pricing

  hash_key  = "PK"
  range_key = "SK"

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  # GSI1: Email Lookup
  attribute {
    name = "Email"
    type = "S"
  }

  attribute {
    name = "EntityType"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI1-Email"
    hash_key        = "Email"
    range_key       = "EntityType"
    projection_type = "ALL"
  }

  # GSI2: Product Search
  attribute {
    name = "ProductName"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI2-ProductSearch"
    hash_key        = "EntityType"
    range_key       = "ProductName"
    projection_type = "KEYS_ONLY"
  }

  # GSI3: Category Products
  attribute {
    name = "CategoryId"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI3-CategoryProducts"
    hash_key        = "CategoryId"
    range_key       = "ProductName"
    projection_type = "ALL"
  }

  # GSI4: Order Status
  attribute {
    name = "Status"
    type = "S"
  }

  attribute {
    name = "CreatedAt"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI4-OrderStatus"
    hash_key        = "Status"
    range_key       = "CreatedAt"
    projection_type = "ALL"
  }

  # Point-in-Time Recovery
  point_in_time_recovery {
    enabled = var.enable_pitr
  }

  # Encryption at rest
  server_side_encryption {
    enabled     = true
    kms_key_arn = var.kms_key_arn
  }

  # DynamoDB Streams (for future event-driven architecture)
  stream_enabled   = var.enable_streams
  stream_view_type = "NEW_AND_OLD_IMAGES"

  # Tags
  tags = merge(
    var.tags,
    {
      Name        = "${var.project_name}-data-${var.environment}"
      ManagedBy   = "Terraform"
      BackupEnabled = "true"
    }
  )
}

# Auto-scaling (optional, for provisioned billing mode)
# Not needed for on-demand billing

# Output table name and ARN
output "table_name" {
  value = aws_dynamodb_table.main.name
}

output "table_arn" {
  value = aws_dynamodb_table.main.arn
}

output "stream_arn" {
  value = aws_dynamodb_table.main.stream_arn
}
```

### IAM Policy for Lambda Access

**Update Lambda Execution Role** ([deployment/modules/lambda/main.tf](deployment/modules/lambda/main.tf)):

```hcl
# Add DynamoDB permissions to Lambda execution role
iam_policy_statements = [
  {
    effect = "Allow"
    actions = [
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:UpdateItem",
      "dynamodb:DeleteItem",
      "dynamodb:Query",
      "dynamodb:Scan"
    ]
    resources = [
      module.dynamodb.table_arn,
      "${module.dynamodb.table_arn}/index/*"  # GSI access
    ]
  },
  {
    effect = "Allow"
    actions = [
      "kms:Decrypt",
      "kms:Encrypt",
      "kms:GenerateDataKey"
    ]
    resources = [module.security.kms_dynamodb_key_arn]
  }
]
```

### Environment Variables

**Update Lambda Environment Variables**:

```hcl
environment_variables = {
  NODE_ENV      = var.environment
  AWS_REGION    = var.aws_region
  TABLE_NAME    = module.dynamodb.table_name
  LOG_LEVEL     = var.environment == "prod" ? "info" : "debug"
}
```

---

## Testing Strategy

### Unit Tests

**Update Unit Tests** ([src/lambdas/auth/handler.test.ts](src/lambdas/auth/handler.test.ts)):

```typescript
import { mockClient } from 'aws-sdk-client-mock';
import {
  DynamoDBDocumentClient,
  QueryCommand,
  PutCommand
} from '@aws-sdk/lib-dynamodb';

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => {
  ddbMock.reset();
});

test('Signup creates new user in DynamoDB', async () => {
  // Mock GSI query (check if user exists)
  ddbMock.on(QueryCommand).resolves({ Items: [] });

  // Mock PutItem (create user)
  ddbMock.on(PutCommand).resolves({});

  const result = await handler(signupEvent);

  expect(result.statusCode).toBe(201);
  expect(ddbMock).toHaveReceivedCommandWith(QueryCommand, {
    IndexName: 'GSI1-Email',
    KeyConditionExpression: 'Email = :email'
  });
  expect(ddbMock).toHaveReceivedCommandWith(PutCommand, {
    Item: expect.objectContaining({
      EntityType: 'USER',
      Email: 'test@example.com'
    })
  });
});
```

### Integration Tests

**DynamoDB Local** for local testing:

```bash
# Install DynamoDB Local
docker run -d -p 8000:8000 amazon/dynamodb-local

# Run integration tests
AWS_ENDPOINT_URL=http://localhost:8000 npm run test:integration
```

### E2E Tests

**Existing E2E tests should work** (API contract unchanged).

**Additional DynamoDB-Specific Tests**:

```typescript
test('Query GSI1 returns user by email', async () => {
  // Create user
  await fetch(`${API_URL}/auth/signup`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test',
      email: 'test@example.com',
      password: 'Test123!'
    })
  });

  // Login (uses GSI1 lookup)
  const response = await fetch(`${API_URL}/auth/signin`, {
    method: 'POST',
    body: JSON.stringify({ email: 'test@example.com', password: 'Test123!' })
  });

  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data.data.token).toBeDefined();
});
```

---

## Rollback Plan

### Rollback Scenarios

| Scenario                          | Rollback Action                                     | Downtime  |
| --------------------------------- | --------------------------------------------------- | --------- |
| **Phase 1**: Dual-write errors    | Stop DynamoDB writes, continue MongoDB only         | None      |
| **Phase 3**: DynamoDB read errors | Revert to MongoDB reads (keep dual-write)           | None      |
| **Phase 4**: Data inconsistency   | Re-enable MongoDB writes, pause DynamoDB writes     | None      |
| **Phase 5**: Critical bug         | Restore MongoDB cluster from backup, revert Lambdas | 15-30 min |

### Rollback Procedure

**Emergency Rollback (Phase 3+)**:

```bash
# 1. Revert Lambda code to use MongoDB
git checkout main  # Last known good version
npm run build
terraform apply

# 2. Re-enable MongoDB writes
# (If already disabled, restore from backup)

# 3. Verify system health
npm run test:e2e

# 4. Monitor CloudWatch metrics for 1 hour
```

**Data Backup Strategy**:

```bash
# Before Phase 4 (stop MongoDB writes), backup MongoDB to S3
mongodump --uri="$MONGODB_URI" --out=/tmp/mongodb-backup
aws s3 cp /tmp/mongodb-backup s3://carparts-backups/mongodb-$(date +%Y%m%d)/ --recursive
```

---

## Migration Checklist

### Pre-Migration (Week 1)

- [ ] Review access patterns (confirm all use cases covered)
- [ ] Design DynamoDB schema (PK/SK/GSI strategy)
- [ ] Create DynamoDB Terraform module
- [ ] Deploy DynamoDB table to test environment
- [ ] Implement `dynamodb-client.ts` layer module
- [ ] Update build scripts to include DynamoDB client
- [ ] Write unit tests for DynamoDB client helpers
- [ ] Create data migration script

### Phase 1: Dual-Write (Week 2)

- [ ] Update Auth Lambda (dual-write to MongoDB + DynamoDB)
- [ ] Update Users Lambda (dual-write)
- [ ] Update Products Lambda (dual-write)
- [ ] Update Categories Lambda (dual-write)
- [ ] Deploy to test environment
- [ ] Run E2E tests (verify MongoDB reads still work)
- [ ] Monitor CloudWatch metrics (errors, latency)
- [ ] Verify DynamoDB data matches MongoDB data

### Phase 2: Backfill Data (Week 2)

- [ ] Run migration script for Users
- [ ] Run migration script for Products
- [ ] Run migration script for Categories
- [ ] Validate data integrity (compare counts, spot-check records)
- [ ] Backup MongoDB to S3

### Phase 3: Switch to DynamoDB Reads (Week 3)

- [ ] Update Auth Lambda (read from DynamoDB)
- [ ] Update Users Lambda (read from DynamoDB)
- [ ] Update Products Lambda (read from DynamoDB)
- [ ] Update Categories Lambda (read from DynamoDB)
- [ ] Deploy to test environment
- [ ] Run full E2E test suite
- [ ] Compare response times (before/after)
- [ ] Monitor error rates (target: < 0.1%)

### Phase 4: Stop MongoDB Writes (Week 3)

- [ ] Remove MongoDB write code from all Lambdas
- [ ] Deploy to test environment
- [ ] Run E2E tests
- [ ] Monitor for 3 days (test environment)
- [ ] Deploy to prod environment
- [ ] Monitor for 1 week (prod environment)

### Phase 5: Decommission MongoDB (Week 4)

- [ ] Backup MongoDB data to S3 (final backup)
- [ ] Pause MongoDB cluster (test environment)
- [ ] Monitor for 3 days (verify no errors)
- [ ] Delete MongoDB cluster (test environment)
- [ ] Pause MongoDB cluster (prod environment)
- [ ] Monitor for 1 week (verify no errors)
- [ ] Delete MongoDB cluster (prod environment)
- [ ] Remove MongoDB module from Terraform
- [ ] Remove MongoDB dependencies from layer
- [ ] Update documentation

### Post-Migration (Ongoing)

- [ ] Monitor DynamoDB metrics (read/write capacity, throttling)
- [ ] Optimize GSI usage (remove unused indexes)
- [ ] Implement DynamoDB Streams (event-driven architecture)
- [ ] Enable DynamoDB Global Tables (multi-region replication)
- [ ] Review costs monthly (target: < $10/month)

---

## Conclusion

This migration plan provides a **comprehensive, low-risk strategy** to transition from MongoDB Atlas to AWS DynamoDB. The phased approach ensures:

✅ **Zero downtime**: Dual-write pattern enables seamless migration
✅ **Cost savings**: 91% reduction in database costs ($57 → $5/month)
✅ **Performance improvement**: Lower latency (30ms → 10ms), no cold start overhead
✅ **AWS-native integration**: IAM auth, VPC endpoints, X-Ray tracing
✅ **Rollback safety**: Easy rollback at each phase

**Estimated Timeline**: 3-4 weeks (1 week per phase + 1 week validation)

**Next Steps**:

1. Review and approve this migration plan
2. Create GitHub issue for tracking progress
3. Start implementation with Phase 1 (dual-write pattern)

---

**Maintained by**: Kelvin Mwega (App Artery)
**Last Updated**: January 2025
**Status**: 📋 Planning Phase
**Related Documents**:

- [POC-LEARNINGS.md](POC-LEARNINGS.md) - Phase 1 learnings
- [CLAUDE.md](CLAUDE.md) - Development guide
- [NEXT-PHASE-PLAN.md](NEXT-PHASE-PLAN.md) - Complete roadmap
