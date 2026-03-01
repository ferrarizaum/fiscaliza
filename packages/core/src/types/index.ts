export type UserRole = 'admin' | 'employee';

export type ScopeLevel = 'federal' | 'state' | 'municipal';

export type DocumentStatus = 'processing' | 'ready' | 'error';

export type MessageRole = 'user' | 'assistant';

export interface User {
  id: string;
  cognitoSub: string;
  email: string;
  name: string;
  role: UserRole;
  city: string;
  state: string;
  department?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: string;
  title: string;
  description?: string;
  s3Key: string;
  scopeLevel: ScopeLevel;
  scopeState?: string;
  scopeCity?: string;
  lawNumber?: string;
  lawDate?: Date;
  uploadedBy: string;
  status: DocumentStatus;
  createdAt: Date;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  embedding: number[];
  metadata: ChunkMetadata;
  tokenCount: number;
}

export interface ChunkMetadata {
  page?: number;
  section?: string;
  article?: string;
  paragraph?: string;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  sources?: CitedSource[];
  createdAt: Date;
}

export interface CitedSource {
  documentId: string;
  documentTitle: string;
  chunkId: string;
  lawNumber?: string;
  article?: string;
  paragraph?: string;
  excerpt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  queryText?: string;
  responseText?: string;
  sourcesCited?: CitedSource[];
  ipAddress?: string;
  timestamp: Date;
}

export type ReviewStatus = 'uploading' | 'extracting' | 'reviewing' | 'generating_pdf' | 'completed' | 'error';

export type ReviewIssueType = 'grammar' | 'formatting' | 'consistency' | 'legal_reference' | 'compliance';

export type ReviewIssueSeverity = 'info' | 'warning' | 'error';

export interface ReviewIssue {
  type: ReviewIssueType;
  severity: ReviewIssueSeverity;
  description: string;
  original: string;
  corrected: string;
  page?: number;
}

export interface ReviewLegalReference {
  documentTitle: string;
  lawNumber?: string;
  excerpt: string;
}

export interface ReviewReport {
  summary: string;
  correctedFullText: string;
  totalIssues: number;
  issues: ReviewIssue[];
  legalReferences: ReviewLegalReference[];
}

export interface DocumentReview {
  id: string;
  userId: string;
  originalFileName: string;
  originalS3Key: string;
  correctedS3Key?: string;
  status: ReviewStatus;
  reviewReport?: ReviewReport;
  errorMessage?: string;
  pageCount?: number;
  createdAt: Date;
  completedAt?: Date;
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
}

export interface LLMResponse {
  content: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface SearchResult {
  chunkId: string;
  documentId: string;
  content: string;
  metadata: ChunkMetadata;
  score: number;
}
