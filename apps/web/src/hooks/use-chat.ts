'use client';

import { useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { IS_MOCK_MODE } from '@/lib/mock-mode';
import {
  MOCK_CONVERSATIONS,
  MOCK_MESSAGES,
  generateMockResponse,
} from '@/lib/mock-data';

export interface Source {
  documentId: string;
  documentTitle: string;
  chunkId: string;
  lawNumber?: string;
  article?: string;
  paragraph?: string;
  excerpt: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  createdAt: string;
}

export interface Conversation {
  id: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatResponse {
  message: Message;
  conversationId: string;
}

interface ConversationDetail {
  id: string;
  messages: Message[];
}

interface UseChatReturn {
  messages: Message[];
  isLoading: boolean;
  conversations: Conversation[];
  sendMessage: (text: string, conversationId?: string) => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  createNewConversation: () => void;
}

export function useChat(): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>(
    IS_MOCK_MODE ? MOCK_CONVERSATIONS : [],
  );
  const [isLoading, setIsLoading] = useState(false);

  const loadConversations = useCallback(async () => {
    if (IS_MOCK_MODE) {
      setConversations(MOCK_CONVERSATIONS);
      return;
    }
    try {
      const data = await api<{ conversations: Conversation[] }>('/chat');
      setConversations(data.conversations);
    } catch {
      // Silently fail — conversation list is non-critical
    }
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    if (IS_MOCK_MODE) {
      setMessages(MOCK_MESSAGES);
      return;
    }
    setIsLoading(true);
    try {
      const data = await api<ConversationDetail>(`/chat/${id}`);
      setMessages(data.messages);
    } catch {
      setMessages([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const sendMessage = useCallback(async (text: string, conversationId?: string) => {
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    if (IS_MOCK_MODE) {
      await new Promise((r) => setTimeout(r, 1200));
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: generateMockResponse(text),
        sources: [
          {
            documentId: 'doc-002',
            documentTitle: 'Código Tributário Nacional - CTN',
            chunkId: 'chunk-mock',
            lawNumber: 'Lei 5.172/1966',
            article: 'Art. 6º',
            excerpt: 'A atribuição constitucional de competência tributária compreende a competência legislativa plena...',
          },
        ],
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setIsLoading(false);

      const newConv: Conversation = {
        id: conversationId ?? crypto.randomUUID(),
        title: text.slice(0, 60) + (text.length > 60 ? '...' : ''),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setConversations((prev) => [newConv, ...prev.filter((c) => c.id !== newConv.id)]);
      return;
    }

    try {
      const data = await api<ChatResponse>('/chat', {
        method: 'POST',
        body: { message: text, conversationId },
      });

      setMessages((prev) => [...prev, data.message]);
      loadConversations();
    } catch {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [loadConversations]);

  const createNewConversation = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isLoading,
    conversations,
    sendMessage,
    loadConversation,
    createNewConversation,
  };
}
