import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/design';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-none text-xs font-bold tracking-[0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-accent-contrast hover:bg-accent-hover',
        secondary:
          'bg-panel text-ink border border-line-strong hover:border-dim',
        danger:
          'bg-[#f43f5e]/10 text-[#e11d48] dark:text-[#fda4af] border border-[#f43f5e]/35 hover:bg-[#f43f5e]/20',
        ghost: 'text-dim hover:text-ink hover:bg-ink/[0.04]',
      },
      size: {
        sm: 'h-8 px-3 text-[11px]',
        md: 'h-10 px-4 text-xs',
        lg: 'h-[45px] px-5 text-xs',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
