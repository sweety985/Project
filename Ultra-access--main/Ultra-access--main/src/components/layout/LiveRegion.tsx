import React from 'react';
import { useAccessibility } from '../../context/AccessibilityContext';

export const LiveRegion: React.FC = () => {
  const { politeMessage, assertiveMessage } = useAccessibility();
  return (
    <>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {politeMessage}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true" className="sr-only">
        {assertiveMessage}
      </div>
    </>
  );
};
