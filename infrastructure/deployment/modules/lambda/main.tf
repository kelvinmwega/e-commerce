# =============================================================================
# IAM ROLE for Lambda
# =============================================================================

resource "aws_iam_role" "lambda" {
  name               = "${var.function_name}-role"
  assume_role_policy = var.assume_role_policy

  tags = merge(
    var.tags,
    {
      Name = "${var.function_name}-role"
    }
  )
}

# =============================================================================
# IAM POLICIES
# =============================================================================

resource "aws_iam_role_policy" "lambda" {
  name = "${var.function_name}-policy"
  role = aws_iam_role.lambda.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [for stmt in var.iam_policy_statements : {
      Effect   = stmt.effect
      Action   = stmt.actions
      Resource = stmt.resources
    }]
  })
}

# =============================================================================
# LAMBDA FUNCTION
# =============================================================================
# POC CONFIGURATION:
# - Memory: 128 MB minimum (AWS minimum allocation)
# - CPU: Scales proportionally with memory allocation
# - No VPC configuration (public internet access only)
# - No provisioned concurrency (cold starts acceptable for POC)
# - No DLQ (simplified error handling via CloudWatch Logs)
# - Reserved concurrency: -1 (unlimited, uses account pool)
#
# POST-POC SCALING:
# - Monitor CloudWatch metrics (memory, duration, throttles)
# - Increase memory to 256-512 MB if needed
# - Add provisioned concurrency for latency-sensitive functions
# - Consider VPC peering for enhanced MongoDB security
# =============================================================================

resource "aws_lambda_function" "this" {
  filename         = var.source_path
  function_name    = var.function_name
  role             = aws_iam_role.lambda.arn
  handler          = var.handler
  runtime          = var.runtime
  memory_size      = var.memory_size
  timeout          = var.timeout
  source_code_hash = try(filebase64sha256(var.source_path), null)

  layers = var.layers

  environment {
    variables = var.environment_variables
  }

  lifecycle {
    ignore_changes = [
      source_code_hash,
      filename
    ]
  }

  tracing_config {
    mode = var.enable_xray ? "Active" : "PassThrough"
  }

  # POC: No reserved concurrency (use account-level pool)
  reserved_concurrent_executions = -1

  tags = merge(
    var.tags,
    {
      Name = var.function_name
    }
  )

  depends_on = [
    aws_iam_role_policy.lambda,
    aws_cloudwatch_log_group.lambda
  ]
}

# =============================================================================
# CLOUDWATCH LOG GROUP
# =============================================================================

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.function_name}"
  retention_in_days = var.log_retention_days

  tags = merge(
    var.tags,
    {
      Name = "/aws/lambda/${var.function_name}"
    }
  )
}
