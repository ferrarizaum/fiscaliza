locals {
  common_env_vars = {
    ENVIRONMENT          = var.environment
    DB_HOST              = var.db_host
    DB_PORT              = var.db_port
    DB_NAME              = var.db_name
    DB_SECRET_ARN        = var.db_secret_arn
    S3_BUCKET            = var.s3_bucket_name
    COGNITO_USER_POOL_ID = var.cognito_user_pool_id
    AWS_REGION_NAME      = var.aws_region
  }

  functions = {
    chat = {
      handler     = "handlers.chat.handler"
      memory      = var.chat_memory
      timeout     = var.default_timeout
      description = "RAG chat endpoint - queries tax laws using AI"
      extra_env = {
        LLM_API_KEY = var.llm_api_key
        LLM_MODEL   = var.llm_model
      }
    }
    documents = {
      handler     = "handlers.documents.handler"
      memory      = var.default_memory
      timeout     = var.default_timeout
      description = "Document CRUD operations"
      extra_env   = {}
    }
    profile = {
      handler     = "handlers.profile.handler"
      memory      = var.default_memory
      timeout     = var.default_timeout
      description = "User profile management"
      extra_env   = {}
    }
    ingest = {
      handler     = "handlers.ingest.handler"
      memory      = var.ingest_memory
      timeout     = var.ingest_timeout
      description = "PDF document ingestion and vectorization"
      extra_env = {
        LLM_API_KEY = var.llm_api_key
        LLM_MODEL   = var.llm_model
      }
    }
    review = {
      handler     = "handlers.reviews.handler"
      memory      = var.default_memory
      timeout     = var.default_timeout
      description = "Document review CRUD operations"
      extra_env   = {}
    }
    review_ingest = {
      handler     = "handlers.review-ingest.handler"
      memory      = var.review_ingest_memory
      timeout     = var.review_ingest_timeout
      description = "AI document review processing and PDF generation"
      extra_env = {
        LLM_API_KEY = var.llm_api_key
        LLM_MODEL   = var.llm_model
      }
    }
  }
}

# --- Placeholder deployment package ---

data "archive_file" "placeholder" {
  type        = "zip"
  output_path = "${path.module}/placeholder.zip"

  source {
    content  = "def handler(event, context): return {'statusCode': 200, 'body': 'placeholder'}"
    filename = "handler.py"
  }
}

# --- IAM Role (shared base) ---

data "aws_iam_policy_document" "lambda_assume_role" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

# --- Per-function IAM roles ---

resource "aws_iam_role" "lambda" {
  for_each = local.functions

  name_prefix        = "${var.name_prefix}-${each.key}-"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume_role.json

  tags = {
    Name     = "${var.name_prefix}-${each.key}-role"
    Function = each.key
  }
}

# VPC access (for all functions - they all need RDS)
resource "aws_iam_role_policy_attachment" "vpc_access" {
  for_each = local.functions

  role       = aws_iam_role.lambda[each.key].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

# CloudWatch Logs
data "aws_iam_policy_document" "logging" {
  statement {
    effect = "Allow"
    actions = [
      "logs:CreateLogGroup",
      "logs:CreateLogStream",
      "logs:PutLogEvents",
    ]
    resources = ["arn:aws:logs:${var.aws_region}:${var.account_id}:log-group:/aws/lambda/${var.name_prefix}-*:*"]
  }
}

resource "aws_iam_role_policy" "logging" {
  for_each = local.functions

  name   = "logging"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.logging.json
}

# Secrets Manager access (all functions need DB credentials)
data "aws_iam_policy_document" "secrets" {
  statement {
    effect    = "Allow"
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [var.db_secret_arn]
  }
}

resource "aws_iam_role_policy" "secrets" {
  for_each = local.functions

  name   = "secrets-access"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.secrets.json
}

# S3 read access (chat and profile only need read)
data "aws_iam_policy_document" "s3_read" {
  statement {
    effect = "Allow"
    actions = [
      "s3:GetObject",
      "s3:ListBucket",
    ]
    resources = [
      var.s3_bucket_arn,
      "${var.s3_bucket_arn}/*",
    ]
  }
}

resource "aws_iam_role_policy" "s3_read" {
  for_each = toset(["chat", "profile"])

  name   = "s3-read"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.s3_read.json
}

# S3 write access (for documents and ingest)
data "aws_iam_policy_document" "s3_write" {
  statement {
    effect = "Allow"
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:DeleteObject",
      "s3:ListBucket",
    ]
    resources = [
      var.s3_bucket_arn,
      "${var.s3_bucket_arn}/*",
    ]
  }
}

