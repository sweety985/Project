import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAccessibility } from './AccessibilityContext';
import {
  createSpeechRecognition,
  extractRecognitionAlternatives,
  playListeningCue,
} from '../services/speechService';
import {
  parseVoiceCommand,
  type GlobalVoiceCommand,
} from '../services/voiceCommandParser';
import { EXTERNAL_LINKS } from '../config/externalLinks';
import type { FontScale, ModuleId } from '../types/platform';

export interface VoiceOption {
  id: string;
  label: string;
  spokenLabel?: string;
  externalHref?: string;
  onSelect: () => void;
}

export type VoiceCommandPhase =
  | 'idle'
  | 'speaking'
  | 'listening'
  | 'autoplay-blocked'
  | 'fallback';

interface PendingExternalLink {
  label: string;
  href: string;
}

interface VoiceCommandContextValue {
  isActive: boolean;
  phase: VoiceCommandPhase;
  screenTitle: string;
  options: VoiceOption[];
  lastTranscript: string;
  interimTranscript: string;
  feedbackMessage: string;
  pendingExternalLink: PendingExternalLink | null;
  startVoiceCommand: () => void;
  stopVoiceCommand: () => void;
  listenAgain: () => void;
  repeatPrompt: () => void;
  selectOptionByIndex: (index: number) => void;
  clearPendingExternalLink: () => void;
  registerScreen: (ownerId: string, title: string, options: VoiceOption[]) => void;
  clearScreen: (ownerId: string) => void;
}

const VoiceCommandContext = createContext<VoiceCommandContextValue | null>(null);

const FONT_SCALE_ORDER: FontScale[] = ['sm', 'md', 'lg', 'xl'];

const INTERIM_COMMIT_MS = 900;
const MAX_LISTEN_MS = 9500;
const SPEAKER_ECHO_GUARD_MS = 300;

interface VoiceCommandProviderProps {
  onNavigate: (module: ModuleId) => void;
  onBackHome: () => void;
  children: React.ReactNode;
}

