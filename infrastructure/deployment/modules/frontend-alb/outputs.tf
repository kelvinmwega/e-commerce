output "alb_arn" {
  description = "ALB ARN"
  value       = aws_lb.frontend.arn
}

output "alb_dns_name" {
  description = "ALB DNS name for CloudFront origin"
  value       = aws_lb.frontend.dns_name
}

output "alb_zone_id" {
  description = "ALB hosted zone ID for Route53 alias records"
  value       = aws_lb.frontend.zone_id
}

output "target_group_arn" {
  description = "Target group ARN for ECS service registration"
  value       = aws_lb_target_group.frontend.arn
}

output "security_group_id" {
  description = "ALB security group ID (ECS tasks allow ingress from this)"
  value       = aws_security_group.alb.id
}
