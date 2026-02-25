'use client';

import * as React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { LEGAL_DISCLAIMER } from '@fiscaliza/core';

const STORAGE_KEY = 'fiscaliza-disclaimer-dismissed';

function LegalDisclaimer() {
  const [dismissed, setDismissed] = React.useState(true);

  React.useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== 'true') setDismissed(false);
  }, []);

  function handleDismiss() {
    localStorage.setItem(STORAGE_KEY, 'true');
    setDismissed(true);
  }

  if (dismissed) return null;

  return (
    <div
      role="alert"
      className="relative flex items-start gap-3 border-b border-amber-300/50 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <p className="flex-1">{LEGAL_DISCLAIMER}</p>
      <button
        onClick={handleDismiss}
        className="shrink-0 rounded p-1 text-amber-700 hover:bg-amber-200/60 dark:text-amber-300 dark:hover:bg-amber-800/40 transition-colors"
        aria-label="Dispensar aviso"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export { LegalDisclaimer };
