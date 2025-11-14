output "dashboard_name" {
  description = "CloudWatch dashboard name"
  value       = aws_cloudwatch_dashboard.main.dashboard_name
}

output "dashboard_arn" {
  description = "CloudWatch dashboard ARN"
  value       = aws_cloudwatch_dashboard.main.dashboard_arn
}

output "dlq_arn" {
  description = "Dead Letter Queue ARN"
  value       = var.create_dlq ? aws_sqs_queue.dlq[0].arn : null
}

output "dlq_url" {
  description = "Dead Letter Queue URL"
  value       = var.create_dlq ? aws_sqs_queue.dlq[0].url : null
}

output "alarm_topic_arn" {
  description = "SNS alarm topic ARN"
  value       = var.create_alarms ? aws_sns_topic.alarms[0].arn : null
}

output "log_group_names" {
  description = "CloudWatch Log Group names (placeholder)"
  value       = []
}
