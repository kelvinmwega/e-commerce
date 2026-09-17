# Postman Collection for Car Parts E-Commerce API

This directory contains the Postman collection for testing the Car Parts E-Commerce serverless API.

## Prerequisites

1. [Postman](https://www.postman.com/downloads/) installed
2. Deployed Car Parts E-Commerce API (see [deployment/README.md](../../../infrastructure/deployment/README.md))

## Setup Instructions

### 1. Import the Collection

1. Open Postman
2. Click **Import** button
3. Select `Car-Parts-API.postman_collection.json`
4. Collection will appear in your Collections sidebar

### 2. Configure API Gateway URL

**⚠️ IMPORTANT**: The collection ships with a placeholder URL. You **must** update it with your own API Gateway URL.

#### Get Your API Gateway URL

After deploying the infrastructure with Terraform:

```bash
cd deployment
terraform output api_gateway_url
```

This will output something like:

```
https://abc123xyz.execute-api.us-east-1.amazonaws.com/test
```

#### Update the Collection Variable

1. In Postman, click on the **Car Parts E-Commerce API** collection
2. Go to the **Variables** tab
3. Find the `baseUrl` variable
4. Update the **CURRENT VALUE** field with your API Gateway URL
5. Click **Save**

### 3. Test the API

#### Start with Health Check

Run the **Health** → **Health Check** request first to verify connectivity:

- Should return `200 OK`
- Response includes database status

#### Authentication Flow

1. **Signup**: Create a new user account
   - The `userId` will be automatically saved
2. **Signin**: Get a JWT token
   - The `authToken` will be automatically saved for subsequent requests

#### Testing Other Endpoints

After authentication, you can test:

- **Categories**: Create, list, update, delete categories
- **Products**: Create products with images, list, update, delete
- **Users**: Get profile, update profile

All authenticated requests automatically use the saved `authToken`.

## Collection Variables

The collection uses the following variables:

| Variable     | Description              | Auto-populated?                  |
| ------------ | ------------------------ | -------------------------------- |
| `baseUrl`    | Your API Gateway URL     | ❌ Must set manually             |
| `authToken`  | JWT token from signin    | ✅ Auto-set on signin            |
| `userId`     | Current user ID          | ✅ Auto-set on signup/signin     |
| `categoryId` | Last created category ID | ✅ Auto-set on category creation |
| `productId`  | Last created product ID  | ✅ Auto-set on product creation  |

## Troubleshooting

### "Could not send request" Error

**Cause**: `baseUrl` variable not configured

**Solution**: Follow step 2 above to set your API Gateway URL

### 401 Unauthorized Errors

**Cause**: Missing or expired JWT token

**Solution**:

1. Run the **Signin** request to get a fresh token
2. Verify the `authToken` variable is populated

### 404 Not Found on All Requests

**Cause**: Incorrect API Gateway URL

**Solution**:

1. Double-check the URL from Terraform outputs
2. Ensure you're using the correct environment (test vs prod)
3. Verify the API is deployed successfully

### Connection Timeout

**Cause**: API Gateway not reachable

**Solution**:

1. Verify the infrastructure is deployed
2. Check AWS Console for API Gateway status
3. Ensure Lambda functions are running

## Environment-Specific Collections

For teams working with multiple environments:

1. Duplicate the collection
2. Rename to include environment (e.g., "Car Parts API - Test", "Car Parts API - Prod")
3. Update `baseUrl` for each environment

Alternatively, use [Postman Environments](https://learning.postman.com/docs/sending-requests/managing-environments/) to manage multiple configurations.

## Additional Resources

- [Main README](../README.md) - Project overview and setup
- [Deployment Guide](../../../infrastructure/deployment/README.md) - Infrastructure deployment instructions
- [API Architecture](../../../docs/ADR-001-SERVERLESS-INFRASTRUCTURE.md) - Architectural decisions

## Support

For issues or questions:

1. Check the [main troubleshooting guide](../README.md#troubleshooting)
2. Review CloudWatch logs for Lambda errors
3. Contact: kmwega@thrivy.co.ke