resource "aws_iam_role_policy" "s3_write" {
  for_each = toset(["documents", "ingest", "review", "review_ingest"])

  name   = "s3-write"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.s3_write.json
}

# Textract access for document processing lambdas
data "aws_iam_policy_document" "textract" {
  statement {
    effect = "Allow"
    actions = [
      "textract:StartDocumentTextDetection",
      "textract:GetDocumentTextDetection",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "textract" {
  for_each = toset(["ingest", "review_ingest"])

  name   = "textract-access"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.textract.json
}

# Cognito read access for profile function
data "aws_iam_policy_document" "cognito_read" {
  statement {
    effect = "Allow"
    actions = [
      "cognito-idp:GetUser",
      "cognito-idp:AdminGetUser",
    ]
    resources = ["arn:aws:cognito-idp:${var.aws_region}:${var.account_id}:userpool/${var.cognito_user_pool_id}"]
  }
}

resource "aws_iam_role_policy" "cognito_read" {
  name   = "cognito-read"
  role   = aws_iam_role.lambda["profile"].id
  policy = data.aws_iam_policy_document.cognito_read.json
}

# Cognito admin access for audit operations (documents Lambda handles /audit)
data "aws_iam_policy_document" "cognito_admin" {
  statement {
    effect = "Allow"
    actions = [
      "cognito-idp:AdminGetUser",
      "cognito-idp:ListUsers",
      "cognito-idp:ListUsersInGroup",
    ]
    resources = ["arn:aws:cognito-idp:${var.aws_region}:${var.account_id}:userpool/${var.cognito_user_pool_id}"]
  }
}

resource "aws_iam_role_policy" "cognito_admin" {
  name   = "cognito-admin"
  role   = aws_iam_role.lambda["documents"].id
  policy = data.aws_iam_policy_document.cognito_admin.json
}

# --- CloudWatch Log Groups ---

resource "aws_cloudwatch_log_group" "lambda" {
  for_each = local.functions

  name              = "/aws/lambda/${var.name_prefix}-${each.key}"
  retention_in_days = var.environment == "prod" ? 90 : 14

  tags = {
    Name     = "${var.name_prefix}-${each.key}-logs"
    Function = each.key
  }
}

# --- Lambda Functions ---

resource "aws_lambda_function" "main" {
  for_each = local.functions

  function_name = "${var.name_prefix}-${each.key}"
  description   = each.value.description
  role          = aws_iam_role.lambda[each.key].arn

  filename         = data.archive_file.placeholder.output_path
  source_code_hash = data.archive_file.placeholder.output_base64sha256
  handler          = each.value.handler
  runtime          = var.runtime

  memory_size = each.value.memory
  timeout     = each.value.timeout

  vpc_config {
    subnet_ids         = var.private_subnet_ids
    security_group_ids = [var.lambda_sg_id]
  }

  environment {
    variables = merge(local.common_env_vars, each.value.extra_env)
  }

  tags = {
    Name     = "${var.name_prefix}-${each.key}"
    Function = each.key
  }

  depends_on = [
    aws_cloudwatch_log_group.lambda,
    aws_iam_role_policy.logging,
  ]
}
