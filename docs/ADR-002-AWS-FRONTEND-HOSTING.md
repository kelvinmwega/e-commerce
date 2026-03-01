# ADR-002: Migrate Frontend Hosting from Vercel to AWS

## Status

**Accepted** — 2025-11-29 | **Implementation started** — 2026-02-26

## Context

### Current State

Our Car Parts E-Commerce platform currently uses a hybrid deployment model:

- **Backend**: AWS Lambda functions deployed via Terraform (fully AWS-managed)
- **Frontend**: Next.js 15 SSR application deployed to Vercel
- **Infrastructure**: Terraform-managed AWS resources

### Problem Statement

As a learning project focused on AWS cloud expertise, the current Vercel deployment creates:

1. **Platform fragmentation**: Infrastructure split between AWS and Vercel
2. **Limited learning opportunity**: Vercel abstracts away infrastructure management
3. **Inconsistent IaC**: Frontend infrastructure not managed by Terraform
4. **Separate CI/CD pipelines**: Different deployment workflows for backend and frontend
5. **Cost opacity**: Vercel pricing model separate from AWS consolidated billing

### Decision Drivers

1. **Learning objectives**: Gain hands-on experience with AWS container services
2. **Unified infrastructure**: Single cloud provider for entire stack
3. **Infrastructure as Code**: Full Terraform management of all resources
4. **Enterprise patterns**: Learn production-grade AWS deployment patterns
5. **Cost visibility**: Consolidated AWS billing and cost management

---

## Decision

