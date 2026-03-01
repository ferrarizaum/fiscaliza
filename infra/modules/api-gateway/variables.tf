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

variable "cognito_user_pool_arn" {
  description = "ARN of the Cognito User Pool for authorization"
  type        = string
}

variable "lambda_chat_invoke_arn" {
  description = "Invoke ARN for the chat Lambda function"
  type        = string
}

variable "lambda_chat_function_name" {
  description = "Function name for the chat Lambda"
  type        = string
}

variable "lambda_documents_invoke_arn" {
  description = "Invoke ARN for the documents Lambda function"
  type        = string
}

variable "lambda_documents_function_name" {
  description = "Function name for the documents Lambda"
  type        = string
}

variable "lambda_profile_invoke_arn" {
  description = "Invoke ARN for the profile Lambda function"
  type        = string
}

variable "lambda_profile_function_name" {
  description = "Function name for the profile Lambda"
  type        = string
}

variable "lambda_ingest_invoke_arn" {
  description = "Invoke ARN for the ingest Lambda function"
  type        = string
}

variable "lambda_ingest_function_name" {
  description = "Function name for the ingest Lambda"
  type        = string
}

variable "lambda_review_invoke_arn" {
  description = "Invoke ARN for the review Lambda function"
  type        = string
}

variable "lambda_review_function_name" {
  description = "Function name for the review Lambda"
  type        = string
}

variable "lambda_review_ingest_invoke_arn" {
  description = "Invoke ARN for the review ingest Lambda function"
  type        = string
}

variable "lambda_review_ingest_function_name" {
  description = "Function name for the review ingest Lambda"
  type        = string
}
