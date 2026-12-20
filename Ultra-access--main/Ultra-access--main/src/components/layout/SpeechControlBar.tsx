import React from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceCommand } from '../../context/VoiceCommandContext';

/**
 * Compact docked speech controller shown whenever audio readout is active or paused.
 */
export const SpeechControlBar: React.FC = () => {
  const {
    isSpeaking,
    isPaused,
    activeSpeechLabel,
    preferences,
    pause,
    resume,
    stop,
  } = useAccessibility();
  const { isActive: isVoiceCommandActive } = useVoiceCommand();

  if (isVoiceCommandActive || (!isSpeaking && !isPaused)) return null;

  return (
    <aside
      aria-label="Speech playback controls"
      className="fixed bottom-[70px] md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 shadow-xl"
      style={{
        backgroundColor: 'var(--accent-primary)',
        color: 'var(--accent-primary-fg)',
        border: '2px solid var(--border-strong)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs font-bold truncate">
            {isPaused ? 'Paused' : 'Speaking'}: {activeSpeechLabel || 'Content'}
          </p>
          <p className="text-[11px] opacity-85 font-mono-data">
            {preferences.speechRate.toFixed(1)}× · {preferences.speechLanguage}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={isPaused ? resume : pause}
          aria-label={isPaused ? 'Resume speech' : 'Pause speech'}
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer bg-white/15 hover:bg-white/25 text-inherit"
        >
          {isPaused ? (
            <>
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Pause className="w-4 h-4" aria-hidden="true" />
              <span>Pause</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={stop}
          aria-label="Stop speech"
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer bg-white/20 hover:bg-white/30 text-inherit"
        >
          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>Stop</span>
        </button>
      </div>
    </aside>
  );
};
