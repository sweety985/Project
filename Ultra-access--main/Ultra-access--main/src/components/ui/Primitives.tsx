import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import type { VerificationStatus } from '../../types/platform';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'soft';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'min-h-[40px] px-3.5 py-2 text-xs'
      : size === 'lg'
        ? 'min-h-[48px] px-6 py-3 text-base'
        : 'min-h-[44px] px-4 py-2.5 text-sm';

  const variantClasses =
    variant === 'primary'
      ? 'uap-btn-primary font-semibold'
      : variant === 'secondary'
        ? 'uap-btn-secondary font-medium'
        : variant === 'soft'
          ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] border border-[var(--border-subtle)] hover:opacity-90 font-medium'
          : 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] font-medium border border-transparent';

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padding?: 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  interactive = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  const padClass = padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6 sm:p-7' : 'p-5 sm:p-6';
  return (
    <div
      className={`rounded-2xl ${interactive ? 'uap-card-interactive' : 'uap-card'} ${padClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

interface VerificationLabelProps {
  status: VerificationStatus;
  compact?: boolean;
}

const STATUS_META: Record<
  VerificationStatus,
  { label: string; shortLabel: string; bgVar: string; fgVar: string; borderVar: string }
> = {
  verified: {
    label: 'Verified Record',
    shortLabel: 'Verified',
    bgVar: 'var(--status-verified-bg)',
    fgVar: 'var(--status-verified-fg)',
    borderVar: 'var(--status-verified-border)',
  },
  partial: {
    label: 'Partially Verified',
    shortLabel: 'Partial',
    bgVar: 'var(--status-partial-bg)',
    fgVar: 'var(--status-partial-fg)',
    borderVar: 'var(--status-partial-border)',
  },
  unverified: {
    label: 'Unverified — Confirm On Site',
    shortLabel: 'Unverified',
    bgVar: 'var(--status-unverified-bg)',
    fgVar: 'var(--status-unverified-fg)',
    borderVar: 'var(--status-unverified-border)',
  },
};

export const VerificationLabel: React.FC<VerificationLabelProps> = ({ status, compact = false }) => {
  const meta = STATUS_META[status];
  const Icon =
    status === 'verified' ? CheckCircle2 : status === 'partial' ? AlertTriangle : HelpCircle;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0"
      style={{
        backgroundColor: meta.bgVar,
        color: meta.fgVar,
        border: `1px solid ${meta.borderVar}`,
      }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
};

interface DisclosureBannerProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  tone?: 'notice' | 'warning';
}

export const DisclosureBanner: React.FC<DisclosureBannerProps> = ({
  title,
  description,
  icon,
  tone = 'notice',
}) => {
  const isWarning = tone === 'warning';
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm"
      style={{
        backgroundColor: isWarning ? 'var(--status-unverified-bg)' : 'var(--surface-secondary)',
        color: isWarning ? 'var(--status-unverified-fg)' : 'var(--text-secondary)',
        border: `1px solid ${isWarning ? 'var(--status-unverified-border)' : 'var(--border-subtle)'}`,
      }}
    >
      {icon && <span className="mt-0.5 shrink-0" aria-hidden="true">{icon}</span>}
      <div className="min-w-0">
        <p className="font-semibold text-[var(--text-primary)]">{title}</p>
        <p className="mt-0.5 text-xs sm:text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="uap-card rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3">
    <div
      className="w-12 h-12 rounded-xl flex items-center justify-center"
      style={{ backgroundColor: 'var(--surface-secondary)', color: 'var(--text-secondary)' }}
      aria-hidden="true"
    >
      {icon}
    </div>
    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{title}</h3>
    <p className="max-w-md text-sm text-[var(--text-secondary)] leading-relaxed">{description}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const LoadingBlock: React.FC<{ label?: string; rows?: number }> = ({
  label = 'Loading information',
  rows = 3,
}) => (
  <div
    role="status"
    aria-live="polite"
    className="uap-card rounded-2xl p-6 space-y-4"
  >
    <p className="text-sm font-medium text-[var(--text-secondary)]">{label}…</p>
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-4 rounded-md"
          style={{
            backgroundColor: 'var(--surface-secondary)',
            width: idx === rows - 1 ? '65%' : '100%',
          }}
        />
      ))}
    </div>
  </div>
);

export const ErrorNotice: React.FC<{
  title: string;
  message: string;
  onDismiss?: () => void;
}> = ({ title, message, onDismiss }) => (
  <div
    role="alert"
    className="flex flex-wrap items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm"
    style={{
      backgroundColor: 'var(--status-danger-bg)',
      color: 'var(--status-danger-fg)',
      border: '1px solid var(--status-danger-border)',
    }}
  >
    <div className="min-w-0 flex-1">
      <p className="font-bold">{title}</p>
      <p className="mt-0.5 text-xs sm:text-sm">{message}</p>
    </div>
    {onDismiss && (
      <Button variant="ghost" size="sm" onClick={onDismiss} className="text-inherit">
        Dismiss
      </Button>
    )}
  </div>
);
