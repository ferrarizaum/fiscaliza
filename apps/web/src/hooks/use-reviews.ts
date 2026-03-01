'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api';
import { IS_MOCK_MODE } from '@/lib/mock-mode';
import { MOCK_REVIEWS } from '@/lib/mock-data';

export interface ReviewRecord {
  id: string;
  userId: string;
  originalFileName: string;
  originalS3Key: string;
  correctedS3Key?: string;
  status: string;
  reviewReport?: ReviewReportData;
  errorMessage?: string;
  pageCount?: number;
  createdAt: string;
  completedAt?: string;
}

export interface ReviewReportData {
  summary: string;
  correctedFullText: string;
  totalIssues: number;
  issues: Array<{
    type: string;
    severity: string;
    description: string;
    original: string;
    corrected: string;
    page?: number;
  }>;
  legalReferences: Array<{
    documentTitle: string;
    lawNumber?: string;
    excerpt: string;
  }>;
}

interface ReviewListResponse {
  reviews: ReviewRecord[];
  page: number;
  limit: number;
}

interface CreateReviewResponse {
  review: ReviewRecord;
  s3Key: string;
}

interface UploadUrlResponse {
  uploadUrl: string;
  expiresIn: number;
}

interface DownloadUrlResponse {
  downloadUrl: string;
  expiresIn: number;
  fileName: string;
}

interface UseReviewsReturn {
  reviews: ReviewRecord[];
  isLoading: boolean;
  error: Error | null;
  uploadForReview: (file: File) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  getReview: (id: string) => Promise<ReviewRecord>;
  downloadCorrected: (id: string) => Promise<void>;
  refetch: () => Promise<void>;
  page: number;
  setPage: (page: number) => void;
}

const POLL_INTERVAL = 5000;
const ACTIVE_STATUSES = new Set(['uploading', 'extracting', 'reviewing', 'generating_pdf']);

export function useReviews(): UseReviewsReturn {
  const [reviews, setReviews] = useState<ReviewRecord[]>(
    IS_MOCK_MODE ? (MOCK_REVIEWS as ReviewRecord[]) : [],
  );
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(!IS_MOCK_MODE);
  const [error, setError] = useState<Error | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchReviews = useCallback(async () => {
    if (IS_MOCK_MODE) {
      setReviews(MOCK_REVIEWS as ReviewRecord[]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await api<ReviewListResponse>('/reviews', {
        params: { page: String(page), limit: '20' },
      });
      setReviews(data.reviews);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch reviews'));
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!IS_MOCK_MODE) {
      fetchReviews();
    }
  }, [fetchReviews]);

  useEffect(() => {
    const hasActive = reviews.some((r) => ACTIVE_STATUSES.has(r.status));

    if (hasActive && !IS_MOCK_MODE) {
      pollRef.current = setInterval(() => {
        fetchReviews();
      }, POLL_INTERVAL);
    }

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [reviews, fetchReviews]);

  const uploadForReview = useCallback(
    async (file: File) => {
      if (IS_MOCK_MODE) {
        const newReview: ReviewRecord = {
          id: crypto.randomUUID(),
          userId: 'mock-user-001',
          originalFileName: file.name,
          originalS3Key: `review-uploads/${Date.now()}-${file.name}`,
          status: 'extracting',
          createdAt: new Date().toISOString(),
        };
        setReviews((prev) => [newReview, ...prev]);
        return;
      }

      setError(null);
      try {
        const { s3Key } = await api<CreateReviewResponse>('/reviews', {
          method: 'POST',
          body: { originalFileName: file.name },
        });

        const { uploadUrl } = await api<UploadUrlResponse>('/reviews/upload', {
          method: 'POST',
          body: { s3Key },
        });

        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/pdf' },
          body: file,
        });

        await fetchReviews();
      } catch (err) {
        const uploadError = err instanceof Error ? err : new Error('Failed to upload for review');
        setError(uploadError);
        throw uploadError;
      }
    },
    [fetchReviews],
  );

  const deleteReview = useCallback(
    async (id: string) => {
      if (IS_MOCK_MODE) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        return;
      }

      setError(null);
      try {
        await api<void>(`/reviews/${id}`, { method: 'DELETE' });
        await fetchReviews();
      } catch (err) {
        const deleteError = err instanceof Error ? err : new Error('Failed to delete review');
        setError(deleteError);
        throw deleteError;
      }
    },
    [fetchReviews],
  );

  const getReview = useCallback(async (id: string): Promise<ReviewRecord> => {
    if (IS_MOCK_MODE) {
      const found = (MOCK_REVIEWS as ReviewRecord[]).find((r) => r.id === id);
      if (!found) throw new Error('Review not found');
      return found;
    }

    const data = await api<{ review: ReviewRecord }>(`/reviews/${id}`);
    return data.review;
  }, []);

  const downloadCorrected = useCallback(async (id: string) => {
    if (IS_MOCK_MODE) return;

    const data = await api<DownloadUrlResponse>(`/reviews/${id}/download`);
    const link = document.createElement('a');
    link.href = data.downloadUrl;
    link.download = data.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return {
    reviews,
    isLoading,
    error,
    uploadForReview,
    deleteReview,
    getReview,
    downloadCorrected,
    refetch: fetchReviews,
    page,
    setPage,
  };
}
