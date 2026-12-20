import React, { useMemo, useState } from 'react';
import {
  Building2,
  Bus,
  FileText,
  Phone,
  Volume2,
  Link2,
  QrCode,
  Info,
  MapPin,
  Clock,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useVoiceScreen } from '../../context/VoiceCommandContext';
import { EXTERNAL_LINKS } from '../../config/externalLinks';
import { institutionAdapter } from '../../services/institutionService';
import type { InstitutionConfig, InstitutionalService } from '../../types/platform';
import {
  Button,
  Card,
  DisclosureBanner,
  VerificationLabel,
} from '../ui/Primitives';

interface InstitutionViewProps {
  institution: InstitutionConfig;
  accessSource: 'manual' | 'url' | 'qr' | 'nfc';
  onBackHome: () => void;
  onOpenRouteCue: (routeId?: string) => void;
  onOpenContent: (sampleDocId?: string) => void;
}

export const InstitutionView: React.FC<InstitutionViewProps> = ({
  institution,
  accessSource,
  onBackHome,
  onOpenRouteCue,
  onOpenContent,
}) => {
  const { speak, speechSupported, notify } = useAccessibility();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [linkCopied, setLinkCopied] = useState(false);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(institution.services.map((s) => s.category)));
    return ['All', ...unique];
  }, [institution.services]);

  const filteredServices = useMemo(
    () =>
      selectedCategory === 'All'
        ? institution.services
        : institution.services.filter((s) => s.category === selectedCategory),
    [institution.services, selectedCategory]
  );

  const shareUrl = useMemo(
    () => institutionAdapter.buildShareUrl(institution.code),
    [institution.code]
  );

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      notify(
        'Direct Link Copied',
        `Anyone opening this link connects straight to ${institution.code}.`,
        'success'
      );
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      notify('Copy Failed', `Direct link code: ?connect=${institution.code}`, 'warning');
    }
  };

  const handleServiceAction = (service: InstitutionalService) => {
    if (service.actionType === 'tel' && service.actionPayload) {
      notify(
        'Reference Number',
        `Dial ${service.actionPayload} on your phone for ${service.name}.`,
        'info'
      );
    }
  };

  const readSummary = () => {
    const names = institution.services.map((s) => s.name).join(', ');
    speak(
      `${institution.name}. Quick Connect code ${institution.code}. ${institution.description} Services available in this prototype configuration: ${names}.`,
      institution.shortName
    );
  };

  useVoiceScreen(institution.shortName, [
    {
      id: 'inst-read',
      label: 'Read Overview',
      spokenLabel: 'Read overview',
      onSelect: readSummary,
    },
    {
      id: 'inst-copy',
      label: 'Copy Link',
      spokenLabel: 'Copy direct link',
      onSelect: () => {
        void handleCopyShareLink();
      },
    },
    {
      id: 'inst-routecue',
      label: 'RouteCue',
      spokenLabel: 'Open RouteCue',
      externalHref: EXTERNAL_LINKS.routeCue,
      onSelect: () => undefined,
    },
    {
      id: 'inst-content',
      label: 'Accessible Content',
      spokenLabel: 'Open Accessible Content',
      externalHref: EXTERNAL_LINKS.accessibleContent,
      onSelect: () => undefined,
    },
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
            <span className="font-mono-data font-bold text-[var(--text-primary)]">
              {institution.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{institution.city}</span>
            <span aria-hidden="true">·</span>
            <span>Loaded via {accessSource.toUpperCase()}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {institution.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="soft" size="sm" disabled={!speechSupported} onClick={readSummary}>
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            Read Overview
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleCopyShareLink()}>
            {linkCopied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
            {linkCopied ? 'Link Copied' : 'Copy Direct Link'}
          </Button>
        </div>
      </div>

      <DisclosureBanner
        icon={<Info className="w-5 h-5" />}
        title={`Prototype Institutional Overlay (${institution.websiteHost})`}
        description="Demonstrates how an institution connects to the Unified Accessibility Platform through a code, direct URL, QR, or NFC tag without rebuilding its existing website."
      />

      {/* Emergency Note (e.g. AIIMS-DELHI) */}
      {institution.emergencyNote && (
        <DisclosureBanner
          tone="warning"
          icon={<AlertTriangle className="w-5 h-5" />}
          title="Priority & Emergency Access Reference"
          description={institution.emergencyNote}
        />
      )}

      {/* Integration Summary & Deep Links */}
      <Card padding="md" className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-8 space-y-2">
          <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
            {institution.description}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              {institution.integrationMode}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-data">
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              Ref helpline: {institution.helpline}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-data">
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              uap://connect/{institution.code}
            </span>
          </div>
        </div>

        <div className="md:col-span-4 flex flex-wrap md:flex-col gap-2 md:items-stretch">
          {institution.linkedRouteId && (
            <a
              href={EXTERNAL_LINKS.routeCue}
              target="_blank"
              rel="noopener noreferrer"
              className="uap-btn-primary min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Bus className="w-4 h-4" aria-hidden="true" />
              Open Route {institution.linkedRouteId} in RouteCue
            </a>
          )}
          {institution.linkedSampleDocId && (
            <a
              href={EXTERNAL_LINKS.accessibleContent}
              target="_blank"
              rel="noopener noreferrer"
              className="uap-btn-secondary min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Open Accessible Content
            </a>
          )}
        </div>
      </Card>

      {/* Category Filter */}
      <div
        role="group"
        aria-label="Filter institutional services by category"
        className="flex flex-wrap items-center gap-2"
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat)}
              className="min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--accent-primary)' : 'var(--surface-primary)',
                color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Service Directory */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredServices.map((service) => (
          <Card key={service.id} padding="md" className="flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {service.category}
                </span>
                <VerificationLabel status={service.verificationStatus} compact />
              </div>

              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] leading-snug">
                {service.name}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {service.summary}
              </p>

              <div className="space-y-1 text-xs text-[var(--text-secondary)] pt-1">
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>{service.location}</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>{service.hours}</span>
                </p>
                <p className="flex items-start gap-1.5 font-mono-data">
                  <Phone className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  <span>{service.contact}</span>
                </p>
              </div>

              <ul className="list-disc pl-5 text-xs text-[var(--text-primary)] space-y-1 pt-2 border-t border-[var(--border-subtle)]">
                {service.accessibilityFeatures.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>

              <p className="text-xs text-[var(--text-muted)] italic">
                {service.verificationNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                disabled={!speechSupported}
                onClick={() =>
                  speak(
                    `${service.name}. Location: ${service.location}. Hours: ${service.hours}. ${service.summary} Accessibility features: ${service.accessibilityFeatures.join(', ')}.`,
                    service.name
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer min-h-[40px]"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Read Details</span>
              </button>

              {service.actionType === 'routecue' && service.actionLabel ? (
                <a
                  href={EXTERNAL_LINKS.routeCue}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] border border-[var(--border-subtle)] hover:opacity-90 font-medium min-h-[40px] px-3.5 py-2 text-xs rounded-xl inline-flex items-center justify-center whitespace-nowrap"
                >
                  {service.actionLabel}
                </a>
              ) : service.actionType === 'content' && service.actionLabel ? (
                <a
                  href={EXTERNAL_LINKS.accessibleContent}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] border border-[var(--border-subtle)] hover:opacity-90 font-medium min-h-[40px] px-3.5 py-2 text-xs rounded-xl inline-flex items-center justify-center whitespace-nowrap"
                >
                  {service.actionLabel}
                </a>
              ) : service.actionType && service.actionType !== 'none' && service.actionLabel ? (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => handleServiceAction(service)}
                >
                  {service.actionLabel}
                </Button>
              ) : null}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