We will migrate the Next.js frontend from Vercel to **AWS ECS Fargate with CloudFront CDN**, implementing a fully serverless, scalable, and production-ready hosting architecture.

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              INTERNET                                        │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Amazon CloudFront (CDN)                              │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  • Global edge locations for low latency                             │   │
│  │  • SSL/TLS termination with ACM certificate                         │   │
│  │  • Cache behaviors for static assets (/_next/static/*)              │   │
│  │  • AWS WAF integration for security                                  │   │
│  │  • Origin failover support                                           │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
              Cache HIT                        Cache MISS
           (Static Assets)                    (SSR Requests)
                    │                               │
                    ▼                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    Application Load Balancer (ALB)                           │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  • Health checks on /api/health                                      │   │
│  │  • Target group with IP targets (awsvpc mode)                        │   │
│  │  • Routing to ECS Fargate tasks                                      │   │
│  │  • Access logging to S3                                              │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Amazon ECS Fargate                                   │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  ECS Cluster: carparts-frontend-{env}                                  │ │
│  │  ┌─────────────────────────────────────────────────────────────────┐   │ │
│  │  │  ECS Service: Next.js SSR                                       │   │ │
│  │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │   │ │
│  │  │  │  Task (AZ-a) │  │  Task (AZ-b) │  │  Task (AZ-a) │ ...        │   │ │
│  │  │  │  Next.js     │  │  Next.js     │  │  Next.js     │            │   │ │
│  │  │  │  Container   │  │  Container   │  │  Container   │            │   │ │
│  │  │  └─────────────┘  └─────────────┘  └─────────────┘              │   │ │
│  │  │  • Auto-scaling: 2-10 tasks based on CPU/memory                 │   │ │
│  │  │  • Rolling deployments with circuit breaker                     │   │ │
│  │  │  • Multi-AZ deployment for high availability                    │   │ │
│  │  └─────────────────────────────────────────────────────────────────┘   │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Supporting Services                                  │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐              │
│  │  Amazon ECR     │  │  CloudWatch     │  │  Secrets Manager│              │
│  │  Container      │  │  Logs & Metrics │  │  Environment    │              │
│  │  Registry       │  │  & Alarms       │  │  Variables      │              │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Alternatives Considered

### Option 1: AWS Amplify Hosting (Rejected)

**Pros:**

- Native Next.js SSR support
- Git-based deployments (similar to Vercel)
- Minimal configuration required
- Built-in CI/CD

**Cons:**

- Limited Terraform support
- Less learning opportunity (abstracts infrastructure)
- Less control over caching and CDN configuration
- Harder to customize for specific requirements

**Decision**: Rejected — Does not meet learning objectives

### Option 2: AWS App Runner (Rejected)

**Pros:**

- Simpler than ECS Fargate
- Automatic scaling
- Less configuration needed

**Cons:**

- Less mature than ECS
- Limited Terraform support
- Fewer customization options
- Smaller community and fewer resources

**Decision**: Rejected — Limited learning opportunity and Terraform support

### Option 3: Lambda@Edge + CloudFront (Rejected)

**Pros:**

- Truly serverless at the edge
- Pay-per-request pricing
- Global distribution

**Cons:**

- Complex to implement for full SSR
- Cold start issues
- Package size limitations (50MB)
- Difficult debugging
- OpenNext adapter required

**Decision**: Rejected — Too complex for learning project

### Option 4: ECS Fargate + CloudFront (Selected) ✅

**Pros:**

- Industry-standard container deployment
- Full control over infrastructure
- Excellent Terraform support
- Serverless (no EC2 management)
- Scales automatically
- Strong learning opportunity
- Production-grade architecture

**Cons:**

- More complex initial setup
- Container management overhead
- Higher baseline cost than Vercel free tier

**Decision**: Selected — Best balance of learning and production-readiness

---

## Detailed Implementation

### 1. Docker Configuration

Create `apps/frontend/Dockerfile`:

```dockerfile
# ============================================================================
# STAGE 1: Dependencies
# ============================================================================
FROM node:20-alpine AS deps
WORKDIR /app

# Install dependencies needed for node-gyp
RUN apk add --no-cache libc6-compat

# Copy package files
COPY package.json package-lock.json ./
COPY packages/shared-types/package.json ./packages/shared-types/

# Install dependencies
RUN npm ci --prefer-offline

# ============================================================================
# STAGE 2: Builder
# ============================================================================
FROM node:20-alpine AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/shared-types/node_modules ./packages/shared-types/node_modules

# Copy source code
COPY . .

# Build shared types
RUN npm run build -w packages/shared-types

# Set environment variables for build
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Build Next.js application with standalone output
RUN npm run build -w apps/frontend

# ============================================================================
# STAGE 3: Runner
# ============================================================================
FROM node:20-alpine AS runner
WORKDIR /app

# Set environment
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone build
COPY --from=builder /app/apps/frontend/.next/standalone ./
COPY --from=builder /app/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --from=builder /app/apps/frontend/public ./apps/frontend/public

# Set ownership
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Start the application
CMD ["node", "apps/frontend/server.js"]
```

### 2. Next.js Configuration Updates

Update `apps/frontend/next.config.ts`:

```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone', // Enable standalone output for container deployment

  // Existing configuration...
  reactStrictMode: true,

  // Image optimization for CloudFront
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.amazonaws.com'
      }
    ],
    // Use CloudFront for image optimization in production
    loader: process.env.NODE_ENV === 'production' ? 'custom' : 'default'
  },

  // Environment variables available at runtime
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL
  }
};

export default nextConfig;
```

### 3. Health Check Endpoint

Create `apps/frontend/src/app/api/health/route.ts`:

```typescript
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.NEXT_PUBLIC_VERSION || 'unknown'
  });
}
```

---

## Terraform Infrastructure

### New Modules Structure

```
infrastructure/deployment/modules/
├── ecr/                    # NEW: Container Registry
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── ecs-cluster/            # NEW: ECS Cluster
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── ecs-service/            # NEW: ECS Service + Task Definition
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── frontend-alb/           # NEW: Application Load Balancer
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── frontend-cloudfront/    # NEW: CloudFront Distribution
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
└── ... (existing modules)
```

### 3.1 ECR Module (`modules/ecr/main.tf`)

```hcl
resource "aws_ecr_repository" "frontend" {
  name                 = "${var.project_name}-frontend-${var.environment}"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "KMS"
    kms_key         = var.kms_key_arn
  }

  tags = var.tags
}

resource "aws_ecr_lifecycle_policy" "frontend" {
  repository = aws_ecr_repository.frontend.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Keep last 10 images"
        selection = {
          tagStatus     = "tagged"
          tagPrefixList = ["v"]
          countType     = "imageCountMoreThan"
          countNumber   = 10
        }
        action = {
          type = "expire"
        }
      },
      {
        rulePriority = 2
        description  = "Remove untagged images after 7 days"
        selection = {
          tagStatus   = "untagged"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = 7
        }
        action = {
          type = "expire"
        }
      }
    ]
  })
}
```

### 3.2 ECS Cluster Module (`modules/ecs-cluster/main.tf`)

```hcl
resource "aws_ecs_cluster" "frontend" {
  name = "${var.project_name}-frontend-${var.environment}"

  setting {
    name  = "containerInsights"
    value = var.enable_container_insights ? "enabled" : "disabled"
  }

  configuration {
    execute_command_configuration {
      logging = "OVERRIDE"
      log_configuration {
        cloud_watch_log_group_name = aws_cloudwatch_log_group.ecs_exec.name
      }
    }
  }

  tags = var.tags
}

resource "aws_ecs_cluster_capacity_providers" "frontend" {
  cluster_name = aws_ecs_cluster.frontend.name

  capacity_providers = ["FARGATE", "FARGATE_SPOT"]

  default_capacity_provider_strategy {
    base              = 1
    weight            = 1
    capacity_provider = "FARGATE"
  }

  default_capacity_provider_strategy {
    weight            = 1
    capacity_provider = "FARGATE_SPOT"
  }
}

resource "aws_cloudwatch_log_group" "ecs_exec" {
  name              = "/ecs/${var.project_name}-frontend-${var.environment}/exec"
  retention_in_days = var.log_retention_days

  tags = var.tags
}
```

### 3.3 ECS Service Module (`modules/ecs-service/main.tf`)

```hcl
# Task Definition
resource "aws_ecs_task_definition" "frontend" {
  family                   = "${var.project_name}-frontend-${var.environment}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.cpu
  memory                   = var.memory
  execution_role_arn       = aws_iam_role.task_execution.arn
  task_role_arn            = aws_iam_role.task.arn

  container_definitions = jsonencode([
    {
      name      = "frontend"
      image     = "${var.ecr_repository_url}:${var.image_tag}"
      essential = true

      portMappings = [
        {
          containerPort = 3000
          hostPort      = 3000
          protocol      = "tcp"
        }
      ]

      environment = [
        {
          name  = "NODE_ENV"
          value = var.environment == "prod" ? "production" : "development"
        },
        {
          name  = "NEXT_PUBLIC_API_URL"
          value = var.api_url
        },
        {
          name  = "NEXT_PUBLIC_VERSION"
          value = var.image_tag
        }
      ]

      secrets = var.secrets

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.frontend.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }

      healthCheck = {
        command     = ["CMD-SHELL", "wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1"]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 60
      }
    }
  ])

  tags = var.tags
}

# ECS Service
resource "aws_ecs_service" "frontend" {
  name                               = "${var.project_name}-frontend-${var.environment}"
  cluster                            = var.ecs_cluster_id
  task_definition                    = aws_ecs_task_definition.frontend.arn
  desired_count                      = var.desired_count
  launch_type                        = "FARGATE"
  platform_version                   = "LATEST"
  health_check_grace_period_seconds  = 60
  enable_execute_command             = var.enable_ecs_exec

  deployment_configuration {
    deployment_maximum_percent         = 200
    deployment_minimum_healthy_percent = 100
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = var.target_group_arn
    container_name   = "frontend"
    container_port   = 3000
  }

  lifecycle {
    ignore_changes = [desired_count]
  }

  tags = var.tags
}

# Auto Scaling
resource "aws_appautoscaling_target" "frontend" {
  max_capacity       = var.max_capacity
  min_capacity       = var.min_capacity
  resource_id        = "service/${var.ecs_cluster_name}/${aws_ecs_service.frontend.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "frontend_cpu" {
  name               = "${var.project_name}-frontend-cpu-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.frontend.resource_id
  scalable_dimension = aws_appautoscaling_target.frontend.scalable_dimension
  service_namespace  = aws_appautoscaling_target.frontend.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}

resource "aws_appautoscaling_policy" "frontend_memory" {
  name               = "${var.project_name}-frontend-memory-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.frontend.resource_id
  scalable_dimension = aws_appautoscaling_target.frontend.scalable_dimension
  service_namespace  = aws_appautoscaling_target.frontend.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageMemoryUtilization"
    }
    target_value       = 80.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}

# CloudWatch Log Group
resource "aws_cloudwatch_log_group" "frontend" {
  name              = "/ecs/${var.project_name}-frontend-${var.environment}"
  retention_in_days = var.log_retention_days

  tags = var.tags
}
```

### 3.4 Application Load Balancer Module (`modules/frontend-alb/main.tf`)

```hcl
resource "aws_lb" "frontend" {
  name               = "${var.project_name}-frontend-${var.environment}"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = var.public_subnet_ids

  enable_deletion_protection = var.environment == "prod"

  access_logs {
    bucket  = var.access_logs_bucket
    prefix  = "frontend-alb"
    enabled = true
  }

  tags = var.tags
}

resource "aws_lb_target_group" "frontend" {
  name        = "${var.project_name}-frontend-${var.environment}"
  port        = 3000
  protocol    = "HTTP"
  vpc_id      = var.vpc_id
  target_type = "ip"

  health_check {
    enabled             = true
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
    path                = "/api/health"
    matcher             = "200"
  }

  deregistration_delay = 30

  tags = var.tags
}

resource "aws_lb_listener" "frontend_https" {
  load_balancer_arn = aws_lb.frontend.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.acm_certificate_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend.arn
  }
}

resource "aws_lb_listener" "frontend_http" {
  load_balancer_arn = aws_lb.frontend.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "redirect"
    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

# Security Group
resource "aws_security_group" "alb" {
  name        = "${var.project_name}-frontend-alb-${var.environment}"
  description = "Security group for frontend ALB"
  vpc_id      = var.vpc_id

  ingress {
    description = "HTTPS from CloudFront"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    prefix_list_ids = [data.aws_ec2_managed_prefix_list.cloudfront.id]
  }

  ingress {
    description = "HTTP from CloudFront"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    prefix_list_ids = [data.aws_ec2_managed_prefix_list.cloudfront.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = var.tags
}

data "aws_ec2_managed_prefix_list" "cloudfront" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}
```

### 3.5 CloudFront Distribution Module (`modules/frontend-cloudfront/main.tf`)

```hcl
resource "aws_cloudfront_distribution" "frontend" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "${var.project_name} Frontend - ${var.environment}"
  default_root_object = ""
  price_class         = var.price_class
  aliases             = var.domain_aliases

  # ALB Origin for SSR
  origin {
    domain_name = var.alb_dns_name
    origin_id   = "alb-frontend"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }

    custom_header {
      name  = "X-Custom-Header"
      value = var.origin_custom_header_value
    }
  }

  # Default cache behavior (SSR pages - no caching or minimal caching)
  default_cache_behavior {
    allowed_methods  = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods   = ["GET", "HEAD", "OPTIONS"]
    target_origin_id = "alb-frontend"

    # Use managed cache policy for dynamic content
    cache_policy_id          = data.aws_cloudfront_cache_policy.caching_disabled.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer.id

    viewer_protocol_policy = "redirect-to-https"
    compress               = true

    # Function associations for security headers
    function_association {
      event_type   = "viewer-response"
      function_arn = aws_cloudfront_function.security_headers.arn
    }
  }

  # Cache behavior for static assets (/_next/static/*)
  ordered_cache_behavior {
    path_pattern     = "/_next/static/*"
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD", "OPTIONS"]
    target_origin_id = "alb-frontend"

    # Long-lived cache for immutable assets
    cache_policy_id = data.aws_cloudfront_cache_policy.caching_optimized.id

    viewer_protocol_policy = "redirect-to-https"
    compress               = true
  }

  # Cache behavior for public assets
  ordered_cache_behavior {
    path_pattern     = "/images/*"
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD", "OPTIONS"]
    target_origin_id = "alb-frontend"

    cache_policy_id = data.aws_cloudfront_cache_policy.caching_optimized.id

    viewer_protocol_policy = "redirect-to-https"
    compress               = true
  }

  # Cache behavior for favicon and other root assets
  ordered_cache_behavior {
    path_pattern     = "/*.ico"
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "alb-frontend"

    cache_policy_id = data.aws_cloudfront_cache_policy.caching_optimized.id

    viewer_protocol_policy = "redirect-to-https"
    compress               = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = var.acm_certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  # WAF Integration
  web_acl_id = var.waf_web_acl_arn

  tags = var.tags
}

# Managed Cache Policies
data "aws_cloudfront_cache_policy" "caching_disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_origin_request_policy" "all_viewer" {
  name = "Managed-AllViewer"
}

# CloudFront Function for Security Headers
resource "aws_cloudfront_function" "security_headers" {
  name    = "${var.project_name}-security-headers-${var.environment}"
  runtime = "cloudfront-js-2.0"
  comment = "Add security headers to responses"
  publish = true
  code    = <<-EOF
    function handler(event) {
      var response = event.response;
      var headers = response.headers;

      headers['strict-transport-security'] = { value: 'max-age=31536000; includeSubDomains' };
      headers['x-content-type-options'] = { value: 'nosniff' };
      headers['x-frame-options'] = { value: 'DENY' };
      headers['x-xss-protection'] = { value: '1; mode=block' };
      headers['referrer-policy'] = { value: 'strict-origin-when-cross-origin' };

      return response;
    }
  EOF
}
```

---

## CI/CD Pipeline Updates

### GitHub Actions Workflow Changes

Update `.github/workflows/ci-and-deploy.yml`:

```yaml
# Add new job for frontend Docker build and deploy
deploy-frontend:
  name: Deploy Frontend to AWS
  runs-on: ubuntu-latest
  needs: [test-frontend]
  if: github.ref == 'refs/heads/main' || github.ref == 'refs/heads/develop'

  environment:
    name: ${{ github.ref == 'refs/heads/main' && 'production' || 'test' }}
    url: ${{ steps.deploy.outputs.frontend_url }}

  steps:
    - name: Checkout code
      uses: actions/checkout@v4

    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v4
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: ${{ env.AWS_REGION }}

    - name: Login to Amazon ECR
      id: login-ecr
      uses: aws-actions/amazon-ecr-login@v2

    - name: Download shared types
      uses: actions/download-artifact@v4
      with:
        name: shared-types-${{ github.sha }}
        path: packages/shared-types/dist/

    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v3

    - name: Build and push Docker image
      uses: docker/build-push-action@v5
      with:
        context: .
        file: ./apps/frontend/Dockerfile
        push: true
        tags: |
          ${{ steps.login-ecr.outputs.registry }}/carparts-frontend-${{ github.ref == 'refs/heads/main' && 'prod' || 'test' }}:${{ github.sha }}
          ${{ steps.login-ecr.outputs.registry }}/carparts-frontend-${{ github.ref == 'refs/heads/main' && 'prod' || 'test' }}:latest
        cache-from: type=gha
        cache-to: type=gha,mode=max
        build-args: |
          NEXT_PUBLIC_API_URL=${{ secrets.NEXT_PUBLIC_API_URL }}

    - name: Deploy to ECS
      id: deploy
      run: |
        ENVIRONMENT=${{ github.ref == 'refs/heads/main' && 'prod' || 'test' }}
        CLUSTER_NAME="carparts-frontend-${ENVIRONMENT}"
        SERVICE_NAME="carparts-frontend-${ENVIRONMENT}"

        # Update ECS service to force new deployment
        aws ecs update-service \
          --cluster ${CLUSTER_NAME} \
          --service ${SERVICE_NAME} \
          --force-new-deployment

        # Wait for service to stabilize
        aws ecs wait services-stable \
          --cluster ${CLUSTER_NAME} \
          --services ${SERVICE_NAME}

        echo "frontend_url=https://app.carparts.example.com" >> $GITHUB_OUTPUT

    - name: Invalidate CloudFront Cache
      run: |
        ENVIRONMENT=${{ github.ref == 'refs/heads/main' && 'prod' || 'test' }}
        DISTRIBUTION_ID=${{ secrets[format('CLOUDFRONT_DISTRIBUTION_ID_{0}', github.ref == 'refs/heads/main' && 'PROD' || 'TEST')] }}

        aws cloudfront create-invalidation \
          --distribution-id ${DISTRIBUTION_ID} \
          --paths "/*"
```

### Remove Vercel Deployment

Remove the following from CI/CD:

- Vercel deployment steps
- Vercel environment variables
- Vercel project configuration (`vercel.json`)

---

## Cost Considerations

### Estimated Monthly Costs (Test Environment)

| Service                   | Configuration            | Estimated Cost |
| ------------------------- | ------------------------ | -------------- |
| ECS Fargate               | 2 tasks × 0.5 vCPU × 1GB | ~$30/month     |
| Application Load Balancer | 1 ALB + LCUs             | ~$20/month     |
| CloudFront                | 100GB transfer           | ~$10/month     |
| ECR                       | 10GB storage             | ~$1/month      |
| CloudWatch Logs           | 5GB ingestion            | ~$3/month      |
| **Total**                 |                          | **~$64/month** |

### Estimated Monthly Costs (Production Environment)

| Service                   | Configuration          | Estimated Cost  |
| ------------------------- | ---------------------- | --------------- |
| ECS Fargate               | 4 tasks × 1 vCPU × 2GB | ~$120/month     |
| Application Load Balancer | 1 ALB + LCUs           | ~$30/month      |
| CloudFront                | 500GB transfer         | ~$50/month      |
| ECR                       | 20GB storage           | ~$2/month       |
| CloudWatch Logs           | 20GB ingestion         | ~$10/month      |
| **Total**                 |                        | **~$212/month** |

### Cost Optimization Strategies

1. **Fargate Spot**: Use 50% Spot capacity for non-production
2. **Reserved pricing**: Consider Savings Plans for production
3. **CloudFront caching**: Maximize cache hit ratio to reduce origin requests
4. **Right-sizing**: Start small and scale based on actual usage
5. **Log retention**: Set appropriate retention periods

---

## Implementation Phases

### Phase 1: Infrastructure Foundation (Week 1)

- [ ] Create ECR repository module
- [ ] Create ECS cluster module
- [ ] Test infrastructure with placeholder container

### Phase 2: Application Containerization (Week 2)

- [ ] Create Dockerfile for Next.js
- [ ] Configure standalone output
- [ ] Add health check endpoint
- [ ] Local Docker testing

### Phase 3: Load Balancer Setup (Week 3)

- [ ] Create ALB module
- [ ] Configure target groups
- [ ] Set up security groups
- [ ] Test ALB → ECS connectivity

### Phase 4: CloudFront Integration (Week 4)

- [ ] Create CloudFront distribution
- [ ] Configure cache behaviors
- [ ] Set up WAF integration
- [ ] Configure custom domain (optional)

### Phase 5: CI/CD Pipeline (Week 5)

- [ ] Add Docker build steps
- [ ] Configure ECR push
- [ ] Add ECS deployment steps
- [ ] Test end-to-end pipeline

### Phase 6: Migration & Cutover (Week 6)

- [ ] DNS cutover planning
- [ ] Blue-green deployment testing
- [ ] Production deployment
- [ ] Vercel decommissioning

---

## Consequences

### Positive

1. **Unified platform**: All infrastructure on AWS
2. **Full IaC**: Complete Terraform management
3. **Learning opportunity**: Hands-on with ECS, CloudFront, ALB
4. **Production patterns**: Enterprise-grade architecture
5. **Visibility**: CloudWatch metrics and logs
6. **Scalability**: Auto-scaling based on demand
7. **Security**: WAF, security groups, private subnets

### Negative

1. **Increased complexity**: More components to manage
2. **Higher baseline cost**: ~$64/month vs. Vercel free tier
3. **Container overhead**: Docker build/push in CI/CD
4. **Longer deployments**: Container build + ECS rolling update

### Risks & Mitigations

| Risk                     | Mitigation                                      |
| ------------------------ | ----------------------------------------------- |
| Container build failures | Multi-stage builds, layer caching               |
| ECS deployment issues    | Circuit breaker, rollback support               |
| CloudFront cache issues  | Invalidation automation, versioned assets       |
| Cost overruns            | CloudWatch billing alarms, cost allocation tags |

---

## Decision Record

| Aspect                 | Decision                                |
| ---------------------- | --------------------------------------- |
| **Compute**            | ECS Fargate (serverless containers)     |
| **CDN**                | CloudFront with cache behaviors         |
| **Load Balancer**      | Application Load Balancer               |
| **Container Registry** | Amazon ECR                              |
| **Logging**            | CloudWatch Logs                         |
| **Scaling**            | ECS Service Auto Scaling                |
| **Security**           | WAF, Security Groups, private subnets   |
| **CI/CD**              | GitHub Actions with ECR/ECS integration |
| **IaC**                | Terraform modules                       |

---

## References

- [AWS ECS Best Practices Guide](https://docs.aws.amazon.com/AmazonECS/latest/bestpracticesguide/)
- [Next.js Standalone Output](https://nextjs.org/docs/pages/api-reference/config/next-config-js/output)
- [CloudFront with ALB Origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistS3AndCustomOrigins.html)
- [ECS Fargate Pricing](https://aws.amazon.com/fargate/pricing/)
- [Terraform AWS Provider - ECS](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/ecs_service)

---

## Appendix: Environment Variables

### Build-time Variables

```env
NEXT_PUBLIC_API_URL=https://api.carparts.example.com
```

### Runtime Variables (ECS Task Definition)

```env
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://api.carparts.example.com
NEXT_PUBLIC_VERSION=<git-sha>
```

### GitHub Secrets Required

```
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
NEXT_PUBLIC_API_URL
CLOUDFRONT_DISTRIBUTION_ID_TEST
CLOUDFRONT_DISTRIBUTION_ID_PROD
```
