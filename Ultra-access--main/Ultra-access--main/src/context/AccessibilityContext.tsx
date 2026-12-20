import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearPreferences,
  getDefaultPreferences,
  loadPreferences,
  savePreferences,
} from '../services/preferencesStorage';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  pauseSpeech,
  resumeSpeech,
  speakText,
  stopSpeech,
} from '../services/speechService';
import type {
  AccessibilityMode,
  AccessibilityPreferences,
  FontScale,
  SpeechLanguage,
  ToastNotification,
} from '../types/platform';

interface AccessibilityContextValue {
  preferences: AccessibilityPreferences;
  setMode: (mode: AccessibilityMode) => void;
  setFontScale: (scale: FontScale) => void;
  setReducedMotion: (enabled: boolean) => void;
  setSpeechRate: (rate: number) => void;
  setSpeechLanguage: (lang: SpeechLanguage) => void;
  setAutoAnnounce: (enabled: boolean) => void;
  resetPreferences: () => void;

  // Live screen reader announcements
  politeMessage: string;
  assertiveMessage: string;
  announce: (message: string, priority?: 'polite' | 'assertive') => void;

  // Notifications / toasts
  notifications: ToastNotification[];
  notify: (title: string, message: string, tone?: ToastNotification['tone']) => void;
  dismissNotification: (id: string) => void;

  // Speech playback controls
  speechSupported: boolean;
  recognitionSupported: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  activeSpeechLabel: string;
  speak: (
    text: string,
    label?: string,
    options?: {
      onEnd?: () => void;
      onBlocked?: () => void;
      rateOverride?: number;
      silent?: boolean;
      detectAutoplayBlockedMs?: number;
      suppressErrorToast?: boolean;
    }
  ) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  stopSilently: () => void;

