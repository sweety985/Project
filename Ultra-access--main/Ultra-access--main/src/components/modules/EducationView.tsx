import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Mic,
  MicOff,
  Headphones,
  BookOpen,
  Video,
  Play,
  Pause,
  Square,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  Volume2,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceScreen } from '../../context/VoiceCommandContext';
import {
  EDUCATION_TOPICS,
  type EducationDiagramKey,
  type EducationTopic,
} from '../../data/modulePreviews';
import { createSpeechRecognition } from '../../services/speechService';
import { Button, Card } from '../ui/Primitives';

type LearnMode = 'hear' | 'read' | 'video';

/** Clean inline diagrams styled with exact forest green, sage & cream tokens */
const TopicDiagram: React.FC<{ diagramKey: EducationDiagramKey }> = ({ diagramKey }) => {
  if (diagramKey === 'photosynthesis') {
    return (
      <svg viewBox="0 0 360 170" fill="none" role="img" aria-label="Leaf absorbing sunlight, air, and water to release oxygen" className="w-full max-w-[360px] h-auto mx-auto">
        <rect width="360" height="170" rx="16" fill="var(--accent-soft)" />
        {/* Sun */}
        <circle cx="72" cy="54" r="20" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.5" />
        <path d="M98 62l34 14" stroke="var(--accent-primary)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 4" />
        <text x="72" y="92" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700">Sunlight</text>
        {/* Leaf */}
        <path d="M180 128c-34-12-46-52-18-76 30-26 68-8 72 28 3 32-24 58-54 48Z" fill="var(--accent-primary)" />
        <path d="M158 118l48-48" stroke="var(--accent-primary-fg)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Water */}
        <text x="180" y="152" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700">Water + CO₂ In</text>
        {/* Oxygen out */}
        <path d="M242 74l36-16" stroke="var(--accent-primary)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="294" cy="52" r="18" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.5" />
        <text x="294" y="56" textAnchor="middle" fill="var(--accent-primary)" fontSize="12" fontWeight="800">O₂</text>
        <text x="294" y="88" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700">Oxygen</text>
      </svg>
    );
  }

  if (diagramKey === 'first-aid') {
    return (
      <svg viewBox="0 0 360 170" fill="none" role="img" aria-label="Three step first aid flow: Check Safety, Cool or Clean, Call 112" className="w-full max-w-[360px] h-auto mx-auto">
        <rect width="360" height="170" rx="16" fill="var(--accent-soft)" />
        {[
          { x: 30, num: '1', label: 'Safe Area' },
          { x: 134, num: '2', label: 'Cool / Clean' },
          { x: 238, num: '3', label: 'Call 112' },
        ].map((step, i) => (
          <g key={step.num}>
            <rect x={step.x} y="42" width="92" height="86" rx="14" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.5" />
            <circle cx={step.x + 46} cy="72" r="16" fill="var(--accent-primary)" />
            <text x={step.x + 46} y="77" textAnchor="middle" fill="var(--accent-primary-fg)" fontSize="14" fontWeight="800">{step.num}</text>
            <text x={step.x + 46} y="110" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">{step.label}</text>
            {i < 2 && (
              <path d={`M${step.x + 94} 85h8`} stroke="var(--accent-primary)" strokeWidth="2.5" strokeLinecap="round" />
            )}
          </g>
        ))}
      </svg>
    );
  }

  if (diagramKey === 'budgeting') {
    return (
      <svg viewBox="0 0 360 170" fill="none" role="img" aria-label="50 percent needs, 30 percent wants, 20 percent savings bar" className="w-full max-w-[360px] h-auto mx-auto">
        <rect width="360" height="170" rx="16" fill="var(--accent-soft)" />
        <rect x="30" y="60" width="150" height="44" rx="10" fill="var(--accent-primary)" />
        <text x="105" y="87" textAnchor="middle" fill="var(--accent-primary-fg)" fontSize="15" fontWeight="800">50%</text>
        <text x="105" y="128" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Needs</text>

        <rect x="186" y="60" width="84" height="44" rx="10" fill="var(--text-secondary)" />
        <text x="228" y="87" textAnchor="middle" fill="var(--surface-primary)" fontSize="14" fontWeight="800">30%</text>
        <text x="228" y="128" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Wants</text>

        <rect x="276" y="60" width="54" height="44" rx="10" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.5" />
        <text x="303" y="87" textAnchor="middle" fill="var(--accent-primary)" fontSize="13" fontWeight="800">20%</text>
        <text x="303" y="128" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Save</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 170" fill="none" role="img" aria-label="Device sending data packets to a server and back" className="w-full max-w-[360px] h-auto mx-auto">
      <rect width="360" height="170" rx="16" fill="var(--accent-soft)" />
      <rect x="34" y="54" width="66" height="62" rx="10" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.5" />
      <text x="67" y="90" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">You</text>
      <rect x="260" y="54" width="66" height="62" rx="10" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.5" />
      <text x="293" y="90" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Server</text>
      {[128, 166, 204].map((x) => (
        <rect key={x} x={x} y="73" width="24" height="24" rx="6" fill="var(--accent-primary)" />
      ))}
      <text x="180" y="128" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="700">Small Data Packets</text>
    </svg>
  );
};

function buildUserAiPrompt(topic: string, mode: LearnMode, languageLabel: string): string {
  if (mode === 'hear') {
    return `Explain "${topic}" as a friendly, clear 2-minute spoken audio script in ${languageLabel}. Use short sentences, everyday examples, and finish with a 1-sentence recap.`;
  }
  if (mode === 'video') {
    return `Create an easy visual storyboard for "${topic}" in ${languageLabel}: break it into 4 short scenes with a simple visual description and a 1-line caption for each scene.`;
  }
  return `Teach me "${topic}" in ${languageLabel} using simple plain language: start with a 1-line summary, then 4 short bullet key points, and 1 quick everyday example.`;
}

export const EducationView: React.FC = () => {
  const {
    preferences,
    speak,
    pause,
    resume,
    stop,
    isSpeaking,
    isPaused,
    speechSupported,
    recognitionSupported,
    notify,
    announce,
  } = useAccessibility();

  const [query, setQuery] = useState('');
  const [submittedTopic, setSubmittedTopic] = useState('');
  const [selectedBuiltIn, setSelectedBuiltIn] = useState<EducationTopic>(EDUCATION_TOPICS[0]);
  const [learnMode, setLearnMode] = useState<LearnMode>('hear');
  const [slideIndex, setSlideIndex] = useState(0);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<ReturnType<typeof createSpeechRecognition>>(null);

  const isCustomTopic = submittedTopic.trim().length > 0;
  const activeTopicName = isCustomTopic ? submittedTopic.trim() : selectedBuiltIn.title;

  const languageLabel =
    preferences.speechLanguage === 'hi-IN' ? 'simple Hindi (or Hinglish)' : 'simple English';

  const aiPrompt = useMemo(
    () => buildUserAiPrompt(activeTopicName, learnMode, languageLabel),
    [activeTopicName, learnMode, languageLabel]
  );

  const aiLinks = useMemo(() => {
    const encoded = encodeURIComponent(aiPrompt);
    return {
      chatgpt: `https://chatgpt.com/?q=${encoded}`,
      perplexity: `https://www.perplexity.ai/search?q=${encoded}`,
      gemini: `https://gemini.google.com/app`,
      youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(
        isCustomTopic ? `${activeTopicName} simple explanation` : selectedBuiltIn.youtubeQuery
      )}`,
    };
  }, [activeTopicName, aiPrompt, isCustomTopic, selectedBuiltIn.youtubeQuery]);

  const handleVoiceSearch = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    if (!recognitionSupported) {
      notify('Voice Unavailable', 'Type any topic you want to learn instead.', 'warning');
      return;
    }
    const rec = createSpeechRecognition(preferences.speechLanguage);
    if (!rec) return;
    recRef.current = rec;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript ?? '';
      if (text) {
        setQuery(text);
        setSubmittedTopic(text);
        announce(`Ready to learn ${text}. Choose Hear, Read, or Video.`);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    try {
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    stop();
    // Match starter topic cleanly if user types one
    const match = EDUCATION_TOPICS.find(
      (t) =>
        t.chipLabel.toLowerCase() === trimmed.toLowerCase() ||
        t.title.toLowerCase().includes(trimmed.toLowerCase())
    );
    if (match) {
      setSelectedBuiltIn(match);
      setSubmittedTopic('');
      setSlideIndex(0);
      announce(`Loaded ${match.title}. Choose Hear, Read, or Video.`);
    } else {
      setSubmittedTopic(trimmed);
      announce(`Ready to open ${trimmed} in your own AI. Choose Hear, Read, or Video.`);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      setCopiedPrompt(true);
      notify('Prompt Copied', 'Paste into Gemini, Claude, or any AI you use.', 'success');
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      notify('Copy Failed', 'Select and copy the prompt manually.', 'warning');
    }
  };

  const handleToggleAudio = () => {
    if (isSpeaking && !isPaused) {
      pause();
      return;
    }
    if (isSpeaking && isPaused) {
      resume();
      return;
    }
    speak(
      isCustomTopic
        ? aiPrompt
        : `${selectedBuiltIn.title}. ${selectedBuiltIn.audioScript}`,
      activeTopicName
    );
  };

  const currentSlide = selectedBuiltIn.videoSlides[slideIndex] ?? selectedBuiltIn.videoSlides[0];

  useVoiceScreen('Education', [
    {
      id: 'edu-hear',
      label: 'Hear summary',
      spokenLabel: 'Hear mode',
      onSelect: () => {
        stop();
        setLearnMode('hear');
      },
    },
    {
      id: 'edu-read',
      label: 'Read notes',
      spokenLabel: 'Read mode',
      onSelect: () => {
        stop();
        setLearnMode('read');
      },
    },
    {
      id: 'edu-video',
      label: 'Video slides',
      spokenLabel: 'Video mode',
      onSelect: () => {
        stop();
        setLearnMode('video');
      },
    },
    ...EDUCATION_TOPICS.map((topic) => ({
      id: `edu-topic-${topic.id}`,
      label: topic.chipLabel,
      spokenLabel: topic.title,
      onSelect: () => {
        stop();
        setSubmittedTopic('');
        setQuery('');
        setSelectedBuiltIn(topic);
        setSlideIndex(0);
      },
    })),
  ]);

  return (
    <div className="mx-auto max-w-[700px] flex flex-col gap-5 pt-1">
      {/* 1. Search Any Topic + Starter Chips */}
      <section className="space-y-2.5" aria-label="Search a learning topic">
        <form onSubmit={handleSearchSubmit}>
          <label htmlFor="edu-topic-search" className="sr-only">
            What do you want to learn?
          </label>
          <div
            className="flex items-center gap-2 rounded-full px-4 min-h-[52px]"
            style={{
              backgroundColor: 'var(--surface-primary)',
              border: 'var(--control-border-width) solid var(--border-strong)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <Search className="w-5 h-5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              id="edu-topic-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What do you want to learn?"
              className="flex-1 min-w-0 bg-transparent text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none py-2"
            />
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label={listening ? 'Stop voice search' : 'Speak a topic'}
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: listening ? 'var(--accent-primary)' : 'transparent',
                color: listening ? 'var(--accent-primary-fg)' : 'var(--text-muted)',
              }}
            >
              {listening ? <MicOff className="w-5 h-5" aria-hidden="true" /> : <Mic className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {EDUCATION_TOPICS.map((topic) => {
            const active = !isCustomTopic && selectedBuiltIn.id === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  stop();
                  setSubmittedTopic('');
                  setQuery('');
                  setSelectedBuiltIn(topic);
                  setSlideIndex(0);
                }}
                className="min-h-[38px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-primary)',
                  color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                }}
              >
                {topic.chipLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Perception Picker: Hear | Read | Video */}
      <div
        role="tablist"
        aria-label="How would you like to learn?"
        className="grid grid-cols-3 p-1 rounded-full"
        style={{
          backgroundColor: 'var(--surface-secondary)',
          border: 'var(--control-border-width) solid var(--border-subtle)',
        }}
      >
        {(
          [
            { id: 'hear', label: 'Hear', icon: Headphones },
            { id: 'read', label: 'Read', icon: BookOpen },
            { id: 'video', label: 'Video', icon: Video },
          ] as Array<{ id: LearnMode; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = learnMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                stop();
                setLearnMode(tab.id);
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

      {/* 3A. Custom Topic -> Open directly in the USER'S OWN AI (zero API keys needed) */}
      {isCustomTopic ? (
        <Card padding="lg" className="space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[var(--text-muted)]">
              Uses your own AI · {learnMode === 'hear' ? 'Audio script' : learnMode === 'video' ? 'Visual storyboard' : 'Simple notes'}
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {activeTopicName}
            </h2>
          </div>

          <div
            className="rounded-xl p-4 text-sm leading-relaxed text-[var(--text-primary)]"
            style={{
              backgroundColor: 'var(--surface-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {aiPrompt}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href={aiLinks.chatgpt}
              target="_blank"
              rel="noopener noreferrer"
              className="uap-btn-primary min-h-[46px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Open in ChatGPT</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>

            <a
              href={aiLinks.perplexity}
              target="_blank"
              rel="noopener noreferrer"
              className="uap-btn-secondary min-h-[46px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Open in Perplexity</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>

            {learnMode === 'video' && (
              <a
                href={aiLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="uap-btn-secondary min-h-[46px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <Video className="w-4 h-4" aria-hidden="true" />
                <span>YouTube Videos</span>
              </a>
            )}

            <Button variant="soft" onClick={() => void handleCopyPrompt()}>
              {copiedPrompt ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              <span>{copiedPrompt ? 'Copied' : 'Copy for Gemini / Claude'}</span>
            </Button>
          </div>
        </Card>
      ) : (
        /* 3B. Starter Topic -> Built-in Hear / Read / Video Player */
        <Card padding="lg" className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[var(--text-muted)]">{selectedBuiltIn.category}</p>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                {selectedBuiltIn.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyPrompt()}
              className="min-h-[38px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-soft-fg)',
              }}
              title="Copy prompt to ask your own AI for deeper learning"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>Ask my AI</span>
            </button>
          </div>

          {learnMode === 'hear' && (
            <div className="space-y-4">
              <div
                className="flex items-center gap-3 rounded-2xl p-3.5"
                style={{
                  backgroundColor: 'var(--surface-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  disabled={!speechSupported}
                  onClick={handleToggleAudio}
                  aria-label={isSpeaking && !isPaused ? 'Pause audio' : 'Play lesson audio'}
                  className="min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  {isSpeaking && !isPaused ? (
                    <Pause className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
                  )}
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label="Stop audio"
                    className="min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center hover:bg-black/10 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  </button>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {isSpeaking ? (isPaused ? 'Paused' : 'Playing summary…') : 'Listen to summary'}
                  </p>
                  <p className="text-xs font-mono-data text-[var(--text-muted)]">
                    Speed {preferences.speechRate.toFixed(1)}× · {preferences.speechLanguage}
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                {selectedBuiltIn.summary}
              </p>
            </div>
          )}

          {learnMode === 'read' && (
            <div className="space-y-4">
              <p className="text-sm sm:text-base font-medium text-[var(--text-secondary)]">
                {selectedBuiltIn.summary}
              </p>
              <ul className="space-y-2.5">
                {selectedBuiltIn.keyPoints.map((pt) => (
                  <li
                    key={pt}
                    className="rounded-xl px-4 py-3 text-sm sm:text-base font-medium text-[var(--text-primary)]"
                    style={{
                      backgroundColor: 'var(--surface-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {pt}
                  </li>
                ))}
              </ul>
              <Button
                variant="soft"
                size="sm"
                disabled={!speechSupported}
                onClick={() =>
                  speak(`${selectedBuiltIn.title}. ${selectedBuiltIn.keyPoints.join('. ')}`, selectedBuiltIn.title)
                }
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Read Points Aloud</span>
              </Button>
            </div>
          )}

          {learnMode === 'video' && (
            <div className="space-y-4 text-center">
              <TopicDiagram diagramKey={selectedBuiltIn.diagramKey} />

              <div className="space-y-1">
                <p className="font-display text-base font-bold text-[var(--text-primary)]">
                  {currentSlide.title}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">{currentSlide.caption}</p>
              </div>

              <div className="flex items-center justify-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const next =
                      (slideIndex - 1 + selectedBuiltIn.videoSlides.length) %
                      selectedBuiltIn.videoSlides.length;
                    setSlideIndex(next);
                  }}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  Prev
                </Button>
                <span className="text-xs font-mono-data font-bold text-[var(--text-muted)]">
                  {slideIndex + 1} / {selectedBuiltIn.videoSlides.length}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const next = (slideIndex + 1) % selectedBuiltIn.videoSlides.length;
                    setSlideIndex(next);
                  }}
                >
                  Next
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>

              <a
                href={aiLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="uap-btn-primary w-full min-h-[46px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <Video className="w-4 h-4" aria-hidden="true" />
                <span>Watch Explanation on YouTube</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
