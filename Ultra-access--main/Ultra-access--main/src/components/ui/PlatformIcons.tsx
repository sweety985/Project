import React from 'react';

interface IconProps {
  className?: string;
}

/** Accessible brand mark matching the calm forest-green emblem in the reference */
export const BrandMarkIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="14" cy="6.5" r="2.5" fill="currentColor" />
    <path
      d="M11 11.5h4.5c1.1 0 2 .9 2 2v3h3.2a1.3 1.3 0 1 1 0 2.6h-4.5c-.8 0-1.4-.6-1.4-1.4v-2.4H12.5"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.3 15.6A5.2 5.2 0 1 0 17.5 22"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  </svg>
);

/** Custom architectural icon for RouteCue card */
export const RouteCueIllustration: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect
      x="10"
      y="18"
      width="28"
      height="28"
      rx="6"
      stroke="currentColor"
      strokeWidth="2.5"
      fill="var(--surface-secondary)"
    />
    <rect x="14" y="23" width="20" height="11" rx="2" fill="var(--surface-primary)" stroke="currentColor" strokeWidth="2" />
    <circle cx="17" cy="40" r="2.2" fill="currentColor" />
    <circle cx="31" cy="40" r="2.2" fill="currentColor" />
    <path d="M15 46v4M33 46v4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path
      d="M44 10c-5.2 0-9.5 4.2-9.5 9.3 0 6.5 9.5 14.2 9.5 14.2s9.5-7.7 9.5-14.2C53.5 14.2 49.2 10 44 10Z"
      fill="var(--accent-primary)"
      stroke="var(--surface-primary)"
      strokeWidth="2"
    />
    <circle cx="44" cy="19" r="3.4" fill="var(--accent-primary-fg)" />
    <path
      d="M36 50h10a5 5 0 0 0 5-5v-2a4 4 0 0 0-4-4h-3"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeDasharray="3 3"
    />
  </svg>
);

/** Custom architectural icon for Accessible Content card */
export const ContentConverterIllustration: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M14 12a4 4 0 0 1 4-4h18l10 10v32a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V12Z"
      fill="var(--surface-secondary)"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path d="M36 8v10h10" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M21 26h14M21 33h11M21 40h8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <g stroke="var(--accent-primary)" strokeWidth="2.8" strokeLinecap="round">
      <path d="M36 39v8" />
      <path d="M41.5 34v18" />
      <path d="M47 37v12" />
      <path d="M52.5 32v22" />
    </g>
  </svg>
);

/** Custom icon for Communication module */
export const CommunicationIllustration: React.FC<IconProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
    <rect x="20" y="6" width="28" height="17" rx="8.5" fill="var(--surface-secondary)" stroke="currentColor" strokeWidth="2.2" />
    <path d="M28 23l-4 5v-5" fill="var(--surface-secondary)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <circle cx="29" cy="14.5" r="1.5" fill="currentColor" />
    <circle cx="34" cy="14.5" r="1.5" fill="currentColor" />
    <circle cx="39" cy="14.5" r="1.5" fill="currentColor" />
    <path
      d="M11 36.5c0-4 3.2-7.2 7.2-7.2h1.5v-5a2 2 0 1 1 4 0v5h1.5a7.2 7.2 0 0 1 0 14.4h-7A7.2 7.2 0 0 1 11 36.5Z"
      fill="var(--surface-secondary)"
      stroke="currentColor"
      strokeWidth="2.2"
    />
    <path
      d="M29 38.5a6.5 6.5 0 0 1 6.5-6.5h4a6.5 6.5 0 0 1 0 13h-4A6.5 6.5 0 0 1 29 38.5Z"
      fill="var(--surface-primary)"
      stroke="currentColor"
      strokeWidth="2.2"
    />
  </svg>
);

/** Custom icon for Education & Learning module */
export const EducationIllustration: React.FC<IconProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
    <path d="M28 10L6 20l22 10 22-10L28 10Z" fill="var(--surface-secondary)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M16 24.5v10c0 2.5 5.4 5 12 5s12-2.5 12-5v-10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M47 21.5V34" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="14" y="40" width="28" height="8" rx="2" fill="var(--surface-primary)" stroke="currentColor" strokeWidth="2" />
    <path d="M28 40v8" stroke="currentColor" strokeWidth="2" />
  </svg>
);

/** Custom icon for Everyday Services module */
export const EverydayServicesIllustration: React.FC<IconProps> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
    <path d="M28 8L8 19h40L28 8Z" fill="var(--surface-secondary)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M12 22v19M22 22v19M34 22v19M44 22v19" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M7 44h42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="42" cy="37" r="7" fill="var(--surface-primary)" stroke="var(--accent-primary)" strokeWidth="2.2" />
    <path d="M42 33.5v4l2.5 1.5" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
