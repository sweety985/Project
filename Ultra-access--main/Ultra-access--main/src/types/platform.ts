export type AccessibilityMode = 'audio-first' | 'visual-first' | 'high-contrast';

export type FontScale = 'sm' | 'md' | 'lg' | 'xl';

export type SpeechLanguage = 'en-IN' | 'hi-IN' | 'en-US' | 'en-GB';

export type ModuleId =
  | 'home'
  | 'routecue'
  | 'content'
  | 'communication'
  | 'education'
  | 'emergency'
  | 'services'
  | 'institution';

export interface AccessibilityPreferences {
  mode: AccessibilityMode;
  fontScale: FontScale;
  reducedMotion: boolean;
  speechRate: number;
  speechLanguage: SpeechLanguage;
  autoAnnounce: boolean;
}

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  createdAt: number;
}

/* -------------------------------------------------------------------------- */
/* Institutional Integration (Quick Connect)                                  */
/* -------------------------------------------------------------------------- */

export type InstitutionCategory = 'healthcare' | 'transit' | 'education';

export interface InstitutionalService {
  id: string;
  name: string;
  category: string;
  location: string;
  hours: string;
  contact: string;
  summary: string;
  accessibilityFeatures: string[];
  verificationStatus: VerificationStatus;
  verificationNote: string;
  actionType?: 'routecue' | 'content' | 'tel' | 'none';
  actionPayload?: string;
  actionLabel?: string;
}

export interface InstitutionConfig {
  code: string;
  name: string;
  shortName: string;
  category: InstitutionCategory;
  city: string;
  description: string;
  lastUpdated: string;
  websiteHost: string;
  integrationMode: string;
  recommendedModule: ModuleId;
  linkedRouteId?: string;
  linkedSampleDocId?: string;
  helpline: string;
  emergencyNote?: string;
  accessMethods: {
    manualCode: boolean;
    directLink: boolean;
    qrReady: boolean;
    nfcReady: boolean;
  };
  services: InstitutionalService[];
  sampleAnnouncement: string;
}

export interface AccessLinkPayload {
  source: 'manual' | 'url' | 'qr' | 'nfc';
  rawValue: string;
  resolvedCode: string;
}

export interface InstitutionIntegrationAdapter {
  readonly adapterName: string;
  resolveByCode: (code: string) => Promise<InstitutionConfig | null>;
  listDemoCodes: () => string[];
  parseAccessPayload: (raw: string, source: AccessLinkPayload['source']) => AccessLinkPayload | null;
  buildShareUrl: (code: string) => string;
}

/* -------------------------------------------------------------------------- */
/* RouteCue — GTFS Static & GTFS Realtime-Ready Data Models                   */
/* -------------------------------------------------------------------------- */

export type VerificationStatus = 'verified' | 'partial' | 'unverified';

export interface GtfsAgency {
  agency_id: string;
  agency_name: string;
  agency_url: string;
  agency_timezone: string;
  agency_phone: string;
}

export interface GtfsRoute {
  route_id: string;
  agency_id: string;
  route_short_name: string;
  route_long_name: string;
  route_desc: string;
  route_type: 0 | 1 | 2 | 3; // GTFS: 3 = Bus, 1 = Metro/Subway
  route_color: string;
  route_text_color: string;
  corridor_label: string;
  operating_hours: string;
  headway_minutes_peak: number;
}

export interface GtfsStop {
  stop_id: string;
  stop_code: string;
  stop_name: string;
  stop_desc: string;
  stop_lat: number;
  stop_lon: number;
  zone_id: string;
  landmark: string;
  interchange_note?: string;
}

export interface GtfsTrip {
  trip_id: string;
  route_id: string;
  service_id: string;
  trip_headsign: string;
  direction_id: 0 | 1;
  wheelchair_accessible: 0 | 1 | 2; // GTFS spec: 0 unknown, 1 accessible, 2 not accessible
  bikes_allowed: 0 | 1 | 2;
  service_label: string;
}

