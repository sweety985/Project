import React from 'react';
import { Home, Bus, FileAudio2, SlidersHorizontal } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import type { ModuleId } from '../../types/platform';

interface MobileBottomNavProps {
  activeModule: ModuleId;
  onNavigate: (module: ModuleId) => void;
}

/**
 * Compact thumb-zone navigation bar for mobile screens (56px high so combined sticky chrome
 * stays well within 15% of standard mobile viewport heights).
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeModule, onNavigate }) => {
  const { openPreferences } = useAccessibility();

  const items: Array<{
    id: ModuleId | 'prefs';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'routecue', label: 'RouteCue', icon: Bus },
    { id: 'content', label: 'Content', icon: FileAudio2 },
    { id: 'prefs', label: 'Settings', icon: SlidersHorizontal },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 grid grid-cols-4 items-center"
      style={{
        backgroundColor: 'var(--surface-primary)',
        borderTop: 'var(--card-border-width) solid var(--border-subtle)',
      }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = item.id !== 'prefs' && activeModule === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => (item.id === 'prefs' ? openPreferences() : onNavigate(item.id))}
            className="h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            style={{
              color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
              fontWeight: isActive ? 700 : 500,
            }}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
