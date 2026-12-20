import React, { useEffect, useRef } from 'react';
import {
  Mic,
  Volume2,
  RotateCcw,
  X,
  ExternalLink,
} from 'lucide-react';
import { useVoiceCommand } from '../../context/VoiceCommandContext';

/**
 * Compact docked Voice Command bar shown only while a voice session is active.
 * Keeps idle screens uncluttered while offering numbered 1-tap fallback chips.
 */
export const VoiceCommandBar: React.FC = () => {
  const {
    isActive,
    phase,
    screenTitle,
    options,
    lastTranscript,
    interimTranscript,
    feedbackMessage,
    pendingExternalLink,
    stopVoiceCommand,
    listenAgain,
    repeatPrompt,
    selectOptionByIndex,
    clearPendingExternalLink,
  } = useVoiceCommand();

  const externalLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (pendingExternalLink) {
      externalLinkRef.current?.focus();
    }
  }, [pendingExternalLink]);

  if (!isActive) return null;

  return (
    <aside
      role="dialog"
      aria-label={`Voice commands for ${screenTitle}`}
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-2xl rounded-2xl p-4 shadow-2xl space-y-3"
      style={{
        backgroundColor: 'var(--surface-primary)',
        color: 'var(--text-primary)',
        border: '2px solid var(--accent-primary)',
      }}
    >
      {/* Header Row: Status + Action Controls */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
              phase === 'listening' ? 'ring-4 ring-red-500/30 animate-pulse' : ''
            }`}
            style={{
              backgroundColor:
                phase === 'listening'
                  ? 'var(--status-danger-fg)'
                  : 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
            aria-hidden="true"
          >
            {phase === 'listening' ? (
              <Mic className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--text-primary)] leading-tight">
              {phase === 'speaking'
                ? `Reading ${screenTitle}…`
                : phase === 'listening'
                  ? 'Listening… speak now'
                  : phase === 'autoplay-blocked'
                    ? 'Ready to read aloud'
                    : `Voice Guide · ${screenTitle}`}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
              {feedbackMessage || 'Say a number, option name, "Home", "Emergency", or "Stop".'}
            </p>
            {(interimTranscript || lastTranscript) && (
              <p className="text-xs font-mono-data font-semibold text-[var(--accent-primary)] truncate mt-1">
                {interimTranscript
                  ? `Hearing: “${interimTranscript}”`
                  : `Heard: “${lastTranscript}”`}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={stopVoiceCommand}
          aria-label="Close voice commands"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-secondary)] cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* External Link Confirmation (safe inside iFrames without window.open) */}
      {pendingExternalLink && (
        <div
          className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5"
          style={{
            backgroundColor: 'var(--accent-soft)',
            border: '1.5px solid var(--accent-primary)',
          }}
        >
          <span className="text-xs font-bold text-[var(--accent-soft-fg)]">
            Press Enter or tap below to open in a new tab.
          </span>
          <a
            ref={externalLinkRef}
            href={pendingExternalLink.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              clearPendingExternalLink();
              stopVoiceCommand();
            }}
            className="uap-btn-primary min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            <span>{pendingExternalLink.label}</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      )}

      {/* Numbered 1-Tap Fallback Option Chips */}
      {options.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Numbered voice options">
          {options.map((opt, idx) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => selectOptionByIndex(idx)}
              className="min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: 'var(--surface-secondary)',
                color: 'var(--text-primary)',
                border: '1.5px solid var(--border-strong)',
              }}
            >
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono-data font-bold shrink-0"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                {idx + 1}
              </span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={listenAgain}
            className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>Listen</span>
          </button>

          <button
            type="button"
            onClick={repeatPrompt}
            className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            style={{
              backgroundColor:
                phase === 'autoplay-blocked' ? 'var(--accent-soft)' : 'transparent',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{phase === 'autoplay-blocked' ? 'Start Reading' : 'Repeat'}</span>
          </button>
        </div>

        <span className="text-[11px] font-mono-data text-[var(--text-muted)]">
          Alt+V · Esc to close
        </span>
      </div>
    </aside>
  );
};