export const VoiceCommandProvider: React.FC<VoiceCommandProviderProps> = ({
  onNavigate,
  onBackHome,
  children,
}) => {
  const {
    preferences,
    setMode,
    setFontScale,
    openPreferences,
    recognitionSupported,
    speechSupported,
    speak,
    stopSilently,
    announce,
  } = useAccessibility();

  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<VoiceCommandPhase>('idle');
  const [screenTitle, setScreenTitle] = useState('Home');
  const [options, setOptions] = useState<VoiceOption[]>([]);
  const [lastTranscript, setLastTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [pendingExternalLink, setPendingExternalLink] =
    useState<PendingExternalLink | null>(null);

  const optionsRef = useRef<VoiceOption[]>([]);
  const screenTitleRef = useRef('Home');
  const ownerIdRef = useRef<string | null>(null);
  const isActiveRef = useRef(false);
  const phaseRef = useRef<VoiceCommandPhase>('idle');
  const recognitionRef = useRef<ReturnType<typeof createSpeechRecognition>>(null);
  const listenDelayTimerRef = useRef<number | null>(null);
  const silenceCommitTimerRef = useRef<number | null>(null);
  const maxListenTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const noSpeechRetriesRef = useRef(0);
  const autoReadAttemptedRef = useRef(false);
  const latestAlternativesRef = useRef<string[]>([]);
  const accumulatedPhrasesRef = useRef<string[]>([]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearListenTimers = useCallback(() => {
    if (listenDelayTimerRef.current !== null) {
      window.clearTimeout(listenDelayTimerRef.current);
      listenDelayTimerRef.current = null;
    }
    if (silenceCommitTimerRef.current !== null) {
      window.clearTimeout(silenceCommitTimerRef.current);
      silenceCommitTimerRef.current = null;
    }
    if (maxListenTimerRef.current !== null) {
      window.clearTimeout(maxListenTimerRef.current);
      maxListenTimerRef.current = null;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    clearListenTimers();
    latestAlternativesRef.current = [];
    accumulatedPhrasesRef.current = [];
    if (recognitionRef.current) {
      const activeRec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        activeRec.onresult = null;
        activeRec.onerror = null;
        activeRec.onend = null;
        if (typeof activeRec.abort === 'function') {
          activeRec.abort();
        } else {
          activeRec.stop();
        }
      } catch {
        // Ignore already-stopped recognition instance
      }
    }
  }, [clearListenTimers]);

  const stopVoiceCommand = useCallback(() => {
    stopRecognition();
    stopSilently();
    setIsActive(false);
    isActiveRef.current = false;
    setPhase('idle');
    phaseRef.current = 'idle';
    setFeedbackMessage('');
    setLastTranscript('');
    setInterimTranscript('');
    setPendingExternalLink(null);
    retryCountRef.current = 0;
    noSpeechRetriesRef.current = 0;
  }, [stopRecognition, stopSilently]);

  const registerScreen = useCallback(
    (ownerId: string, title: string, nextOptions: VoiceOption[]) => {
      ownerIdRef.current = ownerId;
      screenTitleRef.current = title;
      optionsRef.current = nextOptions;
      setScreenTitle(title);
      setOptions(nextOptions);
    },
    []
  );

  const clearScreen = useCallback((ownerId: string) => {
    if (ownerIdRef.current !== ownerId) return;
    ownerIdRef.current = null;
    optionsRef.current = [];
    setOptions([]);
  }, []);

  const confirmAndClose = useCallback(
    (message: string, stayOpen = false) => {
      setFeedbackMessage(message);
      setInterimTranscript('');
      if (speechSupported) {
        speak(message, 'Voice command', {
          rateOverride: Math.max(preferences.speechRate, 1.05),
          silent: true,
          suppressErrorToast: true,
          onEnd: () => {
            if (!stayOpen && isActiveRef.current) {
              setIsActive(false);
              isActiveRef.current = false;
              setPhase('idle');
              phaseRef.current = 'idle';
            }
          },
        });
      } else {
        announce(message);
        if (!stayOpen) {
          window.setTimeout(() => {
            setIsActive(false);
            isActiveRef.current = false;
            setPhase('idle');
            phaseRef.current = 'idle';
          }, 900);
        }
      }
    },
    [announce, preferences.speechRate, speak, speechSupported]
  );

  const selectOptionByIndex = useCallback(
    (index: number) => {
      const target = optionsRef.current[index];
      if (!target) return;
      stopRecognition();
      setPendingExternalLink(null);
      setInterimTranscript('');

      if (target.externalHref) {
        const msg = `${target.label} is ready. Tap or press Enter on ${target.label} to open it in a new tab.`;
        setPendingExternalLink({ label: target.label, href: target.externalHref });
        setPhase('fallback');
        phaseRef.current = 'fallback';
        confirmAndClose(msg, true);
        return;
      }

      target.onSelect();
      confirmAndClose(`Opening ${target.spokenLabel ?? target.label}.`);
    },
    [confirmAndClose, stopRecognition]
  );

  const runGlobalCommand = useCallback(
    (cmd: GlobalVoiceCommand) => {
      stopRecognition();
      setPendingExternalLink(null);
      setInterimTranscript('');

      switch (cmd) {
        case 'stop':
          stopVoiceCommand();
          announce('Voice commands closed.');
          return;
        case 'home':
        case 'back':
          onBackHome();
          confirmAndClose('Going home.');
          return;
        case 'routecue':
          setPendingExternalLink({
            label: 'Open RouteCue',
            href: EXTERNAL_LINKS.routeCue,
          });
          setPhase('fallback');
          phaseRef.current = 'fallback';
          confirmAndClose('RouteCue is ready. Tap or press Enter on Open RouteCue.', true);
          return;
        case 'content':
          setPendingExternalLink({
            label: 'Open Accessible Content',
            href: EXTERNAL_LINKS.accessibleContent,
          });
          setPhase('fallback');
          phaseRef.current = 'fallback';
          confirmAndClose(
            'Accessible Content is ready. Tap or press Enter on Open Accessible Content.',
            true
          );
          return;
        case 'communication':
          onNavigate('communication');
          confirmAndClose('Opening Communication.');
          return;
        case 'education':
          onNavigate('education');
          confirmAndClose('Opening Education.');
          return;
        case 'emergency':
          onNavigate('emergency');
          confirmAndClose('Opening Emergency numbers.');
          return;
        case 'settings':
          openPreferences();
          confirmAndClose('Opening Display and Voice settings.');
          return;
        case 'audio-first':
          setMode('audio-first');
          confirmAndClose('Audio-First mode on.');
          return;
        case 'visual-first':
          setMode('visual-first');
          confirmAndClose('Visual-First mode on.');
          return;
        case 'high-contrast':
          setMode('high-contrast');
          confirmAndClose('High-Contrast mode on.');
          return;
        case 'font-up': {
          const idx = FONT_SCALE_ORDER.indexOf(preferences.fontScale);
          const next = FONT_SCALE_ORDER[Math.min(FONT_SCALE_ORDER.length - 1, idx + 1)];
          setFontScale(next);
          confirmAndClose('Text size increased.');
          return;
        }
        case 'font-down': {
          const idx = FONT_SCALE_ORDER.indexOf(preferences.fontScale);
          const next = FONT_SCALE_ORDER[Math.max(0, idx - 1)];
          setFontScale(next);
          confirmAndClose('Text size decreased.');
          return;
        }
        case 'repeat':
        case 'read-screen':
          return;
      }
    },
    [
      announce,
      confirmAndClose,
      onBackHome,
      onNavigate,
      openPreferences,
      preferences.fontScale,
      setFontScale,
      setMode,
      stopRecognition,
      stopVoiceCommand,
    ]
  );

  const speakAndThenListenRef = useRef<
    (overrideText?: string, opts?: { isAutoStart?: boolean }) => void
  >(() => {});

  const handleAlternatives = useCallback(
    (alternatives: string[]): boolean => {
      if (!alternatives.length) return false;
      const primary = alternatives[0];
      setLastTranscript(primary);
      setInterimTranscript('');

      const parsed = parseVoiceCommand(
        alternatives,
        optionsRef.current.length,
        optionsRef.current
      );

      if (parsed.kind === 'option') {
        retryCountRef.current = 0;
        noSpeechRetriesRef.current = 0;
        selectOptionByIndex(parsed.index);
        return true;
      }

      if (parsed.kind === 'global') {
        retryCountRef.current = 0;
        noSpeechRetriesRef.current = 0;
        if (parsed.command === 'repeat' || parsed.command === 'read-screen') {
          speakAndThenListenRef.current();
          return true;
        }
        runGlobalCommand(parsed.command);
        return true;
      }

      return false;
    },
    [runGlobalCommand, selectOptionByIndex]
  );

  const beginListening = useCallback(
    (playCue = false) => {
      if (!isActiveRef.current) return;
      stopRecognition();

      const currentOptions = optionsRef.current;

      if (!recognitionSupported) {
        setPhase('fallback');
        phaseRef.current = 'fallback';
        setFeedbackMessage(
          'Voice input is unavailable in this browser. Tap a numbered option below.'
        );
        return;
      }

      if (playCue) {
        playListeningCue();
      }

      const rec = createSpeechRecognition(preferences.speechLanguage, {
        continuous: true,
        interimResults: true,
        maxAlternatives: 5,
      });
      if (!rec) {
        setPhase('fallback');
        phaseRef.current = 'fallback';
        setFeedbackMessage('Tap a numbered option below.');
        return;
      }

      let handled = false;
      latestAlternativesRef.current = [];
      accumulatedPhrasesRef.current = [];
      recognitionRef.current = rec;
      setInterimTranscript('');
      setPhase('listening');
      phaseRef.current = 'listening';
      setFeedbackMessage(
        currentOptions.length > 0
          ? `Listening… say "1" to "${currentOptions.length}" or a name`
          : 'Listening… say Communication, Education, or Emergency'
      );

      const collectCombinedCandidates = (latest: string[]): string[] => {
        const seen = new Set<string>();
        const merged: string[] = [];
        const add = (val: string) => {
          const clean = val.trim();
          if (!clean) return;
          const k = clean.toLowerCase();
          if (!seen.has(k)) {
            seen.add(k);
            merged.push(clean);
          }
        };

        // Try newest alternatives first
        latest.forEach(add);
        // Also try joined continuous phrase (catches "option" [pause] "two")
        if (accumulatedPhrasesRef.current.length > 0) {
          add([...accumulatedPhrasesRef.current, latest[0] ?? ''].join(' '));
          accumulatedPhrasesRef.current.forEach(add);
        }
        return merged;
      };

      const commitCapturedSpeech = (allowRetryPrompt: boolean) => {
        if (handled || !isActiveRef.current) return;
        const candidates = collectCombinedCandidates(latestAlternativesRef.current);
        if (!candidates.length) {
          return;
        }
        handled = true;
        stopRecognition();

        if (handleAlternatives(candidates)) return;

        const heard = candidates[0];
        if (allowRetryPrompt && retryCountRef.current < 1) {
          retryCountRef.current += 1;
          speakAndThenListenRef.current(
            `I heard "${heard}". Please say a number from 1 to ${Math.max(1, optionsRef.current.length)}, or say the name.`
          );
        } else {
          retryCountRef.current = 0;
          setLastTranscript(heard);
          setInterimTranscript('');
          setPhase('fallback');
          phaseRef.current = 'fallback';
          setFeedbackMessage(`Heard "${heard}". Tap an option below or tap Listen.`);
        }
      };

      // Hard cap so the microphone never stays open indefinitely
      maxListenTimerRef.current = window.setTimeout(() => {
        if (handled || !isActiveRef.current) return;
        if (latestAlternativesRef.current.length > 0 || accumulatedPhrasesRef.current.length > 0) {
          commitCapturedSpeech(false);
          return;
        }
        stopRecognition();
        setPhase('fallback');
        phaseRef.current = 'fallback';
        setFeedbackMessage('Listening timed out. Tap Listen or pick an option below.');
      }, MAX_LISTEN_MS);

      rec.onresult = (event) => {
        if (handled || !isActiveRef.current) return;

        const { alternatives, isFinal } = extractRecognitionAlternatives(event);
        if (!alternatives.length) return;

        latestAlternativesRef.current = alternatives;
        const displayHeard =
          accumulatedPhrasesRef.current.length > 0 && !isFinal
            ? `${accumulatedPhrasesRef.current.join(' ')} ${alternatives[0]}`.trim()
            : alternatives[0];
        setInterimTranscript(displayHeard);

        if (silenceCommitTimerRef.current !== null) {
          window.clearTimeout(silenceCommitTimerRef.current);
          silenceCommitTimerRef.current = null;
        }

        if (isFinal) {
          const candidates = collectCombinedCandidates(alternatives);
          // Execute immediately on any confident final match
          const parsed = parseVoiceCommand(
            candidates,
            optionsRef.current.length,
            optionsRef.current
          );
          if (parsed.kind !== 'unknown') {
            handled = true;
            stopRecognition();
            handleAlternatives(candidates);
            return;
          }

          // Otherwise save segment (user may still be finishing "option..." [pause] "two")
          accumulatedPhrasesRef.current = [
            ...accumulatedPhrasesRef.current.slice(-3),
            alternatives[0],
          ];
          silenceCommitTimerRef.current = window.setTimeout(
            () => commitCapturedSpeech(true),
            INTERIM_COMMIT_MS
          );
          return;
        }

        // Interim speech: wait briefly for silence so user finishes speaking cleanly
        silenceCommitTimerRef.current = window.setTimeout(
          () => commitCapturedSpeech(true),
          INTERIM_COMMIT_MS + 250
        );
      };

      rec.onerror = (ev) => {
        if (handled || !isActiveRef.current) return;

        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          handled = true;
          stopRecognition();
          setPhase('fallback');
          phaseRef.current = 'fallback';
          setFeedbackMessage(
            'Microphone permission is blocked. Allow mic access or tap an option below.'
          );
          return;
        }
        if (ev.error === 'audio-capture') {
          handled = true;
          stopRecognition();
          setPhase('fallback');
          phaseRef.current = 'fallback';
          setFeedbackMessage('No microphone found. Tap a numbered option below.');
          return;
        }
        if (ev.error === 'network') {
          handled = true;
          stopRecognition();
          setPhase('fallback');
          phaseRef.current = 'fallback';
          setFeedbackMessage(
            'Speech recognition needs an internet connection. Tap an option below.'
          );
          return;
        }
        if (ev.error === 'aborted') {
          return;
        }
        if (ev.error === 'no-speech') {
          if (latestAlternativesRef.current.length > 0 || accumulatedPhrasesRef.current.length > 0) {
            commitCapturedSpeech(false);
            return;
          }
          handled = true;
          stopRecognition();
          // Seamlessly retry listening once if user didn't speak immediately
          if (noSpeechRetriesRef.current < 1) {
            noSpeechRetriesRef.current += 1;
            listenDelayTimerRef.current = window.setTimeout(() => {
              if (isActiveRef.current) beginListening(false);
            }, 180);
            return;
          }
          noSpeechRetriesRef.current = 0;
          setPhase('fallback');
          phaseRef.current = 'fallback';
          setFeedbackMessage('No speech heard. Tap Listen to try again, or pick an option.');
          return;
        }

        handled = true;
        stopRecognition();
        setPhase('fallback');
        phaseRef.current = 'fallback';
        setFeedbackMessage('Could not hear clearly. Tap Listen or pick an option below.');
      };

      rec.onend = () => {
        if (recognitionRef.current === rec) {
          recognitionRef.current = null;
        }
        if (handled || !isActiveRef.current) return;

        if (latestAlternativesRef.current.length > 0 || accumulatedPhrasesRef.current.length > 0) {
          commitCapturedSpeech(false);
          return;
        }

        setPhase((prev) => {
          if (prev === 'listening') {
            phaseRef.current = 'fallback';
            setFeedbackMessage('Tap Listen to speak again, or pick an option below.');
            return 'fallback';
          }
          return prev;
        });
      };

      try {
        rec.start();
      } catch {
        stopRecognition();
        setPhase('fallback');
        phaseRef.current = 'fallback';
        setFeedbackMessage('Tap Listen to start the microphone, or pick an option below.');
      }
    },
    [
      handleAlternatives,
      preferences.speechLanguage,
      recognitionSupported,
      stopRecognition,
    ]
  );

  const speakAndThenListen = useCallback(
    (overrideText?: string, opts?: { isAutoStart?: boolean }) => {
      stopRecognition();
      setPendingExternalLink(null);
      setInterimTranscript('');
      setIsActive(true);
      isActiveRef.current = true;
      setPhase('speaking');
      phaseRef.current = 'speaking';
      setLastTranscript('');

      const currentOptions = optionsRef.current;
      const optionScript =
        currentOptions.length > 0
          ? currentOptions
              .map((opt, idx) => `${idx + 1}: ${opt.spokenLabel ?? opt.label}`)
              .join('. ')
          : 'Say home, communication, education, emergency, or settings.';

      const script =
        overrideText ??
        `${screenTitleRef.current}. Say a number or name. ${optionScript}.`;

      setFeedbackMessage('Reading options… tap Listen anytime to speak');

      const snappyRate = Math.max(preferences.speechRate, 1.05);

      if (speechSupported) {
        speak(script, 'Voice commands', {
          rateOverride: snappyRate,
          silent: true,
          suppressErrorToast: opts?.isAutoStart,
          detectAutoplayBlockedMs: opts?.isAutoStart ? 750 : undefined,
          onBlocked: () => {
            if (!isActiveRef.current) return;
            setPhase('autoplay-blocked');
            phaseRef.current = 'autoplay-blocked';
            setFeedbackMessage('Tap anywhere or press Start Reading to hear the screen.');
          },
          onEnd: () => {
            if (!isActiveRef.current) return;
            // Pause briefly so speaker output doesn't bleed into the mic
            listenDelayTimerRef.current = window.setTimeout(
              () => beginListening(true),
              SPEAKER_ECHO_GUARD_MS
            );
          },
        });
      } else {
        beginListening(false);
      }
    },
    [beginListening, preferences.speechRate, speak, speechSupported, stopRecognition]
  );

  useEffect(() => {
    speakAndThenListenRef.current = speakAndThenListen;
  }, [speakAndThenListen]);

  // Automatically start reading the screen when the app first opens (if Auto-Read is enabled)
  useEffect(() => {
    if (autoReadAttemptedRef.current || !preferences.autoAnnounce || !speechSupported) {
      return;
    }
    if (options.length === 0) {
      return;
    }
    autoReadAttemptedRef.current = true;
    const timer = window.setTimeout(() => {
      if (!isActiveRef.current) {
        speakAndThenListenRef.current(undefined, { isAutoStart: true });
      }
    }, 380);
    return () => window.clearTimeout(timer);
  }, [options.length, preferences.autoAnnounce, speechSupported]);

  // If browser blocked autoplay on launch, start reading on first non-interactive tap/key
  useEffect(() => {
    if (phase !== 'autoplay-blocked') return;

    const handleFirstGesture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, button, input, select, textarea, [role="dialog"]')) {
        return;
      }
      if (e instanceof KeyboardEvent && e.key !== ' ' && e.key !== 'Enter') {
        return;
      }
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      retryCountRef.current = 0;
      noSpeechRetriesRef.current = 0;
      speakAndThenListenRef.current();
    };

    window.addEventListener('pointerdown', handleFirstGesture);
    window.addEventListener('keydown', handleFirstGesture);
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [phase]);

  const listenAgain = useCallback(() => {
    retryCountRef.current = 0;
    noSpeechRetriesRef.current = 0;
    stopRecognition();
    stopSilently();
    setPendingExternalLink(null);
    setLastTranscript('');
    setInterimTranscript('');
    setIsActive(true);
    isActiveRef.current = true;
    beginListening(false);
  }, [beginListening, stopRecognition, stopSilently]);

  const startVoiceCommand = useCallback(() => {
    retryCountRef.current = 0;
    noSpeechRetriesRef.current = 0;
    if (isActiveRef.current && phaseRef.current === 'speaking') {
      listenAgain();
      return;
    }
    if (isActiveRef.current && phaseRef.current === 'autoplay-blocked') {
      speakAndThenListen();
      return;
    }
    if (isActiveRef.current) {
      stopVoiceCommand();
      return;
    }
    speakAndThenListen();
  }, [listenAgain, speakAndThenListen, stopVoiceCommand]);

  const repeatPrompt = useCallback(() => {
    retryCountRef.current = 0;
    noSpeechRetriesRef.current = 0;
    speakAndThenListen();
  }, [speakAndThenListen]);

  // Global keyboard shortcut: Alt+V toggles Voice Commands from anywhere; Escape closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        startVoiceCommand();
      } else if (e.key === 'Escape' && isActiveRef.current) {
        e.preventDefault();
        stopVoiceCommand();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startVoiceCommand, stopVoiceCommand]);

  useEffect(() => {
    return () => stopRecognition();
  }, [stopRecognition]);

  const value = useMemo<VoiceCommandContextValue>(
    () => ({
      isActive,
      phase,
      screenTitle,
      options,
      lastTranscript,
      interimTranscript,
      feedbackMessage,
      pendingExternalLink,
      startVoiceCommand,
      stopVoiceCommand,
      listenAgain,
      repeatPrompt,
      selectOptionByIndex,
      clearPendingExternalLink: () => setPendingExternalLink(null),
      registerScreen,
      clearScreen,
    }),
    [
      isActive,
      phase,
      screenTitle,
      options,
      lastTranscript,
      interimTranscript,
      feedbackMessage,
      pendingExternalLink,
      startVoiceCommand,
      stopVoiceCommand,
      listenAgain,
      repeatPrompt,
      selectOptionByIndex,
      registerScreen,
      clearScreen,
    ]
  );

  return (
    <VoiceCommandContext.Provider value={value}>
      {children}
    </VoiceCommandContext.Provider>
  );
};

