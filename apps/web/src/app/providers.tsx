'use client';

import { useEffect } from 'react';
import { IS_MOCK_MODE } from '@/lib/mock-mode';

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!IS_MOCK_MODE) {
      import('@/lib/auth').then(({ configureAmplify }) => configureAmplify());
    }
  }, []);

  return <>{children}</>;
}
