import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  pgEnum,
  customType,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['admin', 'employee']);
export const scopeLevelEnum = pgEnum('scope_level', ['federal', 'state', 'municipal']);
export const documentStatusEnum = pgEnum('document_status', ['processing', 'ready', 'error']);
export const messageRoleEnum = pgEnum('message_role', ['user', 'assistant']);

const vector = customType<{ data: number[]; driverParam: string }>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value: number[]): string {
    return `[${value.join(',')}]`;
  },
  fromDriver(value: string): number[] {
    return value
      .slice(1, -1)
      .split(',')
      .map((v) => parseFloat(v));
  },
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cognitoSub: varchar('cognito_sub', { length: 255 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 200 }).notNull(),
    role: userRoleEnum('role').notNull().default('employee'),
    city: varchar('city', { length: 200 }).notNull(),
    state: varchar('state', { length: 2 }).notNull(),
    department: varchar('department', { length: 200 }),
    consentGiven: timestamp('consent_given', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('users_cognito_sub_idx').on(table.cognitoSub),
    index('users_email_idx').on(table.email),
  ],
);

export const documents = pgTable(
  'documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    s3Key: varchar('s3_key', { length: 1000 }).notNull(),
    scopeLevel: scopeLevelEnum('scope_level').notNull(),
    scopeState: varchar('scope_state', { length: 2 }),
    scopeCity: varchar('scope_city', { length: 200 }),
    lawNumber: varchar('law_number', { length: 100 }),
    lawDate: timestamp('law_date', { withTimezone: true }),
    uploadedBy: uuid('uploaded_by')
      .notNull()
      .references(() => users.id),
    status: documentStatusEnum('status').notNull().default('processing'),
    pageCount: integer('page_count'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('documents_scope_level_idx').on(table.scopeLevel),
    index('documents_scope_state_idx').on(table.scopeState),
    index('documents_scope_city_idx').on(table.scopeCity),
    index('documents_status_idx').on(table.status),
  ],
);

export const documentChunks = pgTable(
  'document_chunks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    chunkIndex: integer('chunk_index').notNull(),
    content: text('content').notNull(),
    embedding: vector('embedding'),
    metadata: jsonb('metadata').$type<{
      page?: number;
      section?: string;
      article?: string;
      paragraph?: string;
    }>(),
    tokenCount: integer('token_count').notNull(),
  },
  (table) => [
    index('document_chunks_document_id_idx').on(table.documentId),
    index('document_chunks_document_chunk_idx').on(table.documentId, table.chunkIndex),
  ],
);

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 500 }).notNull().default('Nova conversa'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('conversations_user_id_idx').on(table.userId)],
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: messageRoleEnum('role').notNull(),
    content: text('content').notNull(),
    sources: jsonb('sources').$type<
      Array<{
        documentId: string;
        documentTitle: string;
        chunkId: string;
        lawNumber?: string;
        article?: string;
        paragraph?: string;
        excerpt: string;
      }>
    >(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('messages_conversation_id_idx').on(table.conversationId)],
);

export const reviewStatusEnum = pgEnum('review_status', [
  'uploading',
  'extracting',
  'reviewing',
  'generating_pdf',
  'completed',
  'error',
]);

export const documentReviews = pgTable(
  'document_reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    originalFileName: varchar('original_file_name', { length: 500 }).notNull(),
    originalS3Key: varchar('original_s3_key', { length: 1000 }).notNull(),
    correctedS3Key: varchar('corrected_s3_key', { length: 1000 }),
    status: reviewStatusEnum('status').notNull().default('uploading'),
    reviewReport: jsonb('review_report'),
    errorMessage: text('error_message'),
    pageCount: integer('page_count'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    index('document_reviews_user_id_idx').on(table.userId),
    index('document_reviews_status_idx').on(table.status),
  ],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    action: varchar('action', { length: 100 }).notNull(),
    queryText: text('query_text'),
    responseText: text('response_text'),
    sourcesCited: jsonb('sources_cited').$type<
      Array<{
        documentId: string;
        lawNumber?: string;
        article?: string;
      }>
    >(),
    ipAddress: varchar('ip_address', { length: 45 }),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_user_id_idx').on(table.userId),
    index('audit_logs_timestamp_idx').on(table.timestamp),
    index('audit_logs_action_idx').on(table.action),
  ],
);
