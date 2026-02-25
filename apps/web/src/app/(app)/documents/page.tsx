'use client';

import { useState } from 'react';
import { FileText, Upload, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { useDocuments } from '@/hooks/use-documents';
import { useProfile } from '@/hooks/use-profile';
import { BRAZILIAN_STATES } from '@fiscaliza/core';

const SCOPE_LABELS: Record<string, string> = {
  federal: 'Federal',
  state: 'Estadual',
  municipal: 'Municipal',
};

export default function DocumentsPage() {
  const { documents, isLoading, page, setPage, uploadDocument, deleteDocument } = useDocuments();
  const { profile } = useProfile();
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scopeLevel, setScopeLevel] = useState<'federal' | 'state' | 'municipal'>('federal');
  const [scopeState, setScopeState] = useState('');
  const [scopeCity, setScopeCity] = useState('');
  const [lawNumber, setLawNumber] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const isAdmin = profile?.role === 'admin';

  const handleUpload = async () => {
    if (!file || !title) return;
    setUploading(true);
    try {
      await uploadDocument(
        {
          title,
          description: description || undefined,
          scopeLevel,
          scopeState: scopeLevel !== 'federal' ? scopeState : undefined,
          scopeCity: scopeLevel === 'municipal' ? scopeCity : undefined,
          lawNumber: lawNumber || undefined,
        },
        file,
      );
      setShowUpload(false);
      resetForm();
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setScopeLevel('federal');
    setScopeState('');
    setScopeCity('');
    setLawNumber('');
    setFile(null);
  };

  const handleDelete = async (id: string, docTitle: string) => {
    if (confirm(`Tem certeza que deseja excluir "${docTitle}"?`)) {
      await deleteDocument(id);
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
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Documentos Legais</h1>
          <p className="mt-1 text-muted-foreground">
            Base de legislação tributária disponível para consulta
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowUpload(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Enviar Documento
          </Button>
        )}
      </div>

      {documents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileText className="mb-4 h-16 w-16 text-muted-foreground/30" />
            <p className="text-lg text-muted-foreground">Nenhum documento encontrado</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {documents.map((doc: any) => (
            <Card key={doc.id}>
              <CardContent className="flex items-start justify-between p-6">
                <div className="flex-1">
                  <div className="mb-2 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-semibold">{doc.title}</h3>
                    <Badge
                      variant={doc.status === 'ready' ? 'default' : doc.status === 'processing' ? 'secondary' : 'destructive'}
                    >
                      {doc.status === 'ready' ? 'Pronto' : doc.status === 'processing' ? 'Processando' : 'Erro'}
                    </Badge>
                  </div>
                  {doc.description && (
                    <p className="mb-2 text-sm text-muted-foreground">{doc.description}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{SCOPE_LABELS[doc.scopeLevel] ?? doc.scopeLevel}</Badge>
                    {doc.scopeState && <Badge variant="outline">{doc.scopeState}</Badge>}
                    {doc.scopeCity && <Badge variant="outline">{doc.scopeCity}</Badge>}
                    {doc.lawNumber && <Badge variant="secondary">{doc.lawNumber}</Badge>}
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(doc.id, doc.title)}
                    className="text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}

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
              disabled={documents.length < 20}
            >
              Próxima
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={showUpload} onClose={() => setShowUpload(false)} title="Enviar Documento Legal">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Título *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Lei Complementar 116/2003" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Descrição</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descrição do documento..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Esfera *</label>
              <Select value={scopeLevel} onChange={(e) => setScopeLevel(e.target.value as any)}>
                <option value="federal">Federal</option>
                <option value="state">Estadual</option>
                <option value="municipal">Municipal</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Número da Lei</label>
              <Input value={lawNumber} onChange={(e) => setLawNumber(e.target.value)} placeholder="Ex: LC 116/2003" />
            </div>
          </div>
          {scopeLevel !== 'federal' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Estado</label>
                <Select value={scopeState} onChange={(e) => setScopeState(e.target.value)}>
                  <option value="">Selecione...</option>
                  {BRAZILIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
              {scopeLevel === 'municipal' && (
                <div>
                  <label className="mb-1 block text-sm font-medium">Município</label>
                  <Input value={scopeCity} onChange={(e) => setScopeCity(e.target.value)} placeholder="Nome do município" />
                </div>
              )}
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">Arquivo PDF *</label>
            <Input
              type="file"
              accept=".pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowUpload(false)}>
              Cancelar
            </Button>
            <Button onClick={handleUpload} disabled={!file || !title || uploading}>
              {uploading ? <Spinner size="sm" /> : <Upload className="mr-2 h-4 w-4" />}
              {uploading ? 'Enviando...' : 'Enviar'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
