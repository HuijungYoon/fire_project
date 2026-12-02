import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#0D6E52] text-white shadow-2xs hover:bg-[#0A5841]',
        destructive: 'bg-destructive text-white shadow-2xs hover:bg-destructive/90',
        outline:
          'border border-[#E6E3DC] bg-white shadow-2xs hover:bg-[#F2EFE9] hover:text-[#141518]',
        secondary: 'bg-[#F2EFE9] text-[#3D4047] shadow-2xs hover:bg-[#E8E4DC]',
        ghost: 'hover:bg-[#F2EFE9] hover:text-[#141518]',
        link: 'text-[#0D6E52] underline-offset-4 hover:underline',
        mintCta:
          'bg-[#0D6E52] text-white font-semibold shadow-xs hover:bg-[#0A5841] active:scale-[0.99]',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md gap-1.5 px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm',
        icon: 'size-8 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
