# Fiscaliza

AI-powered platform for Brazilian public employees to query and understand federal, state, and municipal tax legislation.

## Architecture

- **Frontend**: Next.js 15 (App Router) with Tailwind CSS and shadcn/ui components
- **Backend**: AWS Lambda (Node.js/TypeScript) behind API Gateway
- **Database**: PostgreSQL (RDS) with pgvector for embedding storage
- **Auth**: AWS Cognito (user pool with hosted UI)
- **Storage**: S3 for PDF documents
- **AI**: RAG pipeline using Bedrock (Claude + Titan) or OpenAI (GPT-4o + text-embedding-3-small)
- **IaC**: Terraform modules for all AWS resources

## Project Structure

```
fiscaliza/
├── apps/web/              # Next.js frontend
├── packages/
│   ├── core/              # Shared types, schemas, constants
│   ├── api/               # Lambda handlers and services
│   └── db/                # Drizzle ORM schema and migrations
└── infra/                 # Terraform infrastructure
```

## Prerequisites

- Node.js 20+
- pnpm 9+
- AWS CLI configured with appropriate credentials
- Terraform 1.5+
- PostgreSQL 16 with pgvector extension (for local development)

## Quick Start

### 1. Install dependencies

```bash
pnpm install
```

### 2. Set up environment variables

```bash
# API package
cp packages/api/.env.example packages/api/.env

# Web app
cp apps/web/.env.example apps/web/.env.local
```

Edit both files with your configuration values.

### 3. Database setup

Ensure PostgreSQL is running with pgvector enabled, then:

```bash
cd packages/db
pnpm db:generate
DATABASE_URL=postgresql://user:pass@localhost:5432/fiscaliza npx tsx src/migrate.ts
```

### 4. Run the frontend locally

```bash
pnpm --filter @fiscaliza/web dev
```

The app will be available at http://localhost:3000.

### 5. Build all packages

```bash
pnpm build
```

## Infrastructure Deployment

### Development

```bash
cd infra
terraform init
terraform plan -var-file=environments/dev.tfvars \
  -var="db_username=fiscaliza_admin" \
  -var="llm_provider_api_key=your-key"
terraform apply -var-file=environments/dev.tfvars \
  -var="db_username=fiscaliza_admin" \
  -var="llm_provider_api_key=your-key"
```

### Production

```bash
terraform plan -var-file=environments/prod.tfvars \
  -var="db_username=fiscaliza_admin" \
  -var="llm_provider_api_key=your-key"
terraform apply -var-file=environments/prod.tfvars \
  -var="db_username=fiscaliza_admin" \
  -var="llm_provider_api_key=your-key"
```

## Environment Variables

### Backend (packages/api/.env)

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `S3_BUCKET` | S3 bucket for PDF storage | Required |
| `COGNITO_USER_POOL_ID` | Cognito User Pool ID | Required |
| `COGNITO_CLIENT_ID` | Cognito App Client ID | Required |
| `AWS_REGION` | AWS region | `us-east-1` |
| `LLM_PROVIDER` | AI provider (`bedrock` or `openai`) | `bedrock` |
| `BEDROCK_CHAT_MODEL` | Bedrock chat model ID | `anthropic.claude-3-haiku-20240307-v1:0` |
| `BEDROCK_EMBEDDING_MODEL` | Bedrock embedding model ID | `amazon.titan-embed-text-v2:0` |
| `OPENAI_API_KEY` | OpenAI API key (when using OpenAI provider) | — |
| `OPENAI_CHAT_MODEL` | OpenAI chat model | `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | OpenAI embedding model | `text-embedding-3-small` |
| `ALLOWED_ORIGIN` | CORS allowed origin | `*` |

### Frontend (apps/web/.env.local)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | API Gateway base URL |
| `NEXT_PUBLIC_COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `NEXT_PUBLIC_COGNITO_CLIENT_ID` | Cognito App Client ID |
| `NEXT_PUBLIC_COGNITO_DOMAIN` | Cognito hosted UI domain |
| `NEXT_PUBLIC_REDIRECT_SIGN_IN` | OAuth redirect URI (sign in) |
| `NEXT_PUBLIC_REDIRECT_SIGN_OUT` | OAuth redirect URI (sign out) |

## Key Features

- **RAG-based AI chat**: Questions are answered using retrieved legal document chunks with source citations
- **Scope filtering**: Results are filtered by federal, state, and municipal scope based on user location
- **Document management**: Admin PDF upload with automatic Textract extraction, chunking, and embedding
- **LGPD compliance**: Audit logging, data export, account deletion, consent management
- **Role-based access**: Admin and employee roles with appropriate permissions
- **Legal disclaimer**: Displayed on every AI response

## API Routes

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/chat` | Send a chat message | User |
| GET | `/chat` | List conversations | User |
| GET | `/chat/{id}` | Get conversation messages | User |
| GET | `/documents` | List documents (scope-filtered) | User |
| GET | `/documents/{id}` | Get document details | User |
| POST | `/documents` | Create document record | Admin |
| POST | `/documents/upload` | Get presigned upload URL | Admin |
| DELETE | `/documents/{id}` | Delete a document | Admin |
| GET | `/profile` | Get user profile | User |
| PUT | `/profile` | Update user profile | User |
| GET | `/profile/export` | Export user data (LGPD) | User |
| DELETE | `/profile` | Delete user account (LGPD) | User |
| POST | `/profile/consent` | Record LGPD consent | User |
| GET | `/audit` | View audit logs | Admin |

## Running Tests

```bash
pnpm --filter @fiscaliza/api test
```

## Estimated Costs

| Users | Monthly Cost |
|---|---|
| 100 (~500 queries/day) | ~$31 |
| 1,000 (~5,000 queries/day) | ~$143 |

## License

Proprietary. All rights reserved.
