import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/text';

interface Props {
  eyebrow: string;
  title: string;
  actions?: ReactNode;
}

export function ScreenHeader({ eyebrow, title, actions }: Props) {
  return (
    <header className="flex items-end justify-between gap-4 px-6 pt-[calc(env(safe-area-inset-top)+28px)] pb-5">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="truncate text-[34px] leading-tight font-extrabold tracking-[-0.02em]">
          {title}
        </h1>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

/** Round icon-only button; label is what screen readers announce. */
export function IconButton({ label, children, className, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'pressable grid size-12 place-items-center rounded-full bg-surface text-text disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
