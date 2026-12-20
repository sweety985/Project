import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Mic,
  MicOff,
  ArrowRight,
  Volume2,
  Square,
  PhoneCall,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceCommand, useVoiceScreen } from '../../context/VoiceCommandContext';
import { EXTERNAL_LINKS } from '../../config/externalLinks';
import { GTFS_ROUTES, GTFS_STOPS } from '../../data/routecueData';
import { getAllDemoInstitutions, institutionAdapter } from '../../services/institutionService';
import { createSpeechRecognition } from '../../services/speechService';
import { ErrorNotice } from '../ui/Primitives';
import type { AccessibilityMode, ModuleId } from '../../types/platform';

interface HomeHubProps {
  onNavigate: (module: ModuleId, context?: { routeId?: string; sampleDocId?: string }) => void;
  onQuickConnect: (rawCode: string, source?: 'manual' | 'qr' | 'nfc') => Promise<string | null>;
  isConnecting: boolean;
}

interface SearchResult {
  id: string;
  kind: 'Institution' | 'Route' | 'Stop' | 'Module';
  title: string;
  subtitle: string;
  href?: string;
  action?: () => void;
}

const BusPinIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="9" width="19" height="19" rx="4" stroke="currentColor" strokeWidth="2.2" />
    <path d="M7 16h19" stroke="currentColor" strokeWidth="2" />
    <path d="M11 9.5V7.5h11v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="11.5" cy="23.5" r="1.4" fill="currentColor" />
    <circle cx="21.5" cy="23.5" r="1.4" fill="currentColor" />
    <path d="M11 28v3M22 28v3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path
      d="M29 19c-3.1 0-5.5 2.4-5.5 5.4 0 3.9 5.5 9.1 5.5 9.1s5.5-5.2 5.5-9.1c0-3-2.4-5.4-5.5-5.4Z"
      fill="var(--surface-primary)"
      stroke="currentColor"
      strokeWidth="2.1"
    />
    <circle cx="29" cy="24.2" r="1.8" fill="currentColor" />
  </svg>
);

const DocWaveIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <path
      d="M9 7a2.5 2.5 0 0 1 2.5-2.5h10.8L29 11.2v21.3a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 9 32.5V7Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M22 4.5V11h6.8" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M13.5 16h8M13.5 20.5h7M13.5 25h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M23.5 22v6" />
      <path d="M27.5 19v12" />
      <path d="M31.5 21.5v7" />
      <path d="M35 23.5v3" />
    </g>
  </svg>
);

const MODE_BUTTONS: Array<{ id: AccessibilityMode; label: string }> = [
  { id: 'audio-first', label: 'Audio-First' },
  { id: 'visual-first', label: 'Visual-First' },
  { id: 'high-contrast', label: 'Combined' },
];

