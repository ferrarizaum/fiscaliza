'use client';

import { useEffect } from 'react';
import { configureAmplify } from '@/lib/auth';

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    configureAmplify();
  }, []);

  return <>{children}</>;
}
