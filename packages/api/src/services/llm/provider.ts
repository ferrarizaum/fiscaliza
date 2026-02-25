import type { LLMMessage, LLMOptions, LLMResponse } from '@fiscaliza/core';

export interface LLMProvider {
  generateCompletion(
    messages: LLMMessage[],
    options?: LLMOptions,
  ): Promise<LLMResponse>;

  generateEmbedding(text: string): Promise<number[]>;

  generateEmbeddings(texts: string[]): Promise<number[][]>;
}

export function createLLMProvider(provider?: string): LLMProvider {
  const selected = (
    provider ?? process.env['LLM_PROVIDER'] ?? 'bedrock'
  ).toLowerCase();

  switch (selected) {
    case 'bedrock': {
      const { BedrockProvider } = require('./bedrock') as typeof import('./bedrock');
      return new BedrockProvider();
    }
    case 'openai': {
      const { OpenAIProvider } = require('./openai') as typeof import('./openai');
      return new OpenAIProvider();
    }
    default:
      throw new Error(
        `Unknown LLM provider "${selected}". Supported values: bedrock, openai`,
      );
  }
}
