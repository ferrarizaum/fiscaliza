'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { useProfile } from '@/hooks/use-profile';
import { api } from '@/lib/api';
import { IS_MOCK_MODE } from '@/lib/mock-mode';
import { MOCK_AUDIT_LOGS } from '@/lib/mock-data';
import { useRouter } from 'next/navigation';

interface AuditLogEntry {
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  action: string;
  queryText: string | null;
  sourcesCited: any;
  ipAddress: string | null;
  timestamp: string;
}

export default function AuditPage() {
  const { profile, isLoading: profileLoading } = useProfile();
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (profile && profile.role !== 'admin') {
      router.push('/chat');
    }
  }, [profile, router]);

  useEffect(() => {
    async function fetchLogs() {
      if (IS_MOCK_MODE) {
        setLogs(MOCK_AUDIT_LOGS);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await api<{ auditLogs: AuditLogEntry[] }>('/audit', {
          params: { page: String(page), limit: '25' },
        });
        setLogs(data.auditLogs);
      } catch {
        setLogs([]);
      } finally {
        setLoading(false);
      }
    }
    if (profile?.role === 'admin') {
      fetchLogs();
    }
  }, [page, profile]);

  if (profileLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (profile?.role !== 'admin') return null;

  const ACTION_LABELS: Record<string, string> = {
    chat_query: 'Consulta IA',
    document_created: 'Documento criado',
    document_deleted: 'Documento excluído',
    profile_updated: 'Perfil atualizado',
    profile_deletion_requested: 'Exclusão de conta',
    consent_given: 'Consentimento dado',
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="mb-8 text-3xl font-bold text-foreground">Logs de Auditoria</h1>

      <Card>
        <CardHeader>
          <CardTitle>Registro de Atividades</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner size="lg" />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum registro encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-3 font-medium text-muted-foreground">Data/Hora</th>
                    <th className="pb-3 font-medium text-muted-foreground">Usuário</th>
                    <th className="pb-3 font-medium text-muted-foreground">Ação</th>
                    <th className="pb-3 font-medium text-muted-foreground">Detalhes</th>
                    <th className="pb-3 font-medium text-muted-foreground">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{log.userName ?? '—'}</div>
                        <div className="text-xs text-muted-foreground">{log.userEmail}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline">
                          {ACTION_LABELS[log.action] ?? log.action}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 max-w-xs truncate">
                        {log.queryText ?? '—'}
                      </td>
                      <td className="py-3 text-muted-foreground">{log.ipAddress ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">Página {page}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(page + 1)}
              disabled={logs.length < 25}
            >
              Próxima
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
