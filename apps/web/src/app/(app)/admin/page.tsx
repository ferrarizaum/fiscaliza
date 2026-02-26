'use client';

import { useState, useEffect } from 'react';
import { BarChart3, FileText, Users, MessageSquare, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useProfile } from '@/hooks/use-profile';
import { useDocuments } from '@/hooks/use-documents';
import { api } from '@/lib/api';
import { IS_MOCK_MODE } from '@/lib/mock-mode';
import { MOCK_AUDIT_LOGS } from '@/lib/mock-data';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface AuditLogEntry {
  id: string;
  userName: string | null;
  userEmail: string | null;
  action: string;
  queryText: string | null;
  ipAddress: string | null;
  timestamp: string;
}

export default function AdminPage() {
  const { profile, isLoading: profileLoading } = useProfile();
  const { documents } = useDocuments();
  const router = useRouter();
  const [recentLogs, setRecentLogs] = useState<AuditLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  useEffect(() => {
    if (profile && profile.role !== 'admin') {
      router.push('/chat');
    }
  }, [profile, router]);

  useEffect(() => {
    async function fetchLogs() {
      if (IS_MOCK_MODE) {
        setRecentLogs(MOCK_AUDIT_LOGS);
        setLogsLoading(false);
        return;
      }
      try {
        const data = await api<{ auditLogs: AuditLogEntry[] }>('/audit', {
          params: { page: '1', limit: '10' },
        });
        setRecentLogs(data.auditLogs);
      } catch {
        /* admin may not have access yet */
      } finally {
        setLogsLoading(false);
      }
    }
    fetchLogs();
  }, []);

  if (profileLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (profile?.role !== 'admin') return null;

  const readyDocs = documents.filter((d: any) => d.status === 'ready').length;
  const processingDocs = documents.filter((d: any) => d.status === 'processing').length;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="mb-8 text-3xl font-bold text-foreground">Painel Administrativo</h1>

      <div className="mb-8 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Documentos Ativos</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{readyDocs}</div>
            {processingDocs > 0 && (
              <p className="text-xs text-muted-foreground">{processingDocs} em processamento</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Logs Recentes</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentLogs.length}</div>
            <p className="text-xs text-muted-foreground">últimas ações registradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ações Rápidas</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/documents">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <FileText className="mr-2 h-4 w-4" />
                Gerenciar Documentos
              </Button>
            </Link>
            <Link href="/audit">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <BarChart3 className="mr-2 h-4 w-4" />
                Ver Logs de Auditoria
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Atividade Recente</CardTitle>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <Spinner />
          ) : recentLogs.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma atividade registrada.</p>
          ) : (
            <div className="space-y-3">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between border-b border-border pb-3 last:border-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {log.action}
                      </Badge>
                      <span className="text-sm font-medium">{log.userName ?? log.userEmail ?? 'Usuário'}</span>
                    </div>
                    {log.queryText && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                        {log.queryText}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.timestamp).toLocaleString('pt-BR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
