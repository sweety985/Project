import type { SpeechLanguage } from '../types/platform';

export interface SpeechCallbacks {
  onStart?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onEnd?: () => void;
  onBlocked?: () => void;
  onError?: (reason: string) => void;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  readonly isFinal?: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex?: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

export interface ExtractedRecognitionResult {
  alternatives: string[];
  isFinal: boolean;
}

export function extractRecognitionAlternatives(
  event: SpeechRecognitionEventLike
): ExtractedRecognitionResult {
  const results = event.results;
  if (!results || results.length === 0) {
    return { alternatives: [], isFinal: false };
  }

  const startIndex = Math.min(event.resultIndex ?? results.length - 1, results.length - 1);
  const lastIndex = results.length - 1;
  const target = results[lastIndex] ?? results[startIndex];
  if (!target) {
    return { alternatives: [], isFinal: false };
  }

  const seen = new Set<string>();
  const alternatives: string[] = [];

  for (let i = 0; i < target.length; i += 1) {
    const raw = target[i]?.transcript?.trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      alternatives.push(raw);
    }
  }

  return {
    alternatives,
    isFinal: Boolean(target.isFinal),
  };
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function createSpeechRecognition(
  lang: SpeechLanguage,
  options?: { interimResults?: boolean; maxAlternatives?: number; continuous?: boolean }
): BrowserSpeechRecognition | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;
  const instance = new Ctor();
  instance.lang = lang;
  instance.continuous = options?.continuous ?? false;
  instance.interimResults = options?.interimResults ?? false;
  instance.maxAlternatives = options?.maxAlternatives ?? 5;
  return instance;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesWarmed = false;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const next = window.speechSynthesis.getVoices();
  if (next.length > 0) {
    cachedVoices = next;
  }
  return cachedVoices;
}

export function warmUpSpeechVoices(): void {
  if (voicesWarmed || !isSpeechSynthesisSupported()) return;
  voicesWarmed = true;
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      refreshVoices();
    });
  } catch {
    // Older browsers without addEventListener on speechSynthesis
    window.speechSynthesis.onvoiceschanged = () => {
      refreshVoices();
    };
  }
}

// Pre-warm immediately when module loads so first click responds quickly
if (typeof window !== 'undefined') {
  warmUpSpeechVoices();
}

function selectVoice(language: SpeechLanguage): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = cachedVoices.length > 0 ? cachedVoices : refreshVoices();
  if (!voices.length) return null;

  const langLower = language.toLowerCase();
  const prefix = langLower.split('-')[0];

  // Prioritize local (on-device) voices first to avoid remote TTS network latency
  return (
    voices.find((v) => v.localService && v.lang.toLowerCase() === langLower) ??
    voices.find((v) => v.localService && v.lang.toLowerCase().startsWith(prefix)) ??
    voices.find((v) => v.lang.toLowerCase() === langLower) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
    null
  );
}

let activeSpeakCleanup: (() => void) | null = null;

/**
 * Plays a gentle 2-note ascending cue right before opening the microphone so users
 * know exactly when to start speaking. Fails silently if Web Audio is unavailable.
 */
export function playListeningCue(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.07); // E5
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.18);
    osc.onended = () => {
      void ctx.close().catch(() => undefined);
    };
  } catch {
    // Silent fallback when audio context is blocked
  }
}

export function speakText(
  text: string,
  options: {
    rate: number;
    language: SpeechLanguage;
    detectAutoplayBlockedMs?: number;
  },
  callbacks?: SpeechCallbacks
): boolean {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onError?.('Speech playback is not supported in this browser.');
    return false;
  }

  const trimmed = text.trim();
  if (!trimmed) {
    callbacks?.onError?.('Nothing available to read aloud.');
    return false;
  }

  try {
    if (activeSpeakCleanup) {
      activeSpeakCleanup();
      activeSpeakCleanup = null;
    }

    const synth = window.speechSynthesis;
    // Only cancel when actually speaking or queued — unconditional cancel stalls Chrome/Safari
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const utterance = new window.SpeechSynthesisUtterance(trimmed);
    const rate = Math.min(1.8, Math.max(0.6, options.rate));
    utterance.lang = options.language;
    utterance.rate = rate;
    utterance.pitch = 1.0;

    const preferredVoice = selectVoice(options.language);
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    let started = false;
    let finished = false;
    let blockedTimer: number | null = null;
    let hangTimer: number | null = null;

    const clearTimers = () => {
      if (blockedTimer !== null) {
        window.clearTimeout(blockedTimer);
        blockedTimer = null;
      }
      if (hangTimer !== null) {
        window.clearTimeout(hangTimer);
        hangTimer = null;
      }
    };

    activeSpeakCleanup = clearTimers;

    const finishOnce = () => {
      if (finished) return;
      finished = true;
      clearTimers();
      callbacks?.onEnd?.();
    };

    const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
    const maxDurationMs = Math.max(5000, Math.round((wordCount * 720) / rate) + 2500);

    utterance.onstart = () => {
      started = true;
      if (blockedTimer !== null) {
        window.clearTimeout(blockedTimer);
        blockedTimer = null;
      }
      if (hangTimer === null) {
        hangTimer = window.setTimeout(finishOnce, maxDurationMs);
      }
      callbacks?.onStart?.();
    };
    utterance.onpause = () => callbacks?.onPause?.();
    utterance.onresume = () => callbacks?.onResume?.();
    utterance.onend = () => finishOnce();
    utterance.onerror = (ev) => {
      if (ev.error === 'interrupted' || ev.error === 'canceled') {
        finishOnce();
        return;
      }
      if (ev.error === 'not-allowed') {
        if (finished) return;
        finished = true;
        clearTimers();
        callbacks?.onBlocked?.();
        return;
      }
      if (finished) return;
      finished = true;
      clearTimers();
      callbacks?.onError?.('Speech playback could not complete. Please check audio output settings.');
    };

    if (options.detectAutoplayBlockedMs && options.detectAutoplayBlockedMs > 0) {
      blockedTimer = window.setTimeout(() => {
        if (!started && !finished && !synth.speaking) {
          finished = true;
          clearTimers();
          try {
            synth.cancel();
          } catch {
            // ignore
          }
          callbacks?.onBlocked?.();
        }
      }, options.detectAutoplayBlockedMs);
    } else {
      // Non-autoplay safety net in case browser silently drops onend
      hangTimer = window.setTimeout(finishOnce, maxDurationMs + 1500);
    }

    synth.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.('Unable to start browser speech playback.');
    return false;
  }
}

export function pauseSpeech(): void {
  if (!isSpeechSynthesisSupported()) return;
  if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech(): void {
  if (!isSpeechSynthesisSupported()) return;
  if (window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

export function stopSpeech(): void {
  if (activeSpeakCleanup) {
    activeSpeakCleanup();
    activeSpeakCleanup = null;
  }
  if (!isSpeechSynthesisSupported()) return;
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    window.speechSynthesis.cancel();
  }
}
