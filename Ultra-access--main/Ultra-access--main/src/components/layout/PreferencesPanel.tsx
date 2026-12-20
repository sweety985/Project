import React, { useEffect, useRef } from 'react';
import { X, Volume2, Eye, Contrast, RotateCcw, Play, Square } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { Button } from '../ui/Primitives';
import type { AccessibilityMode, FontScale, SpeechLanguage } from '../../types/platform';

const MODE_OPTIONS: Array<{
  id: AccessibilityMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'audio-first',
    label: 'Audio-First',
    desc: 'Prominent read-aloud actions, calm spacing, and clear screen-reader announcements.',
    icon: Volume2,
  },
  {
    id: 'visual-first',
    label: 'Visual-First',
    desc: 'Balanced daylight palette with crisp spatial diagrams and icon + text pairings.',
    icon: Eye,
  },
  {
    id: 'high-contrast',
    label: 'Combined High-Contrast',
    desc: 'Dark high-polarity theme with thick borders, gold focus rings, and zero subtle shadows.',
    icon: Contrast,
  },
];

const FONT_SCALES: Array<{ id: FontScale; label: string; sample: string }> = [
  { id: 'sm', label: 'Small', sample: '14px' },
  { id: 'md', label: 'Default', sample: '16px' },
  { id: 'lg', label: 'Large', sample: '18px' },
  { id: 'xl', label: 'Extra Large', sample: '20px' },
];

const LANGUAGES: Array<{ id: SpeechLanguage; label: string }> = [
  { id: 'en-IN', label: 'English (India)' },
  { id: 'hi-IN', label: 'हिन्दी / Hindi (India)' },
  { id: 'en-GB', label: 'English (UK)' },
  { id: 'en-US', label: 'English (US)' },
];

export const PreferencesPanel: React.FC = () => {
  const {
    isPreferencesOpen,
    closePreferences,
    preferences,
    setMode,
    setFontScale,
    setReducedMotion,
    setSpeechRate,
    setSpeechLanguage,
    setAutoAnnounce,
    resetPreferences,
    speechSupported,
    recognitionSupported,
    isSpeaking,
    speak,
    stop,
  } = useAccessibility();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isPreferencesOpen) return;
    closeBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePreferences();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPreferencesOpen, closePreferences]);

  if (!isPreferencesOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-prefs-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close accessibility preferences"
        onClick={closePreferences}
        className="fixed inset-0 bg-black/45 cursor-default border-0"
      />

      {/* Drawer */}
      <div
        className="relative z-10 w-full max-w-md h-full overflow-y-auto p-6 flex flex-col gap-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-primary)',
          color: 'var(--text-primary)',
          borderLeft: 'var(--card-border-width) solid var(--border-strong)',
        }}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 id="a11y-prefs-title" className="font-display text-xl font-bold">
              Accessibility Preferences
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Saved automatically in your browser using local storage.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closePreferences}
            aria-label="Close preferences panel"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-secondary)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Accessibility Mode */}
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-bold text-[var(--text-primary)] mb-1">
            Sensory & Contrast Mode
          </legend>
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = preferences.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(opt.id)}
                className="w-full text-left rounded-xl p-3.5 flex items-start gap-3 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                  border: `2px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  color: 'var(--text-primary)',
                }}
              >
                <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">{opt.label}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </fieldset>

        {/* 2. Font Scale */}
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-bold text-[var(--text-primary)] mb-1">
            Text Size
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {FONT_SCALES.map((scale) => {
              const active = preferences.fontScale === scale.id;
              return (
                <button
                  key={scale.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFontScale(scale.id)}
                  className="min-h-[48px] rounded-xl px-3 py-2 text-left flex items-center justify-between cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-subtle)',
                    color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                    border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <span className="text-sm font-semibold">{scale.label}</span>
                  <span className="text-xs font-mono-data opacity-85">{scale.sample}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* 3. Speech Controls */}
        <section className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Speech & Voice Settings
          </h3>

          <div className="space-y-1.5">
            <label htmlFor="pref-speech-lang" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Preferred Speech Language
            </label>
            <select
              id="pref-speech-lang"
              value={preferences.speechLanguage}
              onChange={(e) => setSpeechLanguage(e.target.value as SpeechLanguage)}
              className="uap-input w-full min-h-[44px] rounded-xl px-3 text-sm"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="pref-speech-rate" className="text-xs font-semibold text-[var(--text-secondary)]">
                Speech Speed
              </label>
              <span className="text-xs font-mono-data font-bold text-[var(--text-primary)]">
                {preferences.speechRate.toFixed(1)}×
              </span>
            </div>
            <input
              id="pref-speech-rate"
              type="range"
              min="0.6"
              max="1.8"
              step="0.1"
              value={preferences.speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              className="w-full h-11 accent-[var(--accent-primary)] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
              <span>Slower (0.6×)</span>
              <span>Normal (1.0×)</span>
              <span>Faster (1.8×)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={!speechSupported}
              onClick={() => {
                const mainEl = document.getElementById('main-content');
                const content = mainEl?.innerText?.replace(/\s+/g, ' ').trim() || '';
                speak(content || 'Unified Accessibility Platform.', 'Current page');
              }}
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              Read Aloud Page
            </Button>
            <Button
              variant="soft"
              size="sm"
              disabled={!speechSupported}
              onClick={() =>
                speak(
                  preferences.speechLanguage === 'hi-IN'
                    ? 'यूनिफाइड एक्सेसिबिलिटी प्लेटफॉर्म में आपका स्वागत है। यह आवाज़ परीक्षण है।'
                    : 'Welcome to the Unified Accessibility Platform. This is a sample speech playback test.',
                  'Voice test'
                )
              }
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Test Voice
            </Button>
            {isSpeaking && (
              <Button variant="secondary" size="sm" onClick={stop}>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Stop
              </Button>
            )}
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Browser capabilities detected: Text-to-Speech{' '}
            <strong className="text-[var(--text-primary)]">
              {speechSupported ? 'Supported' : 'Not supported'}
            </strong>{' '}
            · Voice Input{' '}
            <strong className="text-[var(--text-primary)]">
              {recognitionSupported ? 'Supported' : 'Not supported'}
            </strong>
            .
          </p>
        </section>

        {/* 4. Motion & Live Announcements */}
        <section className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Motion & Feedback
          </h3>

          <label className="flex items-start justify-between gap-4 cursor-pointer min-h-[44px] py-1">
            <div>
              <span className="block text-sm font-semibold">Reduced Motion</span>
              <span className="block text-xs text-[var(--text-secondary)]">
                Disables smooth transitions and hover animations.
              </span>
            </div>
            <input
              type="checkbox"
              checked={preferences.reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="mt-1 w-5 h-5 accent-[var(--accent-primary)] cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-start justify-between gap-4 cursor-pointer min-h-[44px] py-1">
            <div>
              <span className="block text-sm font-semibold">Auto-Read &amp; View Announcements</span>
              <span className="block text-xs text-[var(--text-secondary)]">
                Reads the screen aloud on open and announces module changes.
              </span>
            </div>
            <input
              type="checkbox"
              checked={preferences.autoAnnounce}
              onChange={(e) => setAutoAnnounce(e.target.checked)}
              className="mt-1 w-5 h-5 accent-[var(--accent-primary)] cursor-pointer shrink-0"
            />
          </label>
        </section>

        {/* Footer Reset */}
        <div className="mt-auto pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" onClick={resetPreferences}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset Defaults
          </Button>
          <Button variant="primary" size="sm" onClick={closePreferences}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
