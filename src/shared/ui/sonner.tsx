'use client';

import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      richColors
      toastOptions={{
        classNames: {
          toast: 'rounded-xl border border-slate-200 shadow-lg text-xs font-medium',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
