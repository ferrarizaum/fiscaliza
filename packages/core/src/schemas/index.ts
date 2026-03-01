import { z } from 'zod';

export const scopeLevelSchema = z.enum(['federal', 'state', 'municipal']);
export const userRoleSchema = z.enum(['admin', 'employee']);
export const documentStatusSchema = z.enum(['processing', 'ready', 'error']);

export const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export const brazilianStateSchema = z.enum(BRAZILIAN_STATES);

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  city: z.string().min(2).max(200).optional(),
  state: brazilianStateSchema.optional(),
  department: z.string().max(200).optional(),
});

export const uploadDocumentSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().max(2000).optional(),
  scopeLevel: scopeLevelSchema,
  scopeState: brazilianStateSchema.optional(),
  scopeCity: z.string().max(200).optional(),
  lawNumber: z.string().max(100).optional(),
  lawDate: z.string().datetime().optional(),
});

export const chatMessageSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1).max(5000),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const reviewStatusSchema = z.enum([
  'uploading', 'extracting', 'reviewing', 'generating_pdf', 'completed', 'error',
]);

export const createReviewSchema = z.object({
  originalFileName: z.string().min(1).max(500),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
