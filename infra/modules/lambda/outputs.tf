output "chat_invoke_arn" {
  description = "Invoke ARN for the chat Lambda"
  value       = aws_lambda_function.main["chat"].invoke_arn
}

output "chat_function_name" {
  description = "Function name for the chat Lambda"
  value       = aws_lambda_function.main["chat"].function_name
}

output "documents_invoke_arn" {
  description = "Invoke ARN for the documents Lambda"
  value       = aws_lambda_function.main["documents"].invoke_arn
}

output "documents_function_name" {
  description = "Function name for the documents Lambda"
  value       = aws_lambda_function.main["documents"].function_name
}

output "profile_invoke_arn" {
  description = "Invoke ARN for the profile Lambda"
  value       = aws_lambda_function.main["profile"].invoke_arn
}

output "profile_function_name" {
  description = "Function name for the profile Lambda"
  value       = aws_lambda_function.main["profile"].function_name
}

output "ingest_invoke_arn" {
  description = "Invoke ARN for the ingest Lambda"
  value       = aws_lambda_function.main["ingest"].invoke_arn
}

output "ingest_function_name" {
  description = "Function name for the ingest Lambda"
  value       = aws_lambda_function.main["ingest"].function_name
}

output "function_arns" {
  description = "Map of function names to their ARNs"
  value       = { for k, v in aws_lambda_function.main : k => v.arn }
}
