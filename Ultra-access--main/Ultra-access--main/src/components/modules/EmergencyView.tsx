import React, { useState } from 'react';
import {
  PhoneCall,
  Volume2,
  MapPin,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Square,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceScreen } from '../../context/VoiceCommandContext';
import {
  MORE_EMERGENCY_CONTACTS,
  PRIMARY_EMERGENCY_CONTACTS,
} from '../../data/modulePreviews';
import { Button, Card } from '../ui/Primitives';

export const EmergencyView: React.FC = () => {
  const {
    preferences,
    speak,
    stop,
    isSpeaking,
    speechSupported,
    notify,
    announce,
  } = useAccessibility();

  const [locationText, setLocationText] = useState<string | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [copiedLoc, setCopiedLoc] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const handleUrgentAlert = () => {
    if (isSpeaking) {
      stop();
      return;
    }
    const msg =
      preferences.speechLanguage === 'hi-IN'
        ? 'कृपया मेरी मदद करें। मुझे आपातकालीन सहायता चाहिए। कृपया 112 पर कॉल करें।'
        : 'Please help me. I need emergency assistance right now. Please call 112.';
    speak(msg, 'Emergency alert');
  };

  const handleGetLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      notify(
        'Location Unavailable',
        'Share a nearby landmark or street name instead.',
        'warning'
      );
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        setLocationText(coords);
        setLocLoading(false);
        announce(`Coordinates ready: ${coords}`);
      },
      () => {
        setLocLoading(false);
        notify(
          'Location Permission Denied',
          'Please read your nearest landmark or room number aloud.',
          'warning'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCopyLocation = async () => {
    if (!locationText) return;
    try {
      await navigator.clipboard.writeText(locationText);
      setCopiedLoc(true);
      notify('Coordinates Copied', 'Paste into a message to share your location.', 'success');
      window.setTimeout(() => setCopiedLoc(false), 2000);
    } catch {
      notify('Copy Failed', `Location: ${locationText}`, 'warning');
    }
  };

  const handleReadNumbers = () => {
    const summary = PRIMARY_EMERGENCY_CONTACTS.map(
      (c) => `${c.title}: ${c.number.split('').join(' ')}`
    ).join('. ');
    speak(`Emergency numbers. ${summary}.`, 'Emergency numbers');
  };

  useVoiceScreen('Emergency', [
    {
      id: 'em-alert',
      label: 'Speak Help Alert',
      spokenLabel: 'Speak help alert',
      onSelect: handleUrgentAlert,
    },
    {
      id: 'em-location',
      label: 'Get My Location',
      spokenLabel: 'Get my location',
      onSelect: handleGetLocation,
    },
    {
      id: 'em-read',
      label: 'Read Numbers',
      spokenLabel: 'Read emergency numbers',
      onSelect: handleReadNumbers,
    },
    {
      id: 'em-more',
      label: showMore ? 'Hide More Helplines' : 'More Helplines',
      spokenLabel: showMore ? 'Hide extra helplines' : 'Show more helplines',
      onSelect: () => setShowMore((prev) => !prev),
    },
  ]);

  return (
    <div className="mx-auto max-w-[700px] flex flex-col gap-5 pt-1">
      {/* Primary Emergency Call Grid */}
      <section aria-label="Emergency phone numbers" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {PRIMARY_EMERGENCY_CONTACTS.map((item) => (
          <a
            key={item.id}
            href={`tel:${item.number}`}
            className="rounded-2xl p-4 flex items-center justify-between gap-3 transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: item.urgent ? 'var(--status-danger-bg)' : 'var(--surface-primary)',
              border: `2px solid ${item.urgent ? 'var(--status-danger-border)' : 'var(--border-subtle)'}`,
              color: item.urgent ? 'var(--status-danger-fg)' : 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="min-w-0">
              <p className="font-mono-data text-2xl font-extrabold leading-none">
                {item.number}
              </p>
              <p className="text-sm font-bold mt-1.5">{item.title}</p>
              <p className="text-xs opacity-85">{item.subtitle}</p>
            </div>
            <span
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: item.urgent ? 'var(--status-danger-fg)' : 'var(--accent-primary)',
                color: 'var(--surface-primary)',
              }}
              aria-hidden="true"
            >
              <PhoneCall className="w-5 h-5" />
            </span>
          </a>
        ))}
      </section>

      {/* Instant Assistance Controls */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="primary"
            size="lg"
            disabled={!speechSupported && !isSpeaking}
            onClick={handleUrgentAlert}
            className="flex-1 min-w-[200px]"
          >
            {isSpeaking ? (
              <>
                <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Stop Alert</span>
              </>
            ) : (
              <>
                <Volume2 className="w-5 h-5" aria-hidden="true" />
                <span>Speak Help Alert</span>
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={handleGetLocation}
            disabled={locLoading}
            className="flex-1 min-w-[200px]"
          >
            <MapPin className="w-5 h-5" aria-hidden="true" />
            <span>{locLoading ? 'Finding…' : 'Get My Location'}</span>
          </Button>
        </div>

        {locationText && (
          <div
            className="flex items-center justify-between gap-3 rounded-xl px-4 py-3"
            style={{
              backgroundColor: 'var(--surface-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span className="font-mono-data text-sm font-bold text-[var(--text-primary)] truncate">
              {locationText}
            </span>
            <Button variant="soft" size="sm" onClick={() => void handleCopyLocation()}>
              {copiedLoc ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              <span>{copiedLoc ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
        )}

        <ol className="text-sm text-[var(--text-secondary)] space-y-1.5 list-decimal pl-5 pt-2 border-t border-[var(--border-subtle)]">
          <li>Move to a safe, visible spot if you can.</li>
          <li>Call <strong className="text-[var(--text-primary)] font-mono-data">112</strong> or tap <strong className="text-[var(--text-primary)]">Speak Help Alert</strong>.</li>
          <li>Share your landmark or copied GPS coordinates.</li>
        </ol>
      </Card>

      {/* Collapsible More Helplines */}
      <section className="space-y-2.5">
        <button
          type="button"
          aria-expanded={showMore}
          onClick={() => setShowMore((prev) => !prev)}
          className="w-full min-h-[46px] px-4 rounded-xl flex items-center justify-between text-sm font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--surface-primary)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span>More helplines (Rail, Road, Mental Health)</span>
          {showMore ? <ChevronUp className="w-4 h-4" aria-hidden="true" /> : <ChevronDown className="w-4 h-4" aria-hidden="true" />}
        </button>

        {showMore && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MORE_EMERGENCY_CONTACTS.map((item) => (
              <a
                key={item.id}
                href={`tel:${item.number}`}
                className="uap-card rounded-xl px-4 py-3 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{item.title}</p>
                  <p className="text-xs text-[var(--text-muted)]">{item.subtitle}</p>
                </div>
                <span className="font-mono-data text-base font-bold text-[var(--accent-primary)]">
                  {item.number}
                </span>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
