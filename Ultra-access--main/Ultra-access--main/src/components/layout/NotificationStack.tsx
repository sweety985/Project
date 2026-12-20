import React from 'react';
import { X, CheckCircle2, Info, AlertTriangle, AlertCircle } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

export const NotificationStack: React.FC = () => {
  const { notifications, dismissNotification } = useAccessibility();
  if (!notifications.length) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-50 flex flex-col gap-2.5 md:w-[360px] pointer-events-none"
    >
      {notifications.map((note) => {
        const Icon =
          note.tone === 'success'
            ? CheckCircle2
            : note.tone === 'warning'
              ? AlertTriangle
              : note.tone === 'error'
                ? AlertCircle
                : Info;

        const styleMap = {
          info: {
            bg: 'var(--surface-primary)',
            fg: 'var(--text-primary)',
            border: 'var(--border-strong)',
          },
          success: {
            bg: 'var(--status-verified-bg)',
            fg: 'var(--status-verified-fg)',
            border: 'var(--status-verified-border)',
          },
          warning: {
            bg: 'var(--status-unverified-bg)',
            fg: 'var(--status-unverified-fg)',
            border: 'var(--status-unverified-border)',
          },
          error: {
            bg: 'var(--status-danger-bg)',
            fg: 'var(--status-danger-fg)',
            border: 'var(--status-danger-border)',
          },
        }[note.tone];

        return (
          <div
            key={note.id}
            role={note.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg"
            style={{
              backgroundColor: styleMap.bg,
              color: styleMap.fg,
              border: `1.5px solid ${styleMap.border}`,
            }}
          >
            <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{note.title}</p>
              <p className="text-xs leading-relaxed mt-0.5 opacity-95">{note.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(note.id)}
              aria-label={`Dismiss ${note.title}`}
              className="min-w-[36px] min-h-[36px] -mr-2 -mt-1 rounded-lg flex items-center justify-center hover:bg-black/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
