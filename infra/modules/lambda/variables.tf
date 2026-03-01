variable "name_prefix" {
  description = "Prefix for resource names"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
}

variable "aws_region" {
  description = "AWS region"
  type        = string
}

variable "account_id" {
  description = "AWS account ID"
  type        = string
}

variable "runtime" {
  description = "Lambda runtime"
  type        = string
  default     = "python3.12"
}

variable "vpc_id" {
  description = "VPC ID for Lambda functions"
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnet IDs for Lambda VPC config"
  type        = list(string)
}

variable "lambda_sg_id" {
  description = "Security group ID for Lambda functions"
  type        = string
}

# Memory & timeout
variable "chat_memory" {
  description = "Memory in MB for chat Lambda"
  type        = number
  default     = 512
}

variable "default_memory" {
  description = "Memory in MB for standard Lambda functions"
  type        = number
  default     = 256
}

variable "ingest_memory" {
  description = "Memory in MB for ingest Lambda"
  type        = number
  default     = 1024
}

variable "default_timeout" {
  description = "Timeout in seconds for standard Lambda functions"
  type        = number
  default     = 30
}

variable "ingest_timeout" {
  description = "Timeout in seconds for ingest Lambda"
  type        = number
  default     = 900
}

variable "review_ingest_memory" {
  description = "Memory in MB for review ingest Lambda"
  type        = number
  default     = 1024
}

variable "review_ingest_timeout" {
  description = "Timeout in seconds for review ingest Lambda"
  type        = number
  default     = 900
}

# Database
variable "db_host" {
  description = "RDS host endpoint"
  type        = string
}

variable "db_port" {
  description = "RDS port"
  type        = string
}

variable "db_name" {
  description = "Database name"
  type        = string
}

variable "db_secret_arn" {
  description = "ARN of the Secrets Manager secret for DB credentials"
  type        = string
}

# S3
variable "s3_bucket_name" {
  description = "S3 bucket name for documents"
  type        = string
}

variable "s3_bucket_arn" {
  description = "S3 bucket ARN"
  type        = string
}

# Cognito
variable "cognito_user_pool_id" {
  description = "Cognito User Pool ID"
  type        = string
}

# LLM
variable "llm_api_key" {
  description = "LLM provider API key"
  type        = string
  sensitive   = true
}

variable "llm_model" {
  description = "LLM model name"
  type        = string
  default     = "gpt-4o-mini"
}
