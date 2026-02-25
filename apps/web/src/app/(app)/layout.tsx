'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Header } from '@/components/layout/header';
import { useAuth } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { Spinner } from '@/components/ui/spinner';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading: authLoading, user, signIn, signOut } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      signIn();
    }
  }, [authLoading, isAuthenticated, signIn]);

  if (authLoading || profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        user={
          profile
            ? { name: profile.name, email: profile.email, role: profile.role }
            : user
              ? { name: user.username, email: user.email ?? '', role: 'employee' }
              : null
        }
        onSignOut={signOut}
      />
      <main className="flex-1">{children}</main>
    </div>
  );
}
