'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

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
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchProfile = useCallback(async () => {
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
    fetchProfile();
  }, [fetchProfile]);

  const updateProfile = useCallback(async (data: Partial<Profile>) => {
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
