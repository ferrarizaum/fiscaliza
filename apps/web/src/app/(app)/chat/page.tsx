'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useRef, Suspense } from 'react';
import { Sidebar } from '@/components/layout/sidebar';
import { MessageBubble } from '@/components/chat/message-bubble';
import { ChatInput } from '@/components/chat/chat-input';
import { LegalDisclaimer } from '@/components/legal-disclaimer';
import { Spinner } from '@/components/ui/spinner';
import { useChat } from '@/hooks/use-chat';
import { Scale } from 'lucide-react';

function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const conversationId = searchParams.get('id');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    isLoading,
    sendMessage,
    conversations,
    loadConversation,
    createNewConversation,
  } = useChat();

  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    }
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (text: string) => {
    await sendMessage(text, conversationId ?? undefined);
  };

  const handleSelectConversation = (id: string) => {
    router.push(`/chat?id=${id}`);
  };

  const handleNewConversation = () => {
    createNewConversation();
    router.push('/chat');
  };

  return (
    <div className="flex h-[calc(100vh-65px)]">
      <Sidebar
        conversations={conversations}
        activeId={conversationId ?? undefined}
        onSelect={handleSelectConversation}
        onNew={handleNewConversation}
      />

      <div className="flex flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Scale className="mb-4 h-16 w-16 text-muted-foreground/30" />
              <h2 className="mb-2 text-2xl font-semibold text-foreground">
                Assistente Tributário
              </h2>
              <p className="mb-6 max-w-md text-muted-foreground">
                Faça perguntas sobre legislação tributária brasileira. O sistema buscará nos
                documentos legais disponíveis e citará as fontes.
              </p>
              <div className="max-w-lg">
                <LegalDisclaimer />
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  role={msg.role}
                  content={msg.content}
                  sources={msg.sources}
                />
              ))}
              {isLoading && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Spinner size="sm" />
                  <span className="text-sm">Analisando documentos...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="border-t border-border bg-background p-4">
          <div className="mx-auto max-w-3xl">
            <ChatInput onSend={handleSend} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-65px)] items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
