variable "name_prefix" {
  description = "Prefix for resource names"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
}

variable "lifecycle_expiration_days" {
  description = "Days before transitioning objects to Glacier"
  type        = number
  default     = 365
}
