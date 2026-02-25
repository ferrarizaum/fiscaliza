output "endpoint" {
  description = "RDS instance endpoint (host)"
  value       = aws_db_instance.main.address
}

output "port" {
  description = "RDS instance port"
  value       = tostring(aws_db_instance.main.port)
}

output "db_name" {
  description = "Database name"
  value       = aws_db_instance.main.db_name
}

output "secret_arn" {
  description = "ARN of the Secrets Manager secret containing DB credentials"
  value       = aws_secretsmanager_secret.db_credentials.arn
}

output "security_group_id" {
  description = "Security group ID of the RDS instance"
  value       = aws_security_group.rds.id
}

output "instance_id" {
  description = "RDS instance identifier"
  value       = aws_db_instance.main.id
}