  // Preferences panel
  isPreferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

const MODE_LABELS: Record<AccessibilityMode, string> = {
  'audio-first': 'Audio-First mode',
  'visual-first': 'Visual-First mode',
  'high-contrast': 'Combined High-Contrast mode',
};

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() => loadPreferences());
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeSpeechLabel, setActiveSpeechLabel] = useState('');
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  const announceTimerRef = useRef<number | null>(null);
  const speakTokenRef = useRef(0);
  const speechSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const recognitionSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  // Sync preferences to <html> attributes and localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-a11y-mode', preferences.mode);
    root.setAttribute('data-font-scale', preferences.fontScale);
    root.setAttribute('data-reduced-motion', preferences.reducedMotion ? 'true' : 'false');
    savePreferences(preferences);
  }, [preferences]);

  // Cleanup active speech on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
      if (announceTimerRef.current) window.clearTimeout(announceTimerRef.current);
    };
  }, []);

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    // Clearing briefly ensures screen readers announce identical consecutive updates
    if (priority === 'assertive') {
      setAssertiveMessage('');
      announceTimerRef.current = window.setTimeout(() => setAssertiveMessage(message), 40);
    } else {
      setPoliteMessage('');
      announceTimerRef.current = window.setTimeout(() => setPoliteMessage(message), 40);
    }
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, message: string, tone: ToastNotification['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setNotifications((prev) => [{ id, title, message, tone, createdAt: Date.now() }, ...prev].slice(0, 3));
      announce(`${title}. ${message}`, tone === 'error' ? 'assertive' : 'polite');

      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== id));
      }, 6500);
    },
    [announce]
  );

  const speak = useCallback(
    (
      text: string,
      label = 'Reading aloud',
      options?: {
        onEnd?: () => void;
        onBlocked?: () => void;
        rateOverride?: number;
        silent?: boolean;
        detectAutoplayBlockedMs?: number;
        suppressErrorToast?: boolean;
      }
    ) => {
      if (!speechSupported) {
        if (!options?.suppressErrorToast) {
          notify(
            'Speech Unavailable',
            'Your browser does not support built-in speech synthesis. All content remains readable in text.',
            'warning'
          );
        }
        options?.onEnd?.();
        return;
      }

      const token = ++speakTokenRef.current;
      const rate = options?.rateOverride ?? preferences.speechRate;

      const started = speakText(
        text,
        {
          rate,
          language: preferences.speechLanguage,
          detectAutoplayBlockedMs: options?.detectAutoplayBlockedMs,
        },
        {
          onStart: () => {
            if (speakTokenRef.current !== token) return;
            setIsSpeaking(true);
            setIsPaused(false);
            setActiveSpeechLabel(label);
          },
          onPause: () => {
            if (speakTokenRef.current !== token) return;
            setIsPaused(true);
          },
          onResume: () => {
            if (speakTokenRef.current !== token) return;
            setIsPaused(false);
          },
          onEnd: () => {
            if (speakTokenRef.current !== token) return;
            setIsSpeaking(false);
            setIsPaused(false);
            setActiveSpeechLabel('');
            options?.onEnd?.();
          },
          onBlocked: () => {
            if (speakTokenRef.current !== token) return;
            setIsSpeaking(false);
            setIsPaused(false);
            setActiveSpeechLabel('');
            options?.onBlocked?.();
          },
          onError: (reason) => {
            if (speakTokenRef.current !== token) return;
            setIsSpeaking(false);
            setIsPaused(false);
            setActiveSpeechLabel('');
            if (!options?.suppressErrorToast) {
              notify('Speech Error', reason, 'error');
            }
            options?.onEnd?.();
          },
        }
      );

      if (started) {
        setIsSpeaking(true);
        setIsPaused(false);
        setActiveSpeechLabel(label);
        if (!options?.silent) {
          announce(`Started speech playback: ${label}`);
        }
      }
    },
    [announce, notify, preferences.speechLanguage, preferences.speechRate, speechSupported]
  );

  const pause = useCallback(() => {
    pauseSpeech();
    setIsPaused(true);
    announce('Speech paused.');
  }, [announce]);

  const resume = useCallback(() => {
    resumeSpeech();
    setIsPaused(false);
    announce('Speech resumed.');
  }, [announce]);

  const stopSilently = useCallback(() => {
    speakTokenRef.current += 1;
    stopSpeech();
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveSpeechLabel('');
  }, []);

  const stop = useCallback(() => {
    stopSilently();
    announce('Speech stopped.');
  }, [announce, stopSilently]);

  const setMode = useCallback(
    (mode: AccessibilityMode) => {
      setPreferences((prev) => ({ ...prev, mode }));
      announce(`Switched to ${MODE_LABELS[mode]}.`);
      if (mode === 'audio-first' && speechSupported) {
        notify(
          'Audio-First Enabled',
          'Prominent read-aloud actions and streamlined keyboard announcements are active.',
          'info'
        );
      }
    },
    [announce, notify, speechSupported]
  );

  const setFontScale = useCallback(
    (fontScale: FontScale) => {
      setPreferences((prev) => ({ ...prev, fontScale }));
      announce(`Text size set to ${fontScale === 'sm' ? 'small' : fontScale === 'md' ? 'default' : fontScale === 'lg' ? 'large' : 'extra large'}.`);
    },
    [announce]
  );

  const setReducedMotion = useCallback(
    (reducedMotion: boolean) => {
      setPreferences((prev) => ({ ...prev, reducedMotion }));
      announce(reducedMotion ? 'Reduced motion enabled.' : 'Standard motion enabled.');
    },
    [announce]
  );

  const setSpeechRate = useCallback((speechRate: number) => {
    setPreferences((prev) => ({ ...prev, speechRate }));
  }, []);

  const setSpeechLanguage = useCallback(
    (speechLanguage: SpeechLanguage) => {
      setPreferences((prev) => ({ ...prev, speechLanguage }));
      announce(`Speech language set to ${speechLanguage}.`);
    },
    [announce]
  );

  const setAutoAnnounce = useCallback(
    (autoAnnounce: boolean) => {
      setPreferences((prev) => ({ ...prev, autoAnnounce }));
      announce(autoAnnounce ? 'Navigation announcements enabled.' : 'Navigation announcements muted.');
    },
    [announce]
  );

  const resetPreferences = useCallback(() => {
    clearPreferences();
    stop();
    const defaults = getDefaultPreferences();
    setPreferences(defaults);
    notify('Preferences Reset', 'Accessibility settings have been restored to defaults.', 'success');
  }, [notify, stop]);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      preferences,
      setMode,
      setFontScale,
      setReducedMotion,
      setSpeechRate,
      setSpeechLanguage,
      setAutoAnnounce,
      resetPreferences,
      politeMessage,
      assertiveMessage,
      announce,
      notifications,
      notify,
      dismissNotification,
      speechSupported,
      recognitionSupported,
      isSpeaking,
      isPaused,
      activeSpeechLabel,
      speak,
      pause,
      resume,
      stop,
      stopSilently,
      isPreferencesOpen,
      openPreferences: () => setIsPreferencesOpen(true),
      closePreferences: () => setIsPreferencesOpen(false),
    }),
    [
      preferences,
      setMode,
      setFontScale,
      setReducedMotion,
      setSpeechRate,
      setSpeechLanguage,
      setAutoAnnounce,
      resetPreferences,
      politeMessage,
      assertiveMessage,
      announce,
      notifications,
      notify,
      dismissNotification,
      speechSupported,
      recognitionSupported,
      isSpeaking,
      isPaused,
      activeSpeechLabel,
      speak,
      pause,
      resume,
      stop,
      stopSilently,
      isPreferencesOpen,
    ]
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
};

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