export function useVoiceCommand(): VoiceCommandContextValue {
  const ctx = useContext(VoiceCommandContext);
  if (!ctx) {
    throw new Error('useVoiceCommand must be used within VoiceCommandProvider');
  }
  return ctx;
}

/**
 * Registers numbered voice options for the currently active screen.
 * Keeps latest callbacks in a ref so parent re-renders never interrupt an active session.
 */
export function useVoiceScreen(title: string, options: VoiceOption[]): void {
  const { registerScreen, clearScreen } = useVoiceCommand();
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const ownerIdRef = useRef<string>(`screen-${Math.random().toString(36).slice(2, 9)}`);

  const signature = `${title}|${options.map((o) => `${o.id}:${o.label}:${o.externalHref ?? ''}`).join(',')}`;

  useEffect(() => {
    const proxied: VoiceOption[] = optionsRef.current.map((opt, idx) => ({
      id: opt.id,
      label: opt.label,
      spokenLabel: opt.spokenLabel,
      externalHref: opt.externalHref,
      onSelect: () => optionsRef.current[idx]?.onSelect(),
    }));
    registerScreen(ownerIdRef.current, title, proxied);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, registerScreen, title]);

  useEffect(() => {
    const id = ownerIdRef.current;
    return () => clearScreen(id);
  }, [clearScreen]);
}
