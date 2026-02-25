import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Module from 'module';

class FakeBedrockProvider {
  generateCompletion = vi.fn();
  generateEmbedding = vi.fn();
  generateEmbeddings = vi.fn();
}

class FakeOpenAIProvider {
  generateCompletion = vi.fn();
  generateEmbedding = vi.fn();
  generateEmbeddings = vi.fn();
}

const originalRequire = Module.prototype.require;

beforeEach(() => {
  // @ts-expect-error -- patching require for test purposes
  Module.prototype.require = function (id: string) {
    if (typeof id === 'string' && id.endsWith('/bedrock')) {
      return { BedrockProvider: FakeBedrockProvider };
    }
    if (typeof id === 'string' && id.endsWith('/openai')) {
      return { OpenAIProvider: FakeOpenAIProvider };
    }
    return originalRequire.apply(this, [id]);
  };
});

afterEach(() => {
  Module.prototype.require = originalRequire;
});

import { createLLMProvider } from '../provider.js';

describe('createLLMProvider', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it('creates a BedrockProvider when "bedrock" is passed', () => {
    const provider = createLLMProvider('bedrock');
    expect(provider).toBeInstanceOf(FakeBedrockProvider);
  });

  it('creates an OpenAIProvider when "openai" is passed', () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    const provider = createLLMProvider('openai');
    expect(provider).toBeInstanceOf(FakeOpenAIProvider);
  });

  it('throws an error for an unknown provider', () => {
    expect(() => createLLMProvider('gemini')).toThrow(
      /Unknown LLM provider "gemini"/,
    );
  });

  it('defaults to bedrock when no provider arg and no env var set', () => {
    delete process.env['LLM_PROVIDER'];
    const provider = createLLMProvider();
    expect(provider).toBeInstanceOf(FakeBedrockProvider);
  });

  it('reads LLM_PROVIDER env var when no argument is given', () => {
    vi.stubEnv('LLM_PROVIDER', 'openai');
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    const provider = createLLMProvider();
    expect(provider).toBeInstanceOf(FakeOpenAIProvider);
  });
});
