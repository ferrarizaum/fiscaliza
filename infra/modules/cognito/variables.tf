variable "name_prefix" {
  description = "Prefix for resource names"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
}

variable "callback_urls" {
  description = "Allowed callback URLs for the app client"
  type        = list(string)
}

variable "logout_urls" {
  description = "Allowed logout URLs for the app client"
  type        = list(string)
}
