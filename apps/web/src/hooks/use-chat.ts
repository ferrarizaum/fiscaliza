'use client';

import { useState, useCallback } from 'react';
import { api } from '@/lib/api';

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
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const data = await api<{ conversations: Conversation[] }>('/chat');
      setConversations(data.conversations);
    } catch {
      // Silently fail — conversation list is non-critical
    }
  }, []);

  const loadConversation = useCallback(async (id: string) => {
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
