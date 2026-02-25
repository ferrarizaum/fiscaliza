import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';
import type { LLMMessage, LLMOptions, LLMResponse } from '@fiscaliza/core';
import type { LLMProvider } from './provider.js';

const DEFAULT_CHAT_MODEL = 'anthropic.claude-3-haiku-20240307-v1:0';
const DEFAULT_EMBEDDING_MODEL = 'amazon.titan-embed-text-v2:0';
const EMBEDDING_BATCH_SIZE = 25;

interface ClaudeRequestBody {
  anthropic_version: string;
  max_tokens: number;
  temperature?: number;
  top_p?: number;
  system?: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
}

interface ClaudeResponseBody {
  content: { type: string; text: string }[];
  usage: { input_tokens: number; output_tokens: number };
}

interface TitanEmbeddingRequestBody {
  inputText: string;
}

interface TitanEmbeddingResponseBody {
  embedding: number[];
}

export class BedrockProvider implements LLMProvider {
  private readonly client: BedrockRuntimeClient;
  private readonly chatModel: string;
  private readonly embeddingModel: string;

  constructor() {
    this.client = new BedrockRuntimeClient({});
    this.chatModel =
      process.env['BEDROCK_CHAT_MODEL'] ?? DEFAULT_CHAT_MODEL;
    this.embeddingModel =
      process.env['BEDROCK_EMBEDDING_MODEL'] ?? DEFAULT_EMBEDDING_MODEL;
  }

  async generateCompletion(
    messages: LLMMessage[],
    options?: LLMOptions,
  ): Promise<LLMResponse> {
    const systemMessage = messages.find((m) => m.role === 'system');
    const conversationMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const body: ClaudeRequestBody = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: options?.maxTokens ?? 4096,
      messages: conversationMessages,
    };

    if (systemMessage) {
      body.system = systemMessage.content;
    }
    if (options?.temperature !== undefined) {
      body.temperature = options.temperature;
    }
    if (options?.topP !== undefined) {
      body.top_p = options.topP;
    }

    const command = new InvokeModelCommand({
      modelId: this.chatModel,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(body),
    });

    try {
      const response = await this.client.send(command);
      const parsed = JSON.parse(
        new TextDecoder().decode(response.body),
      ) as ClaudeResponseBody;

      const textContent = parsed.content.find((c) => c.type === 'text');

      return {
        content: textContent?.text ?? '',
        usage: {
          inputTokens: parsed.usage.input_tokens,
          outputTokens: parsed.usage.output_tokens,
        },
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Bedrock error';
      throw new Error(`Bedrock chat completion failed: ${message}`);
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const body: TitanEmbeddingRequestBody = { inputText: text };

    const command = new InvokeModelCommand({
      modelId: this.embeddingModel,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(body),
    });

    try {
      const response = await this.client.send(command);
      const parsed = JSON.parse(
        new TextDecoder().decode(response.body),
      ) as TitanEmbeddingResponseBody;

      return parsed.embedding;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Bedrock error';
      throw new Error(`Bedrock embedding failed: ${message}`);
    }
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    const results: number[][] = [];

    for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
      const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
      const embeddings = await Promise.all(
        batch.map((text) => this.generateEmbedding(text)),
      );
      results.push(...embeddings);
    }

    return results;
  }
}
