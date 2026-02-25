'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import type { UploadDocumentInput } from '@fiscaliza/core';

export interface DocumentRecord {
  id: string;
  title: string;
  description?: string;
  s3Key: string;
  scopeLevel: string;
  scopeState?: string;
  scopeCity?: string;
  lawNumber?: string;
  lawDate?: string;
  status: string;
  pageCount?: number;
  createdAt: string;
}

interface DocumentListResponse {
  documents: DocumentRecord[];
  page: number;
  limit: number;
}

interface CreateDocumentResponse {
  document: DocumentRecord;
  s3Key: string;
}

interface UploadUrlResponse {
  uploadUrl: string;
  expiresIn: number;
}

interface UseDocumentsReturn {
  documents: DocumentRecord[];
  isLoading: boolean;
  error: Error | null;
  uploadDocument: (metadata: Omit<UploadDocumentInput, 'lawDate'>, file: File) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  refetch: () => Promise<void>;
  page: number;
  setPage: (page: number) => void;
}

export function useDocuments(): UseDocumentsReturn {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api<DocumentListResponse>('/documents', {
        params: { page: String(page), limit: '20' },
      });
      setDocuments(data.documents);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch documents'));
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const uploadDocument = useCallback(
    async (metadata: Omit<UploadDocumentInput, 'lawDate'>, file: File) => {
      setError(null);
      try {
        const { s3Key } = await api<CreateDocumentResponse>('/documents', {
          method: 'POST',
          body: metadata,
        });

        const { uploadUrl } = await api<UploadUrlResponse>('/documents/upload', {
          method: 'POST',
          body: { s3Key },
        });

        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/pdf' },
          body: file,
        });

        await fetchDocuments();
      } catch (err) {
        const uploadError = err instanceof Error ? err : new Error('Failed to upload document');
        setError(uploadError);
        throw uploadError;
      }
    },
    [fetchDocuments],
  );

  const deleteDocument = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await api<void>(`/documents/${id}`, { method: 'DELETE' });
        await fetchDocuments();
      } catch (err) {
        const deleteError = err instanceof Error ? err : new Error('Failed to delete document');
        setError(deleteError);
        throw deleteError;
      }
    },
    [fetchDocuments],
  );

  return {
    documents,
    isLoading,
    error,
    uploadDocument,
    deleteDocument,
    refetch: fetchDocuments,
    page,
    setPage,
  };
}