export interface GtfsStopTime {
  trip_id: string;
  stop_id: string;
  stop_sequence: number;
  arrival_time: string; // HH:MM:SS static schedule
  departure_time: string;
  timepoint: 0 | 1;
}

export interface RouteAccessibilityInfo {
  route_id: string;
  low_floor_fleet: boolean;
  wheelchair_boarding: VerificationStatus;
  audio_announcements: VerificationStatus;
  visual_led_display: VerificationStatus;
  reserved_seating: boolean;
  priority_door_ramp: VerificationStatus;
  verification_status: VerificationStatus;
  last_verified_date: string;
  source_note: string;
}

export interface StopAccessibilityInfo {
  stop_id: string;
  kerb_ramp: VerificationStatus;
  tactile_paving: VerificationStatus;
  braille_signage: VerificationStatus;
  shelter_seating: boolean;
  step_free_approach: VerificationStatus;
  lighting_evening: VerificationStatus;
  audio_beacon: VerificationStatus;
  verification_status: VerificationStatus;
  last_verified_date: string;
  audit_note: string;
}

export interface TransitRealtimeVehiclePosition {
  trip_id: string;
  route_id: string;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface TransitDataProvider {
  readonly providerName: string;
  readonly isRealtimeAvailable: boolean;
  readonly dataDisclosure: string;
  getAgencies: () => Promise<GtfsAgency[]>;
  getRoutes: () => Promise<GtfsRoute[]>;
  getStopsForRoute: (routeId: string) => Promise<GtfsStop[]>;
  getAllStops: () => Promise<GtfsStop[]>;
  getTripsForRoute: (routeId: string) => Promise<GtfsTrip[]>;
  getStopTimesForTrip: (tripId: string) => Promise<GtfsStopTime[]>;
  getRouteAccessibility: (routeId: string) => Promise<RouteAccessibilityInfo | null>;
  getStopAccessibility: (stopId: string) => Promise<StopAccessibilityInfo | null>;
  // Architecture slot for future GTFS-RT integration (always returns empty in prototype)
  getRealtimePositions?: (routeId: string) => Promise<TransitRealtimeVehiclePosition[]>;
}

/* -------------------------------------------------------------------------- */
/* Accessible Content — AI-Ready Modular Conversion Layer                     */
/* -------------------------------------------------------------------------- */

export type ConversionMode =
  | 'plain-summary'
  | 'structured-outline'
  | 'alt-text-draft'
  | 'action-items'
  | 'bilingual-glossary';

export type ConversionInputKind = 'text' | 'document-file' | 'image-metadata';

export interface SampleDocument {
  id: string;
  title: string;
  sourceInstitution: string;
  category: string;
  recommendedMode: ConversionMode;
  description: string;
  content: string;
}

export interface ContentInputPayload {
  rawText: string;
  sourceKind: ConversionInputKind;
  fileName?: string;
  fileType?: string;
  fileSizeBytes?: number;
  contextHint?: string;
}

export interface ProcessedInputStats {
  cleanedText: string;
  wordCount: number;
  characterCount: number;
  sentenceCount: number;
  paragraphCount: number;
  estimatedReadingMinutes: number;
  detectedTerms: string[];
  hasHindiScript: boolean;
}

export interface ConversionSection {
  heading: string;
  body: string[];
  kind: 'paragraph' | 'list' | 'checklist' | 'glossary';
}

export interface ConversionOutput {
  id: string;
  mode: ConversionMode;
  modeLabel: string;
  title: string;
  summaryLine: string;
  sections: ConversionSection[];
  plainTextForSpeech: string;
  inputWordCount: number;
  outputWordCount: number;
  generatedAt: string;
  isSimulated: true | false;
  providerName: string;
  providerNotice: string;
}

export interface ContentConversionProvider {
  readonly id: string;
  readonly name: string;
  readonly isSimulated: boolean;
  readonly disclosure: string;
  convert: (
    processed: ProcessedInputStats,
    mode: ConversionMode,
    input: ContentInputPayload
  ) => Promise<ConversionOutput>;
}
