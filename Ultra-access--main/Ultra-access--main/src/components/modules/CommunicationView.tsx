import React, { useRef, useState } from 'react';
import { Volume2, Mic, MicOff, Hand, PhoneCall } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceScreen } from '../../context/VoiceCommandContext';
import { COMMUNICATION_QUICK_PHRASES } from '../../data/modulePreviews';
import { createSpeechRecognition } from '../../services/speechService';
import { Button, Card } from '../ui/Primitives';

type CommMode = 'speak' | 'listen' | 'sign';

interface CommunicationViewProps {
  onOpenEmergency: () => void;
}

export const CommunicationView: React.FC<CommunicationViewProps> = ({ onOpenEmergency }) => {
  const {
    speak,
    speechSupported,
    recognitionSupported,
    preferences,
    notify,
    announce,
  } = useAccessibility();

  const [commMode, setCommMode] = useState<CommMode>('speak');
  const [customPhrase, setCustomPhrase] = useState('');
  const [captionText, setCaptionText] = useState(COMMUNICATION_QUICK_PHRASES[0].english);
  const [activeChipId, setActiveChipId] = useState<string>(COMMUNICATION_QUICK_PHRASES[0].id);
  const [listening, setListening] = useState(false);
  const recRef = useRef<ReturnType<typeof createSpeechRecognition>>(null);

  const activePhrase =
    COMMUNICATION_QUICK_PHRASES.find((p) => p.id === activeChipId) ??
    COMMUNICATION_QUICK_PHRASES[0];

  const stopListening = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
    }
    setListening(false);
  };

  const toggleListen = () => {
    if (listening) {
      stopListening();
      return;
    }
    if (!recognitionSupported) {
      notify(
        'Microphone Unavailable',
        'Voice input is not supported in this browser. Switch to Speak to type instead.',
        'warning'
      );
      return;
    }
    const rec = createSpeechRecognition(preferences.speechLanguage);
    if (!rec) return;
    recRef.current = rec;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript ?? '';
      if (text) {
        setCaptionText(text);
        announce(`Heard: ${text}`);
      }
    };
    rec.onerror = () => {
      setListening(false);
      notify('Voice Error', 'Could not capture microphone audio.', 'warning');
    };
    rec.onend = () => setListening(false);
    try {
      setListening(true);
      announce('Listening started.');
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleChipTap = (phraseId: string) => {
    const phrase = COMMUNICATION_QUICK_PHRASES.find((p) => p.id === phraseId);
    if (!phrase) return;
    setActiveChipId(phrase.id);
    const text = preferences.speechLanguage === 'hi-IN' ? phrase.hindi : phrase.english;
    setCaptionText(text);
    if (commMode !== 'sign' && speechSupported) {
      speak(text, phrase.chipLabel);
    } else {
      announce(text);
    }
  };

  const handleTypeSpeak = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customPhrase.trim();
    if (!text) return;
    setCaptionText(text);
    if (speechSupported) {
      speak(text, 'Typed message');
    } else {
      announce(`Caption updated: ${text}`);
    }
  };

  useVoiceScreen('Communication', [
    {
      id: 'comm-speak',
      label: 'Speak mode',
      spokenLabel: 'Speak mode',
      onSelect: () => {
        stopListening();
        setCommMode('speak');
      },
    },
    {
      id: 'comm-listen',
      label: 'Listen mode',
      spokenLabel: 'Listen with microphone',
      onSelect: () => {
        setCommMode('listen');
        if (!listening) toggleListen();
      },
    },
    {
      id: 'comm-sign',
      label: 'Sign cues',
      spokenLabel: 'Sign cues',
      onSelect: () => {
        stopListening();
        setCommMode('sign');
      },
    },
    ...COMMUNICATION_QUICK_PHRASES.slice(0, 3).map((phrase) => ({
      id: `comm-phrase-${phrase.id}`,
      label: phrase.chipLabel,
      spokenLabel: phrase.chipLabel,
      onSelect: () => handleChipTap(phrase.id),
    })),
    {
      id: 'comm-emergency',
      label: 'Emergency',
      spokenLabel: 'Emergency numbers',
      onSelect: onOpenEmergency,
    },
  ]);

  return (
    <div className="mx-auto max-w-[680px] flex flex-col gap-5 pt-1">
      {/* Zone 1: Mode Toggle (Speak | Listen | Sign) */}
      <div
        role="tablist"
        aria-label="Communication mode"
        className="grid grid-cols-3 p-1 rounded-full"
        style={{
          backgroundColor: 'var(--surface-secondary)',
          border: 'var(--control-border-width) solid var(--border-subtle)',
        }}
      >
        {(
          [
            { id: 'speak', label: 'Speak', icon: Volume2 },
            { id: 'listen', label: 'Listen', icon: Mic },
            { id: 'sign', label: 'Sign', icon: Hand },
          ] as Array<{ id: CommMode; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = commMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setCommMode(tab.id);
                stopListening();
              }}
              className="min-h-[44px] px-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
              }}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Zone 2: Primary Action Stage */}
      <Card
        padding="lg"
        className="min-h-[270px] flex flex-col items-center justify-center gap-5 text-center"
      >
        {commMode === 'speak' && (
          <>
            <p
              role="status"
              aria-live="polite"
              className="font-display text-xl sm:text-2xl font-bold leading-snug text-[var(--text-primary)] max-w-lg"
            >
              {captionText}
            </p>

            <form onSubmit={handleTypeSpeak} className="w-full flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="comm-type-speak" className="sr-only">
                Type a message to speak aloud
              </label>
              <input
                id="comm-type-speak"
                type="text"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                placeholder="Type & speak anything…"
                className="uap-input flex-1 min-h-[48px] rounded-xl px-4 text-base"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!customPhrase.trim()}
              >
                <Volume2 className="w-5 h-5" aria-hidden="true" />
                <span>Speak</span>
              </Button>
            </form>
          </>
        )}

        {commMode === 'listen' && (
          <>
            <button
              type="button"
              onClick={toggleListen}
              aria-pressed={listening}
              aria-label={listening ? 'Stop listening' : 'Tap to listen with microphone'}
              className="w-24 h-24 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: listening ? 'var(--status-danger-fg)' : 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
                boxShadow: 'var(--shadow-card-hover)',
              }}
            >
              {listening ? (
                <MicOff className="w-10 h-10" aria-hidden="true" />
              ) : (
                <Mic className="w-10 h-10" aria-hidden="true" />
              )}
            </button>

            <div className="space-y-2 max-w-lg">
              <p className="text-xs font-bold text-[var(--text-muted)]">
                {listening
                  ? 'Listening… speak now'
                  : recognitionSupported
                    ? 'Tap mic for live captions'
                    : 'Speech input not supported in this browser'}
              </p>
              <p
                role="status"
                aria-live="polite"
                className="font-display text-xl sm:text-2xl font-bold leading-snug text-[var(--text-primary)]"
              >
                {captionText}
              </p>
            </div>
          </>
        )}

        {commMode === 'sign' && (
          <>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              aria-hidden="true"
            >
              <Hand className="w-10 h-10" />
            </div>

            <div className="space-y-2 max-w-md">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {activePhrase.chipLabel}
              </h2>
              <p className="text-base font-medium text-[var(--text-primary)] leading-relaxed">
                {activePhrase.signCue}
              </p>
              <p className="text-xs text-[var(--text-muted)]">{activePhrase.hindi}</p>
            </div>
          </>
        )}

        {activePhrase.category === 'Emergency' && (
          <button
            type="button"
            onClick={onOpenEmergency}
            className="min-h-[42px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              color: 'var(--status-danger-fg)',
              border: '1px solid var(--status-danger-border)',
            }}
          >
            <PhoneCall className="w-4 h-4" aria-hidden="true" />
            <span>Open Emergency Numbers</span>
          </button>
        )}
      </Card>

      {/* Zone 3: Swipeable Everyday Quick-Phrase Chips */}
      <section aria-label="Everyday quick phrases" className="space-y-2">
        <p className="text-xs font-bold text-[var(--text-muted)] px-1">Quick phrases</p>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 snap-x">
          {COMMUNICATION_QUICK_PHRASES.map((phrase) => {
            const active = phrase.id === activeChipId;
            return (
              <button
                key={phrase.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleChipTap(phrase.id)}
                className="snap-start min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-primary)',
                  color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                }}
              >
                {phrase.chipLabel}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
