# Infrastructure CLAUDE.md — Terraform AWS

> IaC for Car Parts E-Commerce serverless infrastructure

## Stack

- **IaC**: Terraform 1.6+
- **Provider**: AWS (us-east-1)
- **State**: S3 + DynamoDB locking
- **Modules**: Custom reusable modules

## Structure

```
infrastructure/deployment/
├── main.tf              # Module orchestration
├── variables.tf         # Input variables
├── outputs.tf           # Stack outputs
├── backend.tf           # Remote state config
├── versions.tf          # Provider constraints
├── modules/
│   ├── networking/      # VPC, subnets, NAT, peering
│   ├── security/        # IAM, Secrets Manager, KMS, WAF
│   ├── lambda/          # Lambda function module
│   ├── api-gateway/     # API Gateway + authorizer
│   ├── storage/         # S3 + CloudFront
│   ├── mongodb-atlas/   # MongoDB cluster config
│   └── observability/   # CloudWatch, X-Ray, alarms
├── environments/
│   ├── test.tfvars      # Test environment
│   └── prod.tfvars      # Production environment
└── scripts/
    ├── init.sh          # Initialize backend
    ├── apply.sh         # Deploy infrastructure
    └── destroy.sh       # Teardown
```

## Commands

```bash
cd infrastructure/deployment

# Initialize
terraform init

# Plan changes
terraform plan -var-file=environments/test.tfvars

# Apply
terraform apply -var-file=environments/test.tfvars

# Destroy
terraform destroy -var-file=environments/test.tfvars

# Or use scripts
./scripts/init.sh test
./scripts/apply.sh test
./scripts/destroy.sh test
```

## Module Reference

### Networking

```hcl
module "networking" {
  source = "./modules/networking"

  project_name       = "carparts"
  environment        = "prod"
  vpc_cidr           = "10.0.0.0/16"
  availability_zones = ["us-east-1a", "us-east-1b"]
  enable_nat_gateway = true
  enable_vpc_peering = true
  mongodb_atlas_vpc_cidr = "192.168.0.0/21"
}
```

### Security

```hcl
module "security" {
  source = "./modules/security"

  project_name = "carparts"
  environment  = "prod"

  secrets = {
    jwt_secret = {
      description = "JWT signing secret"
      value       = var.jwt_secret
    }
    mongodb_uri = {
      description = "MongoDB connection string"
      value       = var.mongodb_uri
    }
  }
}
```

### Lambda

```hcl
module "lambda" {
  source = "./modules/lambda"

  function_name = "carparts-auth-prod"
  handler       = "index.handler"
  runtime       = "nodejs20.x"
  memory_size   = 128
  timeout       = 10

  source_path   = "../../apps/backend/dist/lambdas/auth.zip"
  layer_arns    = [module.shared_layer.arn]

  environment_variables = {
    MONGODB_URI_SECRET = module.security.mongodb_secret_arn
    JWT_SECRET_ARN     = module.security.jwt_secret_arn
  }

  vpc_config = {
    subnet_ids         = module.networking.private_subnet_ids
    security_group_ids = [module.networking.lambda_sg_id]
  }
}
```

### API Gateway

```hcl
module "api_gateway" {
  source = "./modules/api-gateway"

  api_name    = "carparts-api-prod"
  stage_name  = "v1"

  lambda_integrations = {
    "POST /auth/signup"  = module.auth_lambda.invoke_arn
    "POST /auth/signin"  = module.auth_lambda.invoke_arn
    "GET /products"      = module.products_lambda.invoke_arn
    "GET /health"        = module.health_lambda.invoke_arn
  }

  authorizer_lambda_arn = module.authorizer_lambda.invoke_arn
}
```

### Storage

```hcl
module "storage" {
  source = "./modules/storage"

  bucket_name = "carparts-products-prod"
  enable_cdn  = true

  cors_rules = [{
    allowed_origins = ["https://carparts.com"]
    allowed_methods = ["GET", "PUT"]
  }]
}
```

## Lambda Configuration

```hcl
locals {
  lambda_functions = {
    auth = {
      name        = "auth"
      memory_size = 128
      timeout     = 10
      handler     = "index.handler"
    }
    users = {
      name        = "users"
      memory_size = 128
      timeout     = 10
      handler     = "index.handler"
    }
    products = {
      name        = "products"
      memory_size = 128
      timeout     = 30
      handler     = "index.handler"
    }
    categories = {
      name        = "categories"
      memory_size = 128
      timeout     = 10
      handler     = "index.handler"
    }
    health = {
      name        = "health"
      memory_size = 128
      timeout     = 5
      handler     = "index.handler"
    }
  }
}
```

## Environment Variables

| Variable                | Description                  |
| ----------------------- | ---------------------------- |
| `TF_VAR_jwt_secret`     | JWT signing secret           |
| `TF_VAR_mongodb_uri`    | MongoDB connection string    |
| `TF_VAR_environment`    | Environment name (test/prod) |
| `AWS_ACCESS_KEY_ID`     | AWS credentials              |
| `AWS_SECRET_ACCESS_KEY` | AWS credentials              |

## Naming Convention

```hcl
# Resources: {project}-{resource}-{environment}
carparts-auth-lambda-prod
carparts-api-gateway-prod
carparts-products-bucket-prod

# Terraform resources: snake_case
resource "aws_lambda_function" "auth_handler" {}
```

## State Management

```hcl
# backend.tf
terraform {
  backend "s3" {
    bucket         = "carparts-terraform-state"
    key            = "infrastructure/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "carparts-terraform-locks"
    encrypt        = true
  }
}
```

## Security Principles

- IAM least privilege per Lambda
- Secrets in AWS Secrets Manager
- VPC isolation for database access
- WAF on API Gateway
- Encryption at rest (S3, Secrets, DynamoDB)
- CloudWatch logging with retention

---

See `environments/*.tfvars` for environment-specific configurations.