export const HomeHub: React.FC<HomeHubProps> = ({
  onNavigate,
  onQuickConnect,
  isConnecting,
}) => {
  const {
    preferences,
    setMode,
    recognitionSupported,
    speechSupported,
    isSpeaking,
    speak,
    stop,
    notify,
    announce,
  } = useAccessibility();
  const { startVoiceCommand } = useVoiceCommand();

  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const recognitionRef = useRef<ReturnType<typeof createSpeechRecognition>>(null);

  const demoInstitutions = useMemo(() => getAllDemoInstitutions(), []);
  const demoCodeSet = useMemo(
    () => new Set(institutionAdapter.listDemoCodes().map((c) => c.toUpperCase())),
    []
  );

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: SearchResult[] = [];

    demoInstitutions.forEach((inst) => {
      if (
        inst.code.toLowerCase().includes(q) ||
        inst.name.toLowerCase().includes(q) ||
        inst.city.toLowerCase().includes(q)
      ) {
        results.push({
          id: `inst-${inst.code}`,
          kind: 'Institution',
          title: `${inst.shortName} (${inst.code})`,
          subtitle: inst.city,
          action: () => {
            setSearchQuery('');
            void onQuickConnect(inst.code, 'manual');
          },
        });
      }
    });

    GTFS_ROUTES.forEach((route) => {
      if (
        route.route_short_name.toLowerCase().includes(q) ||
        route.route_long_name.toLowerCase().includes(q) ||
        q.includes('bus')
      ) {
        results.push({
          id: `route-${route.route_id}`,
          kind: 'Route',
          title: `Route ${route.route_short_name} — ${route.route_long_name}`,
          subtitle: 'Opens RouteCue',
          href: EXTERNAL_LINKS.routeCue,
        });
      }
    });

    GTFS_STOPS.forEach((stop) => {
      if (
        stop.stop_name.toLowerCase().includes(q) ||
        stop.stop_code.toLowerCase().includes(q)
      ) {
        results.push({
          id: `stop-${stop.stop_id}`,
          kind: 'Stop',
          title: stop.stop_name,
          subtitle: `${stop.stop_code} · Opens RouteCue`,
          href: EXTERNAL_LINKS.routeCue,
        });
      }
    });

    const mods: Array<{ id: ModuleId; title: string; keys: string; subtitle: string; href?: string }> = [
      { id: 'routecue', title: 'RouteCue', keys: 'transit bus route navigation map', subtitle: 'Mobility & transit navigation', href: EXTERNAL_LINKS.routeCue },
      { id: 'content', title: 'Accessible Content', keys: 'document audio convert summary pdf', subtitle: 'AI document & audio converter', href: EXTERNAL_LINKS.accessibleContent },
      { id: 'communication', title: 'Communication', keys: 'speak listen sign stt tts isl mic', subtitle: 'Speak, Listen & Sign' },
      { id: 'education', title: 'Education', keys: 'lesson learn study video audio science math', subtitle: 'Hear, Read or Video' },
      { id: 'emergency', title: 'Emergency (112)', keys: 'emergency 112 108 100 101 police ambulance fire help sos', subtitle: 'Instant helplines & assistance' },
    ];
    mods.forEach((mod) => {
      if (mod.title.toLowerCase().includes(q) || mod.keys.includes(q)) {
        results.push({
          id: `mod-${mod.id}`,
          kind: 'Module',
          title: mod.title,
          subtitle: mod.subtitle,
          href: mod.href,
          action: mod.href
            ? undefined
            : () => {
                setSearchQuery('');
                onNavigate(mod.id);
              },
        });
      }
    });

    return results.slice(0, 6);
  }, [demoInstitutions, onNavigate, onQuickConnect, searchQuery]);

  const handleVoiceSearch = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    if (!recognitionSupported) {
      notify('Voice Unavailable', 'Type a search term or quick code instead.', 'warning');
      return;
    }
    const recognition = createSpeechRecognition(preferences.speechLanguage);
    if (!recognition) return;
    recognitionRef.current = recognition;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setSearchQuery(transcript);
        announce(`Heard: ${transcript}`);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      notify('Microphone Unavailable', 'Type your search instead.', 'warning');
    };
    recognition.onend = () => setIsListening(false);
    try {
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnectError(null);
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const normalized = trimmed.toUpperCase().replace(/\s+/g, '-');
    if (
      demoCodeSet.has(normalized) ||
      trimmed.toLowerCase().startsWith('uap://connect/') ||
      trimmed.includes('connect=')
    ) {
      const err = await onQuickConnect(trimmed, 'manual');
      if (err) {
        setConnectError(err);
      } else {
        setSearchQuery('');
      }
      return;
    }
    if (searchResults.length === 1 && searchResults[0].action) {
      searchResults[0].action();
    }
  };

  const handleReadScreen = () => {
    if (isSpeaking) {
      stop();
      return;
    }
    startVoiceCommand();
  };

  useVoiceScreen('Home', [
    {
      id: 'home-routecue',
      label: 'RouteCue',
      spokenLabel: 'RouteCue bus navigation',
      externalHref: EXTERNAL_LINKS.routeCue,
      onSelect: () => undefined,
    },
    {
      id: 'home-content',
      label: 'Accessible Content',
      spokenLabel: 'Accessible Content converter',
      externalHref: EXTERNAL_LINKS.accessibleContent,
      onSelect: () => undefined,
    },
    {
      id: 'home-comm',
      label: 'Communication',
      spokenLabel: 'Communication',
      onSelect: () => onNavigate('communication'),
    },
    {
      id: 'home-edu',
      label: 'Education',
      spokenLabel: 'Education',
      onSelect: () => onNavigate('education'),
    },
    {
      id: 'home-emergency',
      label: 'Emergency (112)',
      spokenLabel: 'Emergency numbers',
      onSelect: () => onNavigate('emergency'),
    },
  ]);

  return (
    <div className="mx-auto max-w-[820px] flex flex-col items-center gap-6 sm:gap-8 pt-2 sm:pt-6 pb-8">
      {/* Core Element 1: Hero Headline + Mode Toggle + Unified Search / Quick Code */}
      <section className="w-full flex flex-col items-center gap-4 sm:gap-5 text-center">
        <h1 className="font-display text-[30px] sm:text-[40px] leading-[1.14] font-extrabold tracking-tight text-[var(--text-primary)]">
          Your World,
          <br className="sm:hidden" />{' '}
          Without Barriers.
        </h1>

        <div
          role="group"
          aria-label="Accessibility mode switcher"
          className="w-full max-w-[360px] grid grid-cols-3 p-1 rounded-full"
          style={{
            backgroundColor: 'var(--surface-secondary)',
            border: 'var(--control-border-width) solid var(--border-subtle)',
          }}
        >
          {MODE_BUTTONS.map((btn) => {
            const active = preferences.mode === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(btn.id)}
                className="min-h-[40px] px-2 rounded-full text-[13px] whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                  color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  fontWeight: active ? 700 : 500,
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="w-full max-w-[600px] relative text-left">
          <form onSubmit={(e) => void handleSubmit(e)}>
            <label htmlFor="home-search-input" className="sr-only">
              Search or enter quick code
            </label>
            <div
              className="flex items-center gap-2.5 rounded-full px-4 sm:px-5 min-h-[52px]"
              style={{
                backgroundColor: 'var(--surface-primary)',
                border: 'var(--control-border-width) solid var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Search className="w-5 h-5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                id="home-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (connectError) setConnectError(null);
                }}
                placeholder={isConnecting ? 'Connecting…' : 'Search or enter quick code...'}
                className="flex-1 min-w-0 bg-transparent text-[15px] sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none py-2.5"
              />
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
                aria-pressed={isListening}
                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:bg-[var(--surface-secondary)]"
                style={{
                  backgroundColor: isListening ? 'var(--accent-primary)' : 'transparent',
                  color: isListening ? 'var(--accent-primary-fg)' : 'var(--text-muted)',
                }}
              >
                {isListening ? (
                  <MicOff className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Mic className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </form>

          {searchQuery.trim().length > 0 && (
            <div
              role="region"
              aria-label="Search results"
              className="absolute left-0 right-0 mt-2 z-20 rounded-2xl overflow-hidden shadow-xl"
              style={{
                backgroundColor: 'var(--surface-primary)',
                border: 'var(--card-border-width) solid var(--border-strong)',
              }}
            >
              {searchResults.length > 0 ? (
                <ul className="divide-y divide-[var(--border-subtle)]" role="list">
                  {searchResults.map((item) => (
                    <li key={item.id}>
                      {item.href ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setSearchQuery('')}
                          className="w-full text-left px-4 py-3 hover:bg-[var(--surface-secondary)] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                              {item.kind}
                            </p>
                            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              {item.subtitle}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={item.action}
                          className="w-full text-left px-4 py-3 hover:bg-[var(--surface-secondary)] flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                              {item.kind}
                            </p>
                            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              {item.subtitle}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-4 text-xs text-[var(--text-secondary)]">
                  No matches found. Try another keyword.
                </div>
              )}
            </div>
          )}

          {connectError && (
            <div className="mt-2">
              <ErrorNotice
                title="Code Not Found"
                message={connectError}
                onDismiss={() => setConnectError(null)}
              />
            </div>
          )}
        </div>
      </section>

      {/* Core Element 2: Two Clean Action Cards (identical crisp design on mobile & desktop) */}
      <section
        aria-label="Primary actions"
        className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6"
      >
        <article className="uap-card rounded-3xl px-6 py-7 flex flex-col items-center text-center gap-3.5">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--text-primary)' }}
          >
            <BusPinIcon className="w-9 h-9" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] leading-tight">
              RouteCue
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Mobility &amp; transit navigation
            </p>
          </div>
          <a
            href={EXTERNAL_LINKS.routeCue}
            target="_blank"
            rel="noopener noreferrer"
            className="uap-btn-primary mt-2 w-full min-h-[48px] rounded-xl px-5 inline-flex items-center justify-center gap-2 text-base font-semibold"
          >
            <span>Start Navigation</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </article>

        <article className="uap-card rounded-3xl px-6 py-7 flex flex-col items-center text-center gap-3.5">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--text-primary)' }}
          >
            <DocWaveIcon className="w-9 h-9" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] leading-tight">
              Accessible Content
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              AI document &amp; audio converter
            </p>
          </div>
          <a
            href={EXTERNAL_LINKS.accessibleContent}
            target="_blank"
            rel="noopener noreferrer"
            className="uap-btn-primary mt-2 w-full min-h-[48px] rounded-xl px-5 inline-flex items-center justify-center gap-2 text-base font-semibold"
          >
            <span>Convert Content</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </article>
      </section>

      {/* Core Element 3: Read Screen + Quick Emergency Pill */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleReadScreen}
          disabled={!speechSupported && !isSpeaking}
          className="min-h-[48px] px-7 rounded-full inline-flex items-center justify-center gap-2 text-sm font-bold cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: 'var(--surface-primary)',
            color: 'var(--text-primary)',
            border: '2px solid var(--accent-primary)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {isSpeaking ? (
            <>
              <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>Stop Reading</span>
            </>
          ) : (
            <>
              <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Read Screen</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('emergency')}
          className="min-h-[48px] px-6 rounded-full inline-flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            color: 'var(--status-danger-fg)',
            border: '1.5px solid var(--status-danger-border)',
          }}
        >
          <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Emergency</span>
        </button>
      </div>
    </div>
  );
};
