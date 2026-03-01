# REST API
resource "aws_api_gateway_rest_api" "main" {
  name        = var.api_name
  description = "Car Parts E-Commerce API"

  endpoint_configuration {
    types = ["REGIONAL"]
  }

  binary_media_types = ["multipart/form-data", "image/jpeg", "image/png"]
}

# Lambda Authorizer (conditional)
resource "aws_api_gateway_authorizer" "lambda" {
  count = var.authorizer_lambda_invoke_arn != null ? 1 : 0

  name                             = "${var.api_name}-authorizer"
  rest_api_id                      = aws_api_gateway_rest_api.main.id
  authorizer_uri                   = var.authorizer_lambda_invoke_arn
  authorizer_credentials           = aws_iam_role.authorizer[0].arn
  authorizer_result_ttl_in_seconds = var.authorizer_ttl
  type                             = "TOKEN"
  identity_source                  = "method.request.header.Authorization"
}

# Authorizer IAM Role (conditional)
resource "aws_iam_role" "authorizer" {
  count = var.authorizer_lambda_arn != null ? 1 : 0

  name = "${var.api_name}-authorizer-invocation-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "apigateway.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy" "authorizer" {
  count = var.authorizer_lambda_arn != null ? 1 : 0

  name = "${var.api_name}-authorizer-invocation-policy"
  role = aws_iam_role.authorizer[0].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "lambda:InvokeFunction"
      Resource = var.authorizer_lambda_arn
    }]
  })
}

# API Resources and Methods (path-based proxy pattern)
# Step 1: Create base path resources (e.g., /auth, /users, /products)
resource "aws_api_gateway_resource" "base_path" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id = aws_api_gateway_rest_api.main.id
  parent_id   = aws_api_gateway_rest_api.main.root_resource_id
  path_part   = each.value.path
}

# Step 2: Create ANY method on the base path (e.g., /health)
resource "aws_api_gateway_method" "base_path" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id   = aws_api_gateway_rest_api.main.id
  resource_id   = aws_api_gateway_resource.base_path[each.key].id
  http_method   = "ANY"
  authorization = each.value.authorization == "CUSTOM" ? "CUSTOM" : "NONE"
  authorizer_id = each.value.authorization == "CUSTOM" && length(aws_api_gateway_authorizer.lambda) > 0 ? aws_api_gateway_authorizer.lambda[0].id : null
}

# Step 3: Integrate base path with Lambda function
resource "aws_api_gateway_integration" "base_path" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id             = aws_api_gateway_rest_api.main.id
  resource_id             = aws_api_gateway_resource.base_path[each.key].id
  http_method             = aws_api_gateway_method.base_path[each.key].http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = each.value.lambda_invoke_arn
}

# Step 4: Create {proxy+} sub-resources under each base path (e.g., /auth/{proxy+})
resource "aws_api_gateway_resource" "proxy" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id = aws_api_gateway_rest_api.main.id
  parent_id   = aws_api_gateway_resource.base_path[each.key].id
  path_part   = "{proxy+}"
}

# Step 5: Create ANY method on the {proxy+} resource
resource "aws_api_gateway_method" "proxy" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id   = aws_api_gateway_rest_api.main.id
  resource_id   = aws_api_gateway_resource.proxy[each.key].id
  http_method   = "ANY"
  authorization = each.value.authorization == "CUSTOM" ? "CUSTOM" : "NONE"
  authorizer_id = each.value.authorization == "CUSTOM" && length(aws_api_gateway_authorizer.lambda) > 0 ? aws_api_gateway_authorizer.lambda[0].id : null
}

# Step 6: Integrate proxy with Lambda function
resource "aws_api_gateway_integration" "proxy" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id             = aws_api_gateway_rest_api.main.id
  resource_id             = aws_api_gateway_resource.proxy[each.key].id
  http_method             = aws_api_gateway_method.proxy[each.key].http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = each.value.lambda_invoke_arn
}

# ─── CORS: OPTIONS method on base path (e.g., /categories) ───
resource "aws_api_gateway_method" "base_path_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id   = aws_api_gateway_rest_api.main.id
  resource_id   = aws_api_gateway_resource.base_path[each.key].id
  http_method   = "OPTIONS"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "base_path_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id          = aws_api_gateway_rest_api.main.id
  resource_id          = aws_api_gateway_resource.base_path[each.key].id
  http_method          = aws_api_gateway_method.base_path_options[each.key].http_method
  type                 = "MOCK"
  passthrough_behavior = "WHEN_NO_MATCH"

  request_templates = {
    "application/json"                  = "{\"statusCode\": 200}"
    "application/x-www-form-urlencoded" = "{\"statusCode\": 200}"
    "text/plain"                        = "{\"statusCode\": 200}"
  }
}

