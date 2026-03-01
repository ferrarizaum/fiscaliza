'use client';

import { useState, useRef, useCallback } from 'react';
import {
  FileSearch,
  Upload,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Download,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  FileText,
  Clock,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { useReviews, type ReviewRecord, type ReviewReportData } from '@/hooks/use-reviews';

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  uploading: { label: 'Enviando', variant: 'outline' },
  extracting: { label: 'Extraindo texto', variant: 'secondary' },
  reviewing: { label: 'Revisando', variant: 'secondary' },
  generating_pdf: { label: 'Gerando PDF', variant: 'secondary' },
  completed: { label: 'Concluído', variant: 'default' },
  error: { label: 'Erro', variant: 'destructive' },
};

const SEVERITY_CONFIG: Record<string, { icon: typeof AlertTriangle; color: string; label: string }> = {
  error: { icon: AlertTriangle, color: 'text-red-500', label: 'Erro' },
  warning: { icon: AlertTriangle, color: 'text-amber-500', label: 'Aviso' },
  info: { icon: Info, color: 'text-blue-500', label: 'Info' },
};

const TYPE_LABELS: Record<string, string> = {
  grammar: 'Gramática',
  formatting: 'Formatação',
  consistency: 'Consistência',
  legal_reference: 'Referência Legal',
  compliance: 'Conformidade',
};

function isProcessing(status: string): boolean {
  return ['uploading', 'extracting', 'reviewing', 'generating_pdf'].includes(status);
}

