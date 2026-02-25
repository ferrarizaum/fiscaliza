import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { eq, desc } from 'drizzle-orm';
import { getDb, conversations, messages } from '@fiscaliza/db';
import type { LLMMessage } from '@fiscaliza/core';
import { chatMessageSchema } from '@fiscaliza/core';
import { authenticateRequest } from '../middleware/auth.js';
import { parseBody } from '../middleware/validation.js';
import { createLLMProvider } from '../services/llm/provider.js';
import { retrieveRelevantChunks } from '../services/rag/retriever.js';
import { generateAnswer } from '../services/rag/generator.js';
import { logAudit } from '../services/audit/logger.js';
import { success, created, error } from './utils.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const path = event.resource;

    if (method === 'OPTIONS') {
      return success({ ok: true });
    }

    const { user, ipAddress } = await authenticateRequest(event);

    if (method === 'POST' && path === '/chat') {
      return await handlePostChat(event, user, ipAddress);
    }

    if (method === 'GET' && path === '/chat') {
      return await handleGetConversations(user.id);
    }

    if (method === 'GET' && path === '/chat/{id}') {
      const conversationId = event.pathParameters?.id;
      if (!conversationId) return error(new Error('Missing conversation ID'));
      return await handleGetConversation(conversationId, user.id);
    }

    return error(new Error('Not found'));
  } catch (err) {
    return error(err);
  }
}

async function handlePostChat(
  event: APIGatewayProxyEvent,
  user: { id: string; state: string; city: string },
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  const input = parseBody(event.body, chatMessageSchema);
  const db = getDb();
  const provider = createLLMProvider();

  let conversationId = input.conversationId;

  if (!conversationId) {
    const title = input.message.slice(0, 100) + (input.message.length > 100 ? '...' : '');
    const [conv] = await db
      .insert(conversations)
      .values({ userId: user.id, title })
      .returning();
    conversationId = conv!.id;
  }

  await db.insert(messages).values({
    conversationId,
    role: 'user',
    content: input.message,
  });

  const history = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(messages.createdAt)
    .limit(10);

  const conversationHistory: LLMMessage[] = history.slice(0, -1).map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const searchResults = await retrieveRelevantChunks(
    input.message,
    { state: user.state, city: user.city },
    provider,
  );

  const answer = await generateAnswer(input.message, searchResults, provider, conversationHistory);

  const [assistantMessage] = await db
    .insert(messages)
    .values({
      conversationId,
      role: 'assistant',
      content: answer.content,
      sources: answer.sources,
    })
    .returning();

  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, conversationId));

  await logAudit({
    userId: user.id,
    action: 'chat_query',
    queryText: input.message,
    responseText: answer.content,
    sourcesCited: answer.sources,
    ipAddress,
  });

  return created({
    conversationId,
    message: {
      id: assistantMessage!.id,
      role: 'assistant',
      content: answer.content,
      sources: answer.sources,
      createdAt: assistantMessage!.createdAt,
    },
  });
}

async function handleGetConversations(userId: string): Promise<APIGatewayProxyResult> {
  const db = getDb();
  const convs = await db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt))
    .limit(50);

  return success({ conversations: convs });
}

async function handleGetConversation(
  conversationId: string,
  userId: string,
): Promise<APIGatewayProxyResult> {
  const db = getDb();

  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .limit(1);

  if (!conv || conv.userId !== userId) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'Not found' }) };
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(messages.createdAt);

  return success({ conversation: conv, messages: msgs });
}
