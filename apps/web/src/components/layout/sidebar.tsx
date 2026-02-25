'use client';

import * as React from 'react';
import { Plus, MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface ConversationItem {
  id: string;
  title?: string;
  updatedAt: Date | string;
}

interface SidebarProps {
  conversations: ConversationItem[];
  activeId?: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}

function relativeDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true, locale: ptBR });
}

function Sidebar({ conversations, activeId, onSelect, onNew }: SidebarProps) {
  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-card">
      <div className="p-3">
        <Button onClick={onNew} className="w-full gap-2" size="sm">
          <Plus className="h-4 w-4" />
          Nova Conversa
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Nenhuma conversa ainda
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5 px-2">
            {conversations.map((conv) => (
              <li key={conv.id}>
                <button
                  onClick={() => onSelect(conv.id)}
                  className={cn(
                    'flex w-full items-start gap-2 rounded-[var(--radius)] px-3 py-2 text-left text-sm transition-colors hover:bg-accent',
                    activeId === conv.id &&
                      'bg-accent text-accent-foreground font-medium'
                  )}
                >
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{conv.title ?? 'Nova conversa'}</p>
                    <p className="text-xs text-muted-foreground">
                      {relativeDate(conv.updatedAt)}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

export { Sidebar };
export type { SidebarProps, ConversationItem };
