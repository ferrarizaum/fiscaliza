environment = "prod"
aws_region  = "sa-east-1"

# VPC
vpc_cidr = "10.0.0.0/16"

# RDS - larger instance, Multi-AZ for high availability
db_instance_class    = "db.t4g.small"
db_allocated_storage = 50
db_name              = "fiscaliza"
db_multi_az          = true

# Lambda
lambda_chat_memory     = 512
lambda_default_memory  = 256
lambda_ingest_memory   = 1024
lambda_default_timeout = 30
lambda_ingest_timeout  = 900
lambda_runtime         = "python3.12"

# LLM
llm_model_name = "gpt-4o-mini"

# Cognito
cognito_callback_urls = ["https://fiscaliza.com.br/callback"]
cognito_logout_urls   = ["https://fiscaliza.com.br"]

# S3
s3_lifecycle_expiration_days = 730
