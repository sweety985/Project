import { DEMO_INSTITUTION_CODES, INSTITUTION_CONFIGS } from '../data/institutions';
import type {
  AccessLinkPayload,
  InstitutionConfig,
  InstitutionIntegrationAdapter,
} from '../types/platform';

/**
 * Normalizes manual codes, shareable URLs, QR payloads, and NFC URIs into
 * a canonical institutional access code.
 */
function extractCodeFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Support URI format prepared for QR/NFC tags: uap://connect/AIIMS-DELHI
  if (trimmed.toLowerCase().startsWith('uap://connect/')) {
    return trimmed.slice('uap://connect/'.length).split(/[?#]/)[0].trim().toUpperCase();
  }

  // Support full URLs or query strings: ?connect=AIIMS-DELHI or ?code=BUS-42
  if (trimmed.includes('connect=') || trimmed.includes('code=')) {
    try {
      const normalized = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://uap.local');
      const found = normalized.searchParams.get('connect') ?? normalized.searchParams.get('code');
      if (found) return found.trim().toUpperCase();
    } catch {
      // Fall through to plain code cleanup
    }
  }

  return trimmed.toUpperCase().replace(/\s+/g, '-');
}

export class PrototypeInstitutionAdapter implements InstitutionIntegrationAdapter {
  readonly adapterName = 'Local Prototype Institutional Registry';

  listDemoCodes(): string[] {
    return [...DEMO_INSTITUTION_CODES];
  }

  parseAccessPayload(
    raw: string,
    source: AccessLinkPayload['source']
  ): AccessLinkPayload | null {
    const resolvedCode = extractCodeFromInput(raw);
    if (!resolvedCode) return null;
    return {
      source,
      rawValue: raw,
      resolvedCode,
    };
  }

  async resolveByCode(code: string): Promise<InstitutionConfig | null> {
    const normalized = extractCodeFromInput(code);
    // Short predictable async resolution to exercise loading states cleanly
    await new Promise((resolve) => setTimeout(resolve, 180));
    return INSTITUTION_CONFIGS[normalized] ?? null;
  }

  buildShareUrl(code: string): string {
    const normalized = extractCodeFromInput(code);
    if (typeof window === 'undefined') {
      return `?connect=${encodeURIComponent(normalized)}`;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('connect', normalized);
    url.hash = '';
    return url.toString();
  }
}

export const institutionAdapter: InstitutionIntegrationAdapter = new PrototypeInstitutionAdapter();

export function readInitialConnectCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const direct = params.get('connect') ?? params.get('code');
  if (direct) return extractCodeFromInput(direct);

  // Also support hash links: #/connect/BUS-42
  if (window.location.hash.toLowerCase().includes('/connect/')) {
    const match = window.location.hash.split('/connect/')[1];
    if (match) return extractCodeFromInput(match.split('?')[0]);
  }
  return null;
}

export function getAllDemoInstitutions(): InstitutionConfig[] {
  return Object.values(INSTITUTION_CONFIGS);
}
