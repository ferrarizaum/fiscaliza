'use client';

import { useState, useEffect, useCallback } from 'react';

export interface AuthUser {
  userId: string;
  username: string;
  email?: string;
}

interface UseAuthReturn {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: () => void;
  signOut: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      try {
        const { getCurrentUser, fetchAuthSession } = await import('aws-amplify/auth');
        const currentUser = await getCurrentUser();
        const session = await fetchAuthSession();
        const email = session.tokens?.idToken?.payload?.email as string | undefined;

        if (!cancelled) {
          setUser({
            userId: currentUser.userId,
            username: currentUser.username,
            email,
          });
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadUser();
    return () => { cancelled = true; };
  }, []);

  const handleSignIn = useCallback(() => {
    import('aws-amplify/auth').then(({ signInWithRedirect }) => {
      signInWithRedirect({ provider: { custom: 'Cognito' } });
    });
  }, []);

  const handleSignOut = useCallback(async () => {
    const { signOut: amplifySignOut } = await import('aws-amplify/auth');
    await amplifySignOut();
    setUser(null);
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: user !== null,
    signIn: handleSignIn,
    signOut: handleSignOut,
  };
}