resource "aws_api_gateway_method_response" "base_path_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id = aws_api_gateway_rest_api.main.id
  resource_id = aws_api_gateway_resource.base_path[each.key].id
  http_method = aws_api_gateway_method.base_path_options[each.key].http_method
  status_code = "200"

  response_parameters = {
    "method.response.header.Access-Control-Allow-Headers" = true
    "method.response.header.Access-Control-Allow-Methods" = true
    "method.response.header.Access-Control-Allow-Origin"  = true
  }

  response_models = {
    "application/json" = "Empty"
  }
}

resource "aws_api_gateway_integration_response" "base_path_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id = aws_api_gateway_rest_api.main.id
  resource_id = aws_api_gateway_resource.base_path[each.key].id
  http_method = aws_api_gateway_method.base_path_options[each.key].http_method
  status_code = aws_api_gateway_method_response.base_path_options[each.key].status_code

  response_parameters = {
    "method.response.header.Access-Control-Allow-Headers" = "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
    "method.response.header.Access-Control-Allow-Methods" = "'GET,POST,PUT,DELETE,OPTIONS'"
    "method.response.header.Access-Control-Allow-Origin"  = var.cors_allow_origins
  }
}

# ─── CORS: OPTIONS method on proxy path (e.g., /categories/{proxy+}) ───
resource "aws_api_gateway_method" "proxy_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id   = aws_api_gateway_rest_api.main.id
  resource_id   = aws_api_gateway_resource.proxy[each.key].id
  http_method   = "OPTIONS"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "proxy_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id          = aws_api_gateway_rest_api.main.id
  resource_id          = aws_api_gateway_resource.proxy[each.key].id
  http_method          = aws_api_gateway_method.proxy_options[each.key].http_method
  type                 = "MOCK"
  passthrough_behavior = "WHEN_NO_MATCH"

  request_templates = {
    "application/json"                  = "{\"statusCode\": 200}"
    "application/x-www-form-urlencoded" = "{\"statusCode\": 200}"
    "text/plain"                        = "{\"statusCode\": 200}"
  }
}

resource "aws_api_gateway_method_response" "proxy_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id = aws_api_gateway_rest_api.main.id
  resource_id = aws_api_gateway_resource.proxy[each.key].id
  http_method = aws_api_gateway_method.proxy_options[each.key].http_method
  status_code = "200"

  response_parameters = {
    "method.response.header.Access-Control-Allow-Headers" = true
    "method.response.header.Access-Control-Allow-Methods" = true
    "method.response.header.Access-Control-Allow-Origin"  = true
  }

  response_models = {
    "application/json" = "Empty"
  }
}

resource "aws_api_gateway_integration_response" "proxy_options" {
  for_each = { for route in var.routes : route.path => route }

  rest_api_id = aws_api_gateway_rest_api.main.id
  resource_id = aws_api_gateway_resource.proxy[each.key].id
  http_method = aws_api_gateway_method.proxy_options[each.key].http_method
  status_code = aws_api_gateway_method_response.proxy_options[each.key].status_code

  response_parameters = {
    "method.response.header.Access-Control-Allow-Headers" = "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
    "method.response.header.Access-Control-Allow-Methods" = "'GET,POST,PUT,DELETE,OPTIONS'"
    "method.response.header.Access-Control-Allow-Origin"  = var.cors_allow_origins
  }
}

# ─── CORS: Gateway Responses (for API Gateway-generated errors) ───
resource "aws_api_gateway_gateway_response" "default_4xx" {
  rest_api_id   = aws_api_gateway_rest_api.main.id
  response_type = "DEFAULT_4XX"

  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"  = var.cors_allow_origins
    "gatewayresponse.header.Access-Control-Allow-Headers" = "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
    "gatewayresponse.header.Access-Control-Allow-Methods" = "'GET,POST,PUT,DELETE,OPTIONS'"
  }
}

