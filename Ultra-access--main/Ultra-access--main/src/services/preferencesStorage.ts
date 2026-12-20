import type { AccessibilityPreferences, FontScale, AccessibilityMode, SpeechLanguage } from '../types/platform';

const STORAGE_KEY = 'uap.preferences.v1';

const VALID_MODES: AccessibilityMode[] = ['audio-first', 'visual-first', 'high-contrast'];
const VALID_SCALES: FontScale[] = ['sm', 'md', 'lg', 'xl'];
const VALID_LANGS: SpeechLanguage[] = ['en-IN', 'hi-IN', 'en-US', 'en-GB'];

export function getDefaultPreferences(): AccessibilityPreferences {
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  return {
    mode: 'visual-first',
    fontScale: 'md',
    reducedMotion: prefersReduced,
    speechRate: 1.0,
    speechLanguage: 'en-IN',
    autoAnnounce: true,
  };
}

export function loadPreferences(): AccessibilityPreferences {
  const defaults = getDefaultPreferences();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;

    return {
      mode: VALID_MODES.includes(parsed.mode as AccessibilityMode)
        ? (parsed.mode as AccessibilityMode)
        : defaults.mode,
      fontScale: VALID_SCALES.includes(parsed.fontScale as FontScale)
        ? (parsed.fontScale as FontScale)
        : defaults.fontScale,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : defaults.reducedMotion,
      speechRate:
        typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.6 && parsed.speechRate <= 1.8
          ? Number(parsed.speechRate.toFixed(1))
          : defaults.speechRate,
      speechLanguage: VALID_LANGS.includes(parsed.speechLanguage as SpeechLanguage)
        ? (parsed.speechLanguage as SpeechLanguage)
        : defaults.speechLanguage,
      autoAnnounce:
        typeof parsed.autoAnnounce === 'boolean' ? parsed.autoAnnounce : defaults.autoAnnounce,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: AccessibilityPreferences): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function clearPreferences(): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}
