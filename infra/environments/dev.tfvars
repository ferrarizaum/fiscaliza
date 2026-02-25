environment = "dev"
aws_region  = "sa-east-1"

# VPC
vpc_cidr = "10.0.0.0/16"

# RDS - small instance, single-AZ for cost savings
db_instance_class    = "db.t4g.micro"
db_allocated_storage = 20
db_name              = "fiscaliza"
db_multi_az          = false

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
cognito_callback_urls = ["http://localhost:3000/callback"]
cognito_logout_urls   = ["http://localhost:3000"]

# S3
s3_lifecycle_expiration_days = 365
