import React from 'react';
import { useAccessibility } from '../../context/AccessibilityContext';

/**
 * Subtle concentric curved lines echoing the warm architectural reference backdrop.
 * Automatically hidden in High-Contrast mode for absolute foreground clarity.
 */
export const ArchitecturalBackdrop: React.FC = () => {
  const { preferences } = useAccessibility();
  if (preferences.mode === 'high-contrast') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Top-right concentric arcs */}
      <svg
        viewBox="0 0 600 600"
        fill="none"
        className="absolute -top-28 -right-28 w-[520px] h-[520px] opacity-80"
      >
        {[120, 175, 230, 285, 340, 395].map((r) => (
          <circle
            key={r}
            cx="500"
            cy="120"
            r={r}
            stroke="var(--canvas-pattern)"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      {/* Bottom-left concentric arcs */}
      <svg
        viewBox="0 0 600 600"
        fill="none"
        className="absolute -bottom-32 -left-32 w-[540px] h-[540px] opacity-80"
      >
        {[110, 165, 220, 275, 330, 385].map((r) => (
          <circle
            key={r}
            cx="90"
            cy="510"
            r={r}
            stroke="var(--canvas-pattern)"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
};
