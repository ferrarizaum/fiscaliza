locals {
  name_prefix = "${var.project_name}-${var.environment}"
}

data "aws_caller_identity" "current" {}
data "aws_availability_zones" "available" {
  state = "available"
}

module "vpc" {
  source = "./modules/vpc"

  name_prefix        = local.name_prefix
  vpc_cidr           = var.vpc_cidr
  availability_zones = slice(data.aws_availability_zones.available.names, 0, 2)
  environment        = var.environment
}

module "rds" {
  source = "./modules/rds"

  name_prefix         = local.name_prefix
  vpc_id              = module.vpc.vpc_id
  private_subnet_ids  = module.vpc.private_subnet_ids
  lambda_sg_id        = module.vpc.lambda_security_group_id
  instance_class      = var.db_instance_class
  allocated_storage   = var.db_allocated_storage
  db_name             = var.db_name
  db_username         = var.db_username
  multi_az            = var.db_multi_az
  environment         = var.environment
}

module "s3" {
  source = "./modules/s3"

  name_prefix              = local.name_prefix
  environment              = var.environment
  lifecycle_expiration_days = var.s3_lifecycle_expiration_days
}

module "cognito" {
  source = "./modules/cognito"

  name_prefix   = local.name_prefix
  environment   = var.environment
  callback_urls = var.cognito_callback_urls
  logout_urls   = var.cognito_logout_urls
}

module "lambda" {
  source = "./modules/lambda"

  name_prefix        = local.name_prefix
  environment        = var.environment
  aws_region         = var.aws_region
  account_id         = data.aws_caller_identity.current.account_id
  runtime            = var.lambda_runtime
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  lambda_sg_id       = module.vpc.lambda_security_group_id

  chat_memory            = var.lambda_chat_memory
  default_memory         = var.lambda_default_memory
  ingest_memory          = var.lambda_ingest_memory
  default_timeout        = var.lambda_default_timeout
  ingest_timeout         = var.lambda_ingest_timeout
  review_ingest_memory   = var.lambda_review_ingest_memory
  review_ingest_timeout  = var.lambda_review_ingest_timeout

  db_host            = module.rds.endpoint
  db_port            = module.rds.port
  db_name            = var.db_name
  db_secret_arn      = module.rds.secret_arn

  s3_bucket_name     = module.s3.bucket_name
  s3_bucket_arn      = module.s3.bucket_arn

  cognito_user_pool_id = module.cognito.user_pool_id

  llm_api_key   = var.llm_provider_api_key
  llm_model     = var.llm_model_name
}

module "api_gateway" {
  source = "./modules/api-gateway"

  name_prefix          = local.name_prefix
  environment          = var.environment
  aws_region           = var.aws_region
  cognito_user_pool_arn = module.cognito.user_pool_arn

  lambda_chat_invoke_arn      = module.lambda.chat_invoke_arn
  lambda_chat_function_name   = module.lambda.chat_function_name
  lambda_documents_invoke_arn = module.lambda.documents_invoke_arn
  lambda_documents_function_name = module.lambda.documents_function_name
  lambda_profile_invoke_arn   = module.lambda.profile_invoke_arn
  lambda_profile_function_name = module.lambda.profile_function_name
  lambda_ingest_invoke_arn    = module.lambda.ingest_invoke_arn
  lambda_ingest_function_name = module.lambda.ingest_function_name

  lambda_review_invoke_arn          = module.lambda.review_invoke_arn
  lambda_review_function_name       = module.lambda.review_function_name
  lambda_review_ingest_invoke_arn   = module.lambda.review_ingest_invoke_arn
  lambda_review_ingest_function_name = module.lambda.review_ingest_function_name
}