resource "aws_api_gateway_gateway_response" "default_5xx" {
  rest_api_id   = aws_api_gateway_rest_api.main.id
  response_type = "DEFAULT_5XX"

  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"  = var.cors_allow_origins
    "gatewayresponse.header.Access-Control-Allow-Headers" = "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
    "gatewayresponse.header.Access-Control-Allow-Methods" = "'GET,POST,PUT,DELETE,OPTIONS'"
  }
}

# CORS headers on 413 when request body exceeds Lambda's 6 MB sync payload limit
resource "aws_api_gateway_gateway_response" "request_too_large" {
  rest_api_id   = aws_api_gateway_rest_api.main.id
  response_type = "REQUEST_TOO_LARGE"

  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"  = var.cors_allow_origins
    "gatewayresponse.header.Access-Control-Allow-Headers" = "'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token'"
    "gatewayresponse.header.Access-Control-Allow-Methods" = "'GET,POST,PUT,DELETE,OPTIONS'"
  }
}

# Lambda Permissions
resource "aws_lambda_permission" "api_gateway" {
  for_each = { for route in var.routes : route.path => route }

  statement_id  = "AllowAPIGatewayInvoke-${each.key}"
  action        = "lambda:InvokeFunction"
  function_name = each.value.lambda_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.main.execution_arn}/*/*"
}

# Deployment
resource "aws_api_gateway_deployment" "main" {
  depends_on = [
    aws_api_gateway_integration.base_path,
    aws_api_gateway_integration.proxy,
    aws_api_gateway_integration.base_path_options,
    aws_api_gateway_integration.proxy_options,
    aws_api_gateway_gateway_response.default_4xx,
    aws_api_gateway_gateway_response.default_5xx,
    aws_api_gateway_gateway_response.request_too_large
  ]

  rest_api_id = aws_api_gateway_rest_api.main.id

  lifecycle {
    create_before_destroy = true
  }

  triggers = {
    # Hash route keys, variable inputs, and gateway response config so any
    # change to CORS origins or gateway responses forces a redeploy of the stage.
    redeployment = sha1(jsonencode([
      var.routes[*].path,
      var.routes[*].lambda_invoke_arn,
      var.routes[*].authorization,
      var.cors_allow_origins,
      # Include gateway response types so changes to them trigger redeployment
      "DEFAULT_4XX", "DEFAULT_5XX", "REQUEST_TOO_LARGE",
    ]))
  }
}

# Stage
resource "aws_api_gateway_stage" "main" {
  depends_on = [
    aws_api_gateway_account.main
  ]

  deployment_id = aws_api_gateway_deployment.main.id
  rest_api_id   = aws_api_gateway_rest_api.main.id
  stage_name    = var.environment

  xray_tracing_enabled = true

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.api.arn
    format = jsonencode({
      requestId      = "$context.requestId"
      ip             = "$context.identity.sourceIp"
      requestTime    = "$context.requestTime"
      httpMethod     = "$context.httpMethod"
      resourcePath   = "$context.resourcePath"
      status         = "$context.status"
      protocol       = "$context.protocol"
      responseLength = "$context.responseLength"
    })
  }
}

# CloudWatch Log Group
resource "aws_cloudwatch_log_group" "api" {
  name              = "/aws/apigateway/${var.api_name}"
  retention_in_days = var.log_retention_days
}

# IAM Role for API Gateway CloudWatch Logging
data "aws_iam_policy_document" "cloudwatch_assume_role" {
  statement {
    effect = "Allow"

    principals {
      type        = "Service"
      identifiers = ["apigateway.amazonaws.com"]
    }

    actions = ["sts:AssumeRole"]
  }
}

resource "aws_iam_role" "cloudwatch" {
  name               = "${var.api_name}-cloudwatch-global"
  assume_role_policy = data.aws_iam_policy_document.cloudwatch_assume_role.json
}

data "aws_iam_policy_document" "cloudwatch" {
  statement {
    effect = "Allow"

    actions = [
      "logs:CreateLogGroup",
      "logs:CreateLogStream",
      "logs:DescribeLogGroups",
      "logs:DescribeLogStreams",
      "logs:PutLogEvents",
      "logs:GetLogEvents",
      "logs:FilterLogEvents",
    ]

    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "cloudwatch" {
  name   = "default"
  role   = aws_iam_role.cloudwatch.id
  policy = data.aws_iam_policy_document.cloudwatch.json
}

# API Gateway Account (required for CloudWatch logging)
resource "aws_api_gateway_account" "main" {
  cloudwatch_role_arn = aws_iam_role.cloudwatch.arn
}
