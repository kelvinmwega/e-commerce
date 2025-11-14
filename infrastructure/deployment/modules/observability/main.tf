# CloudWatch Dashboard
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${var.project_name}-${var.environment}"

  dashboard_body = jsonencode({
    widgets = [
      {
        type   = "metric"
        width  = 12
        height = 6
        properties = {
          metrics = [
            ["AWS/ApiGateway", "Count", { stat = "Sum", label = "Total Requests" }],
            [".", "4XXError", { stat = "Sum", label = "Client Errors" }],
            [".", "5XXError", { stat = "Sum", label = "Server Errors" }]
          ]
          period = 300
          stat   = "Sum"
          region = var.aws_region
          title  = "API Gateway Metrics"
        }
      },
      {
        type   = "metric"
        width  = 12
        height = 6
        properties = {
          metrics = [
            for func in var.lambda_function_names :
            ["AWS/Lambda", "Invocations", "FunctionName", func, { stat = "Sum" }]
          ]
          period = 300
          region = var.aws_region
          title  = "Lambda Invocations"
        }
      }
    ]
  })
}

# Dead Letter Queue
resource "aws_sqs_queue" "dlq" {
  count = var.create_dlq ? 1 : 0

  name                      = "${var.project_name}-lambda-dlq-${var.environment}"
  message_retention_seconds = 1209600 # 14 days

  tags = merge(
    var.tags,
    {
      Name = "${var.project_name}-lambda-dlq-${var.environment}"
    }
  )
}

# SNS Topic for Alarms
resource "aws_sns_topic" "alarms" {
  count = var.create_alarms ? 1 : 0

  name = "${var.project_name}-alarms-${var.environment}"

  tags = merge(
    var.tags,
    {
      Name = "${var.project_name}-alarms-${var.environment}"
    }
  )
}

# Email Subscriptions
resource "aws_sns_topic_subscription" "alarm_email" {
  for_each = var.create_alarms && length(var.alarm_email_endpoints) > 0 ? toset(var.alarm_email_endpoints) : toset([])

  topic_arn = aws_sns_topic.alarms[0].arn
  protocol  = "email"
  endpoint  = each.value
}

# CloudWatch Alarms for Lambda Errors
resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  for_each = var.create_alarms ? toset(var.lambda_function_names) : toset([])

  alarm_name          = "${each.value}-errors"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = 300
  statistic           = "Sum"
  threshold           = var.error_rate_threshold
  alarm_description   = "Lambda errors for ${each.value}"

  dimensions = {
    FunctionName = each.value
  }

  alarm_actions = [aws_sns_topic.alarms[0].arn]

  tags = var.tags
}