export default function ReviewsPage() {
  const { reviews, isLoading, uploadForReview, deleteReview, downloadCorrected, page, setPage } = useReviews();
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ReviewRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        alert('Por favor, envie apenas arquivos PDF.');
        return;
      }
      setUploading(true);
      try {
        await uploadForReview(file);
      } catch {
        alert('Falha ao enviar o documento para revisão.');
      } finally {
        setUploading(false);
      }
    },
    [uploadForReview],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleDelete = async (id: string, fileName: string) => {
    if (confirm(`Tem certeza que deseja excluir a revisão de "${fileName}"?`)) {
      await deleteReview(id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Revisão de Documentos</h1>
        <p className="mt-1 text-muted-foreground">
          Envie um documento PDF para revisão automática com IA
        </p>
      </div>

      {/* Upload area */}
      <Card className="mb-8">
        <CardContent className="p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors ${
              dragging
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50'
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="mb-3 h-10 w-10 animate-spin text-primary" />
                <p className="text-sm font-medium text-muted-foreground">Enviando documento...</p>
              </>
            ) : (
              <>
                <Upload className="mb-3 h-10 w-10 text-muted-foreground/50" />
                <p className="mb-1 text-sm font-medium text-foreground">
                  Arraste um arquivo PDF aqui ou
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Selecione um arquivo
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">
                  Apenas arquivos PDF, até 50 MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                    e.target.value = '';
                  }}
                />
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Reviews list */}
      {reviews.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileSearch className="mb-4 h-16 w-16 text-muted-foreground/30" />
            <p className="text-lg text-muted-foreground">Nenhuma revisão encontrada</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Envie um documento PDF acima para começar
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const statusCfg = STATUS_CONFIG[review.status] ?? STATUS_CONFIG.error;
            return (
              <Card key={review.id}>
                <CardContent className="flex items-start justify-between p-6">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => setSelectedReview(review)}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      <h3 className="text-lg font-semibold">{review.originalFileName}</h3>
                      <Badge variant={statusCfg.variant}>
                        {isProcessing(review.status) && (
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        )}
                        {statusCfg.label}
                      </Badge>
                    </div>
                    {review.reviewReport && (
                      <p className="mb-2 text-sm text-muted-foreground">
                        {review.reviewReport.totalIssues} problema{review.reviewReport.totalIssues !== 1 ? 's' : ''} encontrado{review.reviewReport.totalIssues !== 1 ? 's' : ''}
                      </p>
                    )}
                    {review.errorMessage && (
                      <p className="mb-2 text-sm text-destructive">{review.errorMessage}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(review.createdAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {review.pageCount && (
                        <span>{review.pageCount} página{review.pageCount !== 1 ? 's' : ''}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {review.status === 'completed' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => downloadCorrected(review.id)}
                        title="Baixar PDF corrigido"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(review.id, review.originalFileName)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          <div className="flex items-center justify-center gap-4 pt-4">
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
              disabled={reviews.length < 20}
            >
              Próxima
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Review detail dialog */}
      <Dialog
        open={!!selectedReview}
        onClose={() => setSelectedReview(null)}
        title={selectedReview?.originalFileName ?? 'Detalhes da Revisão'}
        className="max-w-2xl max-h-[85vh] overflow-y-auto"
      >
        {selectedReview && <ReviewDetail review={selectedReview} onDownload={downloadCorrected} />}
      </Dialog>
    </div>
  );
}

function ReviewDetail({ review, onDownload }: { review: ReviewRecord; onDownload: (id: string) => void }) {
  if (isProcessing(review.status)) {
    const statusCfg = STATUS_CONFIG[review.status];
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium">{statusCfg?.label ?? 'Processando'}...</p>
        <p className="mt-1 text-xs text-muted-foreground">
          A revisão está em andamento. Esta janela será atualizada automaticamente.
        </p>
      </div>
    );
  }

  if (review.status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <AlertTriangle className="mb-3 h-8 w-8 text-destructive" />
        <p className="text-sm font-medium text-destructive">Erro na revisão</p>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          {review.errorMessage ?? 'Ocorreu um erro inesperado.'}
        </p>
      </div>
    );
  }

  const report = review.reviewReport;
  if (!report) {
    return <p className="py-4 text-center text-sm text-muted-foreground">Nenhum relatório disponível.</p>;
  }

  const issuesByType = report.issues.reduce(
    (acc, issue) => {
      const key = issue.type;
      if (!acc[key]) acc[key] = [];
      acc[key].push(issue);
      return acc;
    },
    {} as Record<string, typeof report.issues>,
  );

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="rounded-lg bg-muted/50 p-4">
        <div className="mb-2 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-primary" />
          <h4 className="font-semibold">Resumo</h4>
        </div>
        <p className="text-sm text-muted-foreground">{report.summary}</p>
        <div className="mt-3 flex items-center gap-4">
          <Badge variant="outline">{report.totalIssues} problema{report.totalIssues !== 1 ? 's' : ''}</Badge>
          {review.pageCount && <Badge variant="outline">{review.pageCount} página{review.pageCount !== 1 ? 's' : ''}</Badge>}
        </div>
      </div>

      {/* Issues by type */}
      {Object.entries(issuesByType).map(([type, issues]) => (
        <div key={type}>
          <h4 className="mb-3 text-sm font-semibold text-foreground">
            {TYPE_LABELS[type] ?? type} ({issues.length})
          </h4>
          <div className="space-y-2">
            {issues.map((issue, idx) => {
              const sevCfg = SEVERITY_CONFIG[issue.severity] ?? SEVERITY_CONFIG.info;
              const SevIcon = sevCfg.icon;
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-border p-3"
                >
                  <div className="mb-1 flex items-center gap-2">
                    <SevIcon className={`h-4 w-4 ${sevCfg.color}`} />
                    <span className="text-xs font-medium">{sevCfg.label}</span>
                    {issue.page && (
                      <span className="text-xs text-muted-foreground">Pág. {issue.page}</span>
                    )}
                  </div>
                  <p className="mb-2 text-sm">{issue.description}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded bg-red-50 p-2 dark:bg-red-950/30">
                      <span className="mb-1 block font-medium text-red-700 dark:text-red-400">Original</span>
                      <span className="text-red-600 dark:text-red-300">{issue.original}</span>
                    </div>
                    <div className="rounded bg-green-50 p-2 dark:bg-green-950/30">
                      <span className="mb-1 block font-medium text-green-700 dark:text-green-400">Corrigido</span>
                      <span className="text-green-600 dark:text-green-300">{issue.corrected}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Legal references */}
      {report.legalReferences.length > 0 && (
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">
            Referências Legislativas ({report.legalReferences.length})
          </h4>
          <div className="space-y-2">
            {report.legalReferences.map((ref, idx) => (
              <div key={idx} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">{ref.documentTitle}</span>
                  {ref.lawNumber && (
                    <Badge variant="secondary" className="text-xs">{ref.lawNumber}</Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{ref.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Download button */}
      {review.status === 'completed' && (
        <div className="flex justify-end pt-2">
          <Button onClick={() => onDownload(review.id)}>
            <Download className="mr-2 h-4 w-4" />
            Baixar PDF Corrigido
          </Button>
        </div>
      )}
    </div>
  );
}
