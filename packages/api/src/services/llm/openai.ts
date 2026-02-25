import OpenAI from 'openai';
import type { LLMMessage, LLMOptions, LLMResponse } from '@fiscaliza/core';
import type { LLMProvider } from './provider.js';

const DEFAULT_CHAT_MODEL = 'gpt-4o-mini';
const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small';
const EMBEDDING_BATCH_SIZE = 2048;

export class OpenAIProvider implements LLMProvider {
  private readonly client: OpenAI;
  private readonly chatModel: string;
  private readonly embeddingModel: string;

  constructor() {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (!apiKey) {
      throw new Error(
        'OPENAI_API_KEY environment variable is required for OpenAI provider',
      );
    }

    this.client = new OpenAI({ apiKey });
    this.chatModel =
      process.env['OPENAI_CHAT_MODEL'] ?? DEFAULT_CHAT_MODEL;
    this.embeddingModel =
      process.env['OPENAI_EMBEDDING_MODEL'] ?? DEFAULT_EMBEDDING_MODEL;
  }

  async generateCompletion(
    messages: LLMMessage[],
    options?: LLMOptions,
  ): Promise<LLMResponse> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.chatModel,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: options?.temperature,
        max_tokens: options?.maxTokens,
        top_p: options?.topP,
      });

      const choice = response.choices[0];

      return {
        content: choice?.message.content ?? '',
        usage: response.usage
          ? {
              inputTokens: response.usage.prompt_tokens,
              outputTokens: response.usage.completion_tokens ?? 0,
            }
          : undefined,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown OpenAI error';
      throw new Error(`OpenAI chat completion failed: ${message}`);
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.embeddingModel,
        input: text,
      });

      return response.data[0]!.embedding;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown OpenAI error';
      throw new Error(`OpenAI embedding failed: ${message}`);
    }
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    const results: number[][] = [];

    for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
      const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);

      try {
        const response = await this.client.embeddings.create({
          model: this.embeddingModel,
          input: batch,
        });

        const sorted = response.data.sort((a, b) => a.index - b.index);
        results.push(...sorted.map((d) => d.embedding));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unknown OpenAI error';
        throw new Error(`OpenAI batch embedding failed: ${message}`);
      }
    }

    return results;
  }
}
