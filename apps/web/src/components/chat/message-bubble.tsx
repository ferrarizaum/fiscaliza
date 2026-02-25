'use client';

import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CitedSource, MessageRole } from '@fiscaliza/core';

interface MessageBubbleProps {
  role: MessageRole;
  content: string;
  sources?: CitedSource[];
}

function MessageBubble({ role, content, sources }: MessageBubbleProps) {
  const [sourcesOpen, setSourcesOpen] = React.useState(false);
  const isUser = role === 'user';
  const hasSources = !isUser && sources && sources.length > 0;

  return (
    <div
      className={cn('flex w-full', isUser ? 'justify-end' : 'justify-start')}
    >
      <div
        className={cn(
          'max-w-[80%] rounded-2xl px-4 py-3 text-sm',
          isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-card border border-border text-card-foreground'
        )}
      >
        <div className="prose prose-sm max-w-none dark:prose-invert [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>

        {hasSources && (
          <div className="mt-3 border-t border-border/50 pt-2">
            <button
              onClick={() => setSourcesOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {sourcesOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              Fontes citadas ({sources.length})
            </button>

            {sourcesOpen && (
              <ul className="mt-2 flex flex-col gap-2">
                {sources.map((src, idx) => (
                  <li
                    key={`${src.chunkId}-${idx}`}
                    className="rounded-[var(--radius)] bg-muted/50 p-2 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">{src.documentTitle}</span>
                    </div>
                    {(src.lawNumber || src.article) && (
                      <p className="mt-0.5 text-muted-foreground">
                        {[src.lawNumber, src.article, src.paragraph]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    {src.excerpt && (
                      <p className="mt-1 line-clamp-3 text-muted-foreground italic">
                        &ldquo;{src.excerpt}&rdquo;
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export { MessageBubble };
export type { MessageBubbleProps };
