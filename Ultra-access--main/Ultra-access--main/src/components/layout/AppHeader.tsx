import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Menu,
  X,
  SlidersHorizontal,
  ExternalLink,
  Home,
  Bus,
  FileAudio2,
  MessageSquare,
  GraduationCap,
  PhoneCall,
  Volume2,
  Eye,
  Contrast,
  Mic,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceCommand } from '../../context/VoiceCommandContext';
import { EXTERNAL_LINKS } from '../../config/externalLinks';
import type { AccessibilityMode, ModuleId } from '../../types/platform';

interface AppHeaderProps {
  activeModule: ModuleId;
  onNavigate: (module: ModuleId) => void;
}

const PAGE_TITLES: Record<ModuleId, string> = {
  home: 'Unified Accessibility',
  routecue: 'RouteCue',
  content: 'Accessible Content',
  communication: 'Communication',
  education: 'Education',
  emergency: 'Emergency',
  services: 'Services',
  institution: 'Quick Connect',
};

const MODE_OPTIONS: Array<{
  id: AccessibilityMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'audio-first', label: 'Audio', icon: Volume2 },
  { id: 'visual-first', label: 'Visual', icon: Eye },
  { id: 'high-contrast', label: 'Contrast', icon: Contrast },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeModule,
  onNavigate,
}) => {
  const { preferences, setMode, openPreferences } = useAccessibility();
  const { isActive: voiceActive, startVoiceCommand } = useVoiceCommand();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const closeMenuRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    closeMenuRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const navigateAndClose = (mod: ModuleId) => {
    setMenuOpen(false);
    onNavigate(mod);
  };

  return (
    <>
      {/* Single clean top bar across all pages & breakpoints */}
      <header
        className="sticky top-0 z-30 w-full backdrop-blur-md"
        style={{
          backgroundColor:
            preferences.mode === 'high-contrast'
              ? 'rgba(8, 11, 10, 0.96)'
              : 'rgba(249, 248, 244, 0.95)',
          borderBottom: 'var(--card-border-width) solid var(--border-subtle)',
        }}
      >
        <div className="mx-auto max-w-[1120px] h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Menu (home) OR Back (inner pages) + Single-line Page Title */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            {activeModule === 'home' ? (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-secondary)] cursor-pointer shrink-0 text-[var(--text-primary)]"
              >
                <Menu className="w-6 h-6" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="Back to home"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-secondary)] cursor-pointer shrink-0 text-[var(--text-primary)]"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display font-bold text-lg sm:text-xl tracking-tight text-[var(--text-primary)] truncate whitespace-nowrap text-left cursor-pointer py-1"
            >
              {PAGE_TITLES[activeModule]}
            </button>
          </div>

          {/* Right: Compact Voice Command trigger + Mode / Settings trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={startVoiceCommand}
              aria-pressed={voiceActive}
              aria-label={
                voiceActive
                  ? 'Stop voice commands'
                  : 'Start voice commands to read screen and options (Alt+V)'
              }
              className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3.5 rounded-full flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              style={{
                backgroundColor: voiceActive
                  ? 'var(--accent-primary)'
                  : 'var(--surface-primary)',
                color: voiceActive
                  ? 'var(--accent-primary-fg)'
                  : 'var(--text-primary)',
                border: `var(--control-border-width) solid ${
                  voiceActive ? 'var(--accent-primary)' : 'var(--border-strong)'
                }`,
              }}
            >
              <Mic className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                {voiceActive ? 'Listening' : 'Voice'}
              </span>
            </button>

            <button
              type="button"
              onClick={openPreferences}
              aria-label="Open display, mode, and voice settings"
              className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3.5 rounded-full flex items-center justify-center gap-2 hover:bg-[var(--surface-secondary)] cursor-pointer shrink-0 text-[var(--text-primary)]"
              style={{
                backgroundColor: 'var(--surface-primary)',
                border: 'var(--control-border-width) solid var(--border-subtle)',
              }}
            >
              <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                Display &amp; Voice
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Grouped Navigation Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Platform navigation drawer"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-black/45 border-0"
          />

          <nav
            className="relative z-10 w-[86%] max-w-[330px] h-full overflow-y-auto p-5 flex flex-col gap-6 shadow-2xl"
            style={{
              backgroundColor: 'var(--surface-primary)',
              color: 'var(--text-primary)',
              borderRight: 'var(--card-border-width) solid var(--border-strong)',
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <span className="font-display font-bold text-lg text-[var(--text-primary)]">
                Unified Accessibility
              </span>
              <button
                ref={closeMenuRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[var(--surface-secondary)] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Now */}
            <div className="space-y-1">
              <p className="text-xs font-bold text-[var(--text-muted)] px-2 pb-1">Now</p>

              <button
                type="button"
                aria-current={activeModule === 'home' ? 'page' : undefined}
                onClick={() => navigateAndClose('home')}
                className="w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold text-left cursor-pointer hover:bg-[var(--surface-secondary)]"
                style={{
                  backgroundColor: activeModule === 'home' ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <Home className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Home</span>
              </button>

              <a
                href={EXTERNAL_LINKS.routeCue}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="w-full min-h-[46px] px-3 rounded-xl flex items-center justify-between gap-3 text-sm font-semibold hover:bg-[var(--surface-secondary)]"
              >
                <span className="flex items-center gap-3">
                  <Bus className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>RouteCue</span>
                </span>
                <ExternalLink className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
              </a>

              <a
                href={EXTERNAL_LINKS.accessibleContent}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="w-full min-h-[46px] px-3 rounded-xl flex items-center justify-between gap-3 text-sm font-semibold hover:bg-[var(--surface-secondary)]"
              >
                <span className="flex items-center gap-3">
                  <FileAudio2 className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Accessible Content</span>
                </span>
                <ExternalLink className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
              </a>

              <button
                type="button"
                aria-current={activeModule === 'communication' ? 'page' : undefined}
                onClick={() => navigateAndClose('communication')}
                className="w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold text-left hover:bg-[var(--surface-secondary)] cursor-pointer"
                style={{
                  backgroundColor:
                    activeModule === 'communication' ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <MessageSquare className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Communication</span>
              </button>

              <button
                type="button"
                aria-current={activeModule === 'education' ? 'page' : undefined}
                onClick={() => navigateAndClose('education')}
                className="w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold text-left hover:bg-[var(--surface-secondary)] cursor-pointer"
                style={{
                  backgroundColor: activeModule === 'education' ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <GraduationCap className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Education</span>
              </button>

              <button
                type="button"
                aria-current={activeModule === 'emergency' ? 'page' : undefined}
                onClick={() => navigateAndClose('emergency')}
                className="w-full min-h-[46px] px-3 rounded-xl flex items-center gap-3 text-sm font-bold text-left hover:opacity-90 cursor-pointer mt-1"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger-fg)',
                  border: '1px solid var(--status-danger-border)',
                }}
              >
                <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Emergency (112)</span>
              </button>
            </div>

            {/* Display & Voice */}
            <div className="mt-auto space-y-3 pt-4 border-t border-[var(--border-subtle)]">
              <p className="text-xs font-bold text-[var(--text-muted)] px-2">Display &amp; Voice</p>
              <div
                role="group"
                aria-label="Quick sensory mode toggle"
                className="grid grid-cols-3 gap-1 p-1 rounded-full"
                style={{
                  backgroundColor: 'var(--surface-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = preferences.mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMode(opt.id)}
                      className="min-h-[38px] px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                        color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                      }}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openPreferences();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 text-sm font-semibold hover:bg-[var(--surface-secondary)] cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Text Size &amp; Speech Settings</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
