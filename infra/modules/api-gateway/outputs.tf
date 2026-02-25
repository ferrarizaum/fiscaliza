output "api_url" {
  description = "Base URL of the deployed API"
  value       = aws_api_gateway_stage.main.invoke_url
}

output "api_id" {
  description = "REST API ID"
  value       = aws_api_gateway_rest_api.main.id
}

output "stage_name" {
  description = "Deployed stage name"
  value       = aws_api_gateway_stage.main.stage_name
}

output "execution_arn" {
  description = "Execution ARN of the API"
  value       = aws_api_gateway_rest_api.main.execution_arn
}
