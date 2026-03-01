variable "api_name" {
  description = "API Gateway name"
  type        = string
}

variable "environment" {
  description = "Environment"
  type        = string
}

variable "authorizer_lambda_arn" {
  description = "Lambda authorizer ARN (optional)"
  type        = string
  default     = null
}

variable "authorizer_lambda_invoke_arn" {
  description = "Lambda authorizer invoke ARN (optional)"
  type        = string
  default     = null
}

variable "authorizer_ttl" {
  description = "Authorizer cache TTL in seconds"
  type        = number
  default     = 300
}

variable "routes" {
  description = "List of API routes"
  type = list(object({
    path              = string
    lambda_name       = string
    lambda_arn        = string
    lambda_invoke_arn = string
    authorization     = string
  }))
}

variable "log_retention_days" {
  description = "Log retention in days"
  type        = number
  default     = 7
}

variable "cors_allow_origins" {
  description = "CORS allowed origins"
  type        = string
  default     = "'*'"
}

variable "tags" {
  description = "Additional tags"
  type        = map(string)
  default     = {}
}
