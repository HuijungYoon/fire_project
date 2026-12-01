import * as React from 'react';
import { cn } from '@/shared/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground placeholder:text-slate-400 selection:bg-emerald-100 selection:text-emerald-900 border-slate-200 flex h-9 w-full min-w-0 rounded-lg border bg-white px-3 py-1 text-sm shadow-2xs transition-[color,box-shadow] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20 focus-visible:ring-3',
        className
      )}
      {...props}
    />
  );
}

export { Input };
