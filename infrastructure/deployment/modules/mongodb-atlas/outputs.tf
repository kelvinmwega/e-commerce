output "cluster_name" {
  description = "MongoDB cluster name"
  value       = mongodbatlas_cluster.main.name
}

output "cluster_id" {
  description = "MongoDB cluster ID"
  value       = mongodbatlas_cluster.main.cluster_id
}

output "connection_string" {
  description = "MongoDB connection string (legacy - use credentials_json instead)"
  value       = "mongodb+srv://${mongodbatlas_database_user.app_user.username}:${random_password.mongodb_password.result}@${mongodbatlas_cluster.main.connection_strings[0].standard_srv}"
  sensitive   = true
}

output "mongo_uri" {
  description = "MongoDB URI for environment variable (legacy - use credentials_json instead)"
  value       = mongodbatlas_cluster.main.connection_strings[0].standard_srv
  sensitive   = true
}

output "credentials_json" {
  description = "MongoDB credentials as JSON for Secrets Manager"
  value = jsonencode({
    host     = replace(mongodbatlas_cluster.main.connection_strings[0].standard_srv, "mongodb+srv://", "")
    username = mongodbatlas_database_user.app_user.username
    password = random_password.mongodb_password.result
    database = "carparts"
  })
  sensitive = true
}

output "host" {
  description = "MongoDB host (without protocol)"
  value       = replace(mongodbatlas_cluster.main.connection_strings[0].standard_srv, "mongodb+srv://", "")
  sensitive   = false
}

output "username" {
  description = "MongoDB username"
  value       = mongodbatlas_database_user.app_user.username
  sensitive   = false
}

output "password" {
  description = "MongoDB password"
  value       = random_password.mongodb_password.result
  sensitive   = true
}
