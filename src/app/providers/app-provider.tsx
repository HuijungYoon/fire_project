'use client';

import type { ReactNode } from 'react';
import { Toaster, TooltipProvider } from '@/shared/ui';
import { AnalyticsProvider } from './analytics-provider';
import { QueryProvider } from './query-provider';

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <TooltipProvider delayDuration={180}>
        <AnalyticsProvider />
        {children}
        <Toaster />
      </TooltipProvider>
    </QueryProvider>
  );
}
