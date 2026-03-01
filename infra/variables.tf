variable "environment" {
  description = "Deployment environment (dev, staging, prod)"
  type        = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be dev, staging, or prod."
  }
}

variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "sa-east-1"
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "fiscaliza"
}

# VPC
variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

# RDS
variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage" {
  description = "Allocated storage for RDS in GB"
  type        = number
  default     = 20
}

variable "db_name" {
  description = "Name of the PostgreSQL database"
  type        = string
  default     = "fiscaliza"
}

variable "db_username" {
  description = "Master username for the RDS instance"
  type        = string
  default     = "fiscaliza_admin"
  sensitive   = true
}

variable "db_multi_az" {
  description = "Enable Multi-AZ deployment for RDS"
  type        = bool
  default     = false
}

# Lambda
variable "lambda_chat_memory" {
  description = "Memory in MB for the chat Lambda function"
  type        = number
  default     = 512
}

variable "lambda_default_memory" {
  description = "Memory in MB for standard Lambda functions"
  type        = number
  default     = 256
}

variable "lambda_ingest_memory" {
  description = "Memory in MB for the ingest Lambda function"
  type        = number
  default     = 1024
}

variable "lambda_default_timeout" {
  description = "Timeout in seconds for standard Lambda functions"
  type        = number
  default     = 30
}

variable "lambda_ingest_timeout" {
  description = "Timeout in seconds for the ingest Lambda function"
  type        = number
  default     = 900
}

variable "lambda_review_ingest_memory" {
  description = "Memory in MB for the review ingest Lambda function"
  type        = number
  default     = 1024
}

variable "lambda_review_ingest_timeout" {
  description = "Timeout in seconds for the review ingest Lambda function"
  type        = number
  default     = 900
}

variable "lambda_runtime" {
  description = "Runtime for Lambda functions"
  type        = string
  default     = "python3.12"
}

variable "llm_provider_api_key" {
  description = "API key for the LLM provider (e.g., OpenAI)"
  type        = string
  sensitive   = true
}

variable "llm_model_name" {
  description = "Model name for the LLM provider"
  type        = string
  default     = "gpt-4o-mini"
}

# Cognito
variable "cognito_callback_urls" {
  description = "Allowed callback URLs for Cognito app client"
  type        = list(string)
  default     = ["http://localhost:3000/callback"]
}

variable "cognito_logout_urls" {
  description = "Allowed logout URLs for Cognito app client"
  type        = list(string)
  default     = ["http://localhost:3000"]
}

# S3
variable "s3_lifecycle_expiration_days" {
  description = "Days before transitioning objects to Glacier"
  type        = number
  default     = 365
}
