'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { IS_MOCK_MODE } from '@/lib/mock-mode';
import { MOCK_PROFILE } from '@/lib/mock-data';

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: string;
  city: string;
  state: string;
  department: string;
  consentGiven: boolean;
  createdAt: string;
}

interface UseProfileReturn {
  profile: Profile | null;
  isLoading: boolean;
  error: Error | null;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
  refetch: () => Promise<void>;
}

export function useProfile(): UseProfileReturn {
  const [profile, setProfile] = useState<Profile | null>(IS_MOCK_MODE ? MOCK_PROFILE : null);
  const [isLoading, setIsLoading] = useState(!IS_MOCK_MODE);
  const [error, setError] = useState<Error | null>(null);

  const fetchProfile = useCallback(async () => {
    if (IS_MOCK_MODE) {
      setProfile(MOCK_PROFILE);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await api<{ user: Profile }>('/profile');
      setProfile(data.user);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch profile'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!IS_MOCK_MODE) {
      fetchProfile();
    }
  }, [fetchProfile]);

  const updateProfile = useCallback(async (data: Partial<Profile>) => {
    if (IS_MOCK_MODE) {
      setProfile((prev) => (prev ? { ...prev, ...data } : prev));
      return;
    }
    setError(null);
    try {
      const updated = await api<{ user: Profile }>('/profile', {
        method: 'PUT',
        body: data,
      });
      setProfile(updated.user);
    } catch (err) {
      const updateError = err instanceof Error ? err : new Error('Failed to update profile');
      setError(updateError);
      throw updateError;
    }
  }, []);

  return { profile, isLoading, error, updateProfile, refetch: fetchProfile };
}
