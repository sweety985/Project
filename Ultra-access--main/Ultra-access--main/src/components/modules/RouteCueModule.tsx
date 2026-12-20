import React, { useEffect, useMemo, useState } from 'react';
import {
  Bus,
  MapPin,
  Clock,
  Volume2,
  Database,
  Search,
  Info,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Accessibility,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import {
  formatStaticTime,
  transitDataProvider,
} from '../../services/transitDataService';
import type {
  GtfsAgency,
  GtfsRoute,
  GtfsStop,
  GtfsStopTime,
  GtfsTrip,
  RouteAccessibilityInfo,
  StopAccessibilityInfo,
  VerificationStatus,
} from '../../types/platform';
import {
  Button,
  Card,
  DisclosureBanner,
  EmptyState,
  LoadingBlock,
  VerificationLabel,
} from '../ui/Primitives';

interface RouteCueModuleProps {
  initialRouteId?: string;
  onBackHome: () => void;
  fromInstitutionCode?: string | null;
}

type RouteTab = 'stops' | 'schedule' | 'architecture';

function featureStatusIcon(status: VerificationStatus) {
  if (status === 'verified') return <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--status-verified-fg)' }} aria-hidden="true" />;
  if (status === 'partial') return <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: 'var(--status-partial-fg)' }} aria-hidden="true" />;
  return <HelpCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--status-unverified-fg)' }} aria-hidden="true" />;
}

function formatStatusText(status: VerificationStatus): string {
  if (status === 'verified') return 'Verified';
  if (status === 'partial') return 'Partial';
  return 'Unverified';
}

export const RouteCueModule: React.FC<RouteCueModuleProps> = ({
  initialRouteId,
  onBackHome,
  fromInstitutionCode,
}) => {
  const { speak, speechSupported, announce } = useAccessibility();

  const [loading, setLoading] = useState(true);
  const [agencies, setAgencies] = useState<GtfsAgency[]>([]);
  const [routes, setRoutes] = useState<GtfsRoute[]>([]);
  const [routeAccMap, setRouteAccMap] = useState<Record<string, RouteAccessibilityInfo>>({});
  const [selectedRouteId, setSelectedRouteId] = useState<string>(initialRouteId ?? '42');
  const [routeSearch, setRouteSearch] = useState('');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyLowFloor, setOnlyLowFloor] = useState(false);
  const [activeTab, setActiveTab] = useState<RouteTab>('stops');

  // Selected route detail state (loaded through TransitDataProvider)
  const [stops, setStops] = useState<GtfsStop[]>([]);
  const [stopAccMap, setStopAccMap] = useState<Record<string, StopAccessibilityInfo>>({});
  const [trips, setTrips] = useState<GtfsTrip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [stopTimes, setStopTimes] = useState<GtfsStopTime[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // Load initial agencies + routes
  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      const [agencyList, routeList] = await Promise.all([
        transitDataProvider.getAgencies(),
        transitDataProvider.getRoutes(),
      ]);
      const accEntries = await Promise.all(
        routeList.map(async (r) => {
          const info = await transitDataProvider.getRouteAccessibility(r.route_id);
          return [r.route_id, info] as const;
        })
      );
      if (!active) return;

      const map: Record<string, RouteAccessibilityInfo> = {};
      accEntries.forEach(([id, info]) => {
        if (info) map[id] = info;
      });
      setAgencies(agencyList);
      setRoutes(routeList);
      setRouteAccMap(map);
      if (initialRouteId && routeList.some((r) => r.route_id === initialRouteId)) {
        setSelectedRouteId(initialRouteId);
      } else if (routeList.length) {
        setSelectedRouteId((prev) => (routeList.some((r) => r.route_id === prev) ? prev : routeList[0].route_id));
      }
      setLoading(false);
    };
    void init();
    return () => {
      active = false;
    };
  }, [initialRouteId]);

  // Load stops, stop accessibility, and trips for selected route
  useEffect(() => {
    if (!selectedRouteId) return;
    let active = true;
    const loadDetails = async () => {
      setDetailLoading(true);
      const [routeStops, routeTrips] = await Promise.all([
        transitDataProvider.getStopsForRoute(selectedRouteId),
        transitDataProvider.getTripsForRoute(selectedRouteId),
      ]);
      const stopAccEntries = await Promise.all(
        routeStops.map(async (s) => {
          const acc = await transitDataProvider.getStopAccessibility(s.stop_id);
          return [s.stop_id, acc] as const;
        })
      );
      if (!active) return;

      const accMap: Record<string, StopAccessibilityInfo> = {};
      stopAccEntries.forEach(([id, acc]) => {
        if (acc) accMap[id] = acc;
      });

      setStops(routeStops);
      setStopAccMap(accMap);
      setTrips(routeTrips);
      const firstTrip = routeTrips[0]?.trip_id ?? '';
      setSelectedTripId(firstTrip);
      if (firstTrip) {
        const times = await transitDataProvider.getStopTimesForTrip(firstTrip);
        if (active) setStopTimes(times);
      } else {
        setStopTimes([]);
      }
      setDetailLoading(false);
    };
    void loadDetails();
    return () => {
      active = false;
    };
  }, [selectedRouteId]);

  const handleTripChange = async (tripId: string) => {
    setSelectedTripId(tripId);
    const times = await transitDataProvider.getStopTimesForTrip(tripId);
    setStopTimes(times);
    announce(`Loaded static timetable for trip ${tripId}.`);
  };

  const filteredRoutes = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    return routes.filter((route) => {
      const acc = routeAccMap[route.route_id];
      if (onlyVerified && acc?.verification_status !== 'verified') return false;
      if (onlyLowFloor && !acc?.low_floor_fleet) return false;
      if (!q) return true;
      return (
        route.route_short_name.toLowerCase().includes(q) ||
        route.route_long_name.toLowerCase().includes(q) ||
        route.corridor_label.toLowerCase().includes(q)
      );
    });
  }, [routes, routeAccMap, routeSearch, onlyVerified, onlyLowFloor]);

  const selectedRoute = routes.find((r) => r.route_id === selectedRouteId) ?? null;
  const selectedRouteAcc = selectedRoute ? routeAccMap[selectedRoute.route_id] : undefined;
  const selectedAgency = selectedRoute
    ? agencies.find((a) => a.agency_id === selectedRoute.agency_id)
    : undefined;
  const stopsById = useMemo(() => new Map(stops.map((s) => [s.stop_id, s])), [stops]);
  const selectedTrip = trips.find((t) => t.trip_id === selectedTripId);

  const readRouteSummary = () => {
    if (!selectedRoute) return;
    const accLine = selectedRouteAcc
      ? `Accessibility status is ${formatStatusText(selectedRouteAcc.verification_status)}. Low-floor fleet: ${selectedRouteAcc.low_floor_fleet ? 'Yes' : 'Not confirmed'}. Audio announcements: ${formatStatusText(selectedRouteAcc.audio_announcements)}.`
      : 'Accessibility details unavailable.';
    const stopList = stops.map((s) => s.stop_name).join(', ');
    speak(
      `Route ${selectedRoute.route_short_name}, ${selectedRoute.route_long_name}. Static schedule runs ${selectedRoute.operating_hours} with no live GPS tracking. ${accLine} Stops along this corridor: ${stopList}.`,
      `Route ${selectedRoute.route_short_name} overview`
    );
  };

  if (loading) {
    return <LoadingBlock label="Loading RouteCue transit dataset" rows={5} />;
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            RouteCue — Mobility &amp; Transit
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {fromInstitutionCode ? `Linked from ${fromInstitutionCode} · ` : ''}Indian public transit guide with separated accessibility audits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="soft"
            disabled={!speechSupported || !selectedRoute}
            onClick={readRouteSummary}
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            Read Route Summary
          </Button>
        </div>
      </div>

      {/* Mandatory Static Data Disclosure */}
      <DisclosureBanner
        tone="warning"
        icon={<Info className="w-5 h-5" />}
        title="Static Sample Dataset — No Live GPS Positions"
        description={transitDataProvider.dataDisclosure}
      />

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Route Directory & Filters */}
        <aside className="lg:col-span-4 space-y-4" aria-label="Transit route selector">
          <Card padding="sm" className="space-y-3">
            <label htmlFor="route-search" className="block text-xs font-bold text-[var(--text-secondary)]">
              Filter Corridors
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="route-search"
                type="search"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Search route # or corridor…"
                className="uap-input w-full min-h-[44px] rounded-xl pl-9 pr-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                aria-pressed={onlyVerified}
                onClick={() => setOnlyVerified((prev) => !prev)}
                className="min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: onlyVerified ? 'var(--accent-primary)' : 'var(--surface-secondary)',
                  color: onlyVerified ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Verified Only
              </button>
              <button
                type="button"
                aria-pressed={onlyLowFloor}
                onClick={() => setOnlyLowFloor((prev) => !prev)}
                className="min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: onlyLowFloor ? 'var(--accent-primary)' : 'var(--surface-secondary)',
                  color: onlyLowFloor ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Low-Floor Fleet
              </button>
            </div>
          </Card>

          {filteredRoutes.length === 0 ? (
            <EmptyState
              icon={<Bus className="w-6 h-6" />}
              title="No matching routes"
              description="Try clearing your search text or accessibility filters to view all sample corridors."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setRouteSearch('');
                    setOnlyVerified(false);
                    setOnlyLowFloor(false);
                  }}
                >
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5" role="list" aria-label="Available bus routes">
              {filteredRoutes.map((route) => {
                const active = route.route_id === selectedRouteId;
                const acc = routeAccMap[route.route_id];
                return (
                  <button
                    key={route.route_id}
                    type="button"
                    role="listitem"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedRouteId(route.route_id);
                      announce(`Selected Route ${route.route_short_name}, ${route.route_long_name}`);
                    }}
                    className="w-full text-left rounded-2xl p-4 cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-primary)',
                      border: `${active ? '2px' : 'var(--card-border-width)'} solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                      boxShadow: active ? 'none' : 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-mono-data font-bold text-sm px-2.5 py-1.5 rounded-lg shrink-0"
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-primary-fg)',
                          }}
                        >
                          {route.route_short_name}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                            {route.route_long_name}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {route.corridor_label} · Every ~{route.headway_minutes_peak} min (est.)
                          </p>
                        </div>
                      </div>
                    </div>
                    {acc && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)]">
                        <VerificationLabel status={acc.verification_status} compact />
                        <span className="text-xs text-[var(--text-secondary)]">
                          {acc.low_floor_fleet ? 'Low-floor bus' : 'Fleet type unconfirmed'}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Selected Route Detail View */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {!selectedRoute ? (
            <EmptyState
              icon={<MapPin className="w-6 h-6" />}
              title="Select a route"
              description="Choose a bus route from the list to inspect stops, accessibility verification notes, and static schedules."
            />
          ) : (
            <>
              {/* Route Overview Card */}
              <Card padding="lg" className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span className="font-mono-data font-bold text-[var(--text-primary)]">
                        Route {selectedRoute.route_short_name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedAgency?.agency_name ?? selectedRoute.agency_id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-data">{selectedRoute.operating_hours}</span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                      {selectedRoute.route_long_name}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {selectedRoute.route_desc}
                    </p>
                  </div>
                  {selectedRouteAcc && (
                    <VerificationLabel status={selectedRouteAcc.verification_status} />
                  )}
                </div>

                {/* Separated Route Accessibility Summary Strip */}
                {selectedRouteAcc && (
                  <div
                    className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-subtle)]"
                    aria-label="Route accessibility attributes"
                  >
                    {[
                      {
                        label: 'Wheelchair Boarding',
                        status: selectedRouteAcc.wheelchair_boarding,
                      },
                      {
                        label: 'Audio Callouts',
                        status: selectedRouteAcc.audio_announcements,
                      },
                      {
                        label: 'LED Route Display',
                        status: selectedRouteAcc.visual_led_display,
                      },
                      {
                        label: 'Door Ramp Audit',
                        status: selectedRouteAcc.priority_door_ramp,
                      },
                    ].map((attr) => (
                      <div
                        key={attr.label}
                        className="rounded-xl p-3 space-y-1"
                        style={{
                          backgroundColor: 'var(--surface-secondary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <p className="text-[11px] font-semibold text-[var(--text-muted)] leading-tight">
                          {attr.label}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                          {featureStatusIcon(attr.status)}
                          <span>{formatStatusText(attr.status)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedRouteAcc && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Last audit record: <span className="font-mono-data">{selectedRouteAcc.last_verified_date}</span> — {selectedRouteAcc.source_note}
                  </p>
                )}
              </Card>

              {/* View Tabs */}
              <div
                role="tablist"
                aria-label="RouteCue data views"
                className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl"
                style={{
                  backgroundColor: 'var(--surface-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {[
                  { id: 'stops' as RouteTab, label: 'Stops & Facilities', icon: MapPin },
                  { id: 'schedule' as RouteTab, label: 'Scheduled Trips', icon: Clock },
                  { id: 'architecture' as RouteTab, label: 'GTFS Data Schema', icon: Database },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className="flex-1 min-w-[140px] min-h-[44px] px-4 rounded-xl text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--surface-primary)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                        fontWeight: active ? 700 : 500,
                        border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                      }}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {detailLoading ? (
                <LoadingBlock label="Loading stops and scheduled trips" rows={4} />
              ) : activeTab === 'stops' ? (
                <Card padding="md" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Ordered Corridor Stops ({stops.length})
                    </h3>
                    <span className="text-xs text-[var(--text-muted)]">
                      Accessible facilities shown separately from GTFS stop geometry
                    </span>
                  </div>

                  {/* Clean accessible linear route diagram */}
                  <ol className="space-y-0" aria-label={`Stops for Route ${selectedRoute.route_short_name}`}>
                    {stops.map((stop, index) => {
                      const acc = stopAccMap[stop.stop_id];
                      const isLast = index === stops.length - 1;
                      return (
                        <li key={stop.stop_id} className="relative pl-10 pb-5 last:pb-1">
                          {/* Connector line */}
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className="absolute left-[13px] top-6 bottom-0 w-[2px]"
                              style={{ backgroundColor: 'var(--border-strong)' }}
                            />
                          )}
                          {/* Step number marker */}
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1 w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono-data font-bold"
                            style={{
                              backgroundColor: 'var(--surface-primary)',
                              color: 'var(--text-primary)',
                              border: '2px solid var(--accent-primary)',
                            }}
                          >
                            {index + 1}
                          </span>

                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-display text-base font-bold text-[var(--text-primary)]">
                                  {stop.stop_name}
                                </h4>
                                <span className="text-xs font-mono-data text-[var(--text-muted)]">
                                  {stop.stop_code}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                                {stop.landmark}
                                {stop.interchange_note ? ` · ${stop.interchange_note}` : ''}
                              </p>

                              {acc && (
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[var(--text-secondary)]">
                                  <span>
                                    Kerb ramp: <strong className="text-[var(--text-primary)]">{formatStatusText(acc.kerb_ramp)}</strong>
                                  </span>
                                  <span>
                                    Tactile paving: <strong className="text-[var(--text-primary)]">{formatStatusText(acc.tactile_paving)}</strong>
                                  </span>
                                  <span>
                                    Braille signage: <strong className="text-[var(--text-primary)]">{formatStatusText(acc.braille_signage)}</strong>
                                  </span>
                                  <span>
                                    Seating: <strong className="text-[var(--text-primary)]">{acc.shelter_seating ? 'Yes' : 'No'}</strong>
                                  </span>
                                </div>
                              )}

                              {acc && (
                                <p className="text-xs text-[var(--text-muted)] italic">
                                  Audit note ({acc.last_verified_date}): {acc.audit_note}
                                </p>
                              )}
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                              {acc && <VerificationLabel status={acc.verification_status} compact />}
                              <button
                                type="button"
                                disabled={!speechSupported}
                                onClick={() =>
                                  speak(
                                    `${stop.stop_name}, stop code ${stop.stop_code}. ${stop.landmark}. Kerb ramp is ${acc ? formatStatusText(acc.kerb_ramp) : 'unknown'}. Tactile paving is ${acc ? formatStatusText(acc.tactile_paving) : 'unknown'}. ${acc?.audit_note ?? ''}`,
                                    stop.stop_name
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer min-h-[36px] px-2 rounded-lg"
                              >
                                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Speak</span>
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </Card>
              ) : activeTab === 'schedule' ? (
                <Card padding="md" className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                        Static Scheduled Trips
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Scheduled GTFS stop_times — illustrative timetable, not live arrival predictions.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="trip-select" className="text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                        Trip:
                      </label>
                      <select
                        id="trip-select"
                        value={selectedTripId}
                        onChange={(e) => void handleTripChange(e.target.value)}
                        className="uap-input min-h-[42px] rounded-xl px-3 text-xs sm:text-sm font-mono-data"
                      >
                        {trips.map((t) => (
                          <option key={t.trip_id} value={t.trip_id}>
                            {t.service_label} → {t.trip_headsign}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedTrip && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span>
                        Trip ID: <strong className="font-mono-data text-[var(--text-primary)]">{selectedTrip.trip_id}</strong>
                      </span>
                      <span>
                        Headsign: <strong className="text-[var(--text-primary)]">{selectedTrip.trip_headsign}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
                        GTFS wheelchair_accessible:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {selectedTrip.wheelchair_accessible === 1
                            ? 'Accessible (1)'
                            : selectedTrip.wheelchair_accessible === 2
                              ? 'Not accessible (2)'
                              : 'Unknown / Unverified (0)'}
                        </strong>
                      </span>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-strong)] text-xs text-[var(--text-muted)]">
                          <th className="py-2.5 pr-4 font-semibold">Seq</th>
                          <th className="py-2.5 pr-4 font-semibold">Stop Name</th>
                          <th className="py-2.5 pr-4 font-semibold">Code</th>
                          <th className="py-2.5 pr-4 font-semibold text-right">Static Arrival</th>
                          <th className="py-2.5 font-semibold text-right">Facility Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {stopTimes.map((st) => {
                          const stop = stopsById.get(st.stop_id);
                          const acc = stopAccMap[st.stop_id];
                          return (
                            <tr key={`${st.trip_id}-${st.stop_sequence}`}>
                              <td className="py-3 pr-4 font-mono-data text-xs text-[var(--text-muted)]">
                                {st.stop_sequence}
                              </td>
                              <td className="py-3 pr-4 font-semibold text-[var(--text-primary)]">
                                {stop?.stop_name ?? st.stop_id}
                              </td>
                              <td className="py-3 pr-4 font-mono-data text-xs text-[var(--text-secondary)]">
                                {stop?.stop_code ?? '—'}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono-data font-semibold text-[var(--text-primary)] whitespace-nowrap">
                                {formatStaticTime(st.arrival_time)}
                              </td>
                              <td className="py-3 text-right">
                                {acc ? <VerificationLabel status={acc.verification_status} compact /> : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ) : (
                <Card padding="md" className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    GTFS Static &amp; Realtime-Ready Separation
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    RouteCue isolates core GTFS transit entities from accessibility audits so agencies
                    can publish verified ramp and tactile records independently without breaking static feed imports.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      { name: 'agencies & routes', detail: 'Agency metadata, corridor labels, route_id, headways.' },
                      { name: 'stops', detail: 'stop_id, stop_code, lat/lon coordinates, landmarks.' },
                      { name: 'trips & stop_times', detail: 'Ordered stop_sequence and static HH:MM:SS schedules.' },
                      { name: 'route_ & stop_accessibility', detail: 'Decoupled verification_status, kerb ramps, Braille, audit dates.' },
                    ].map((tbl) => (
                      <div
                        key={tbl.name}
                        className="rounded-xl p-3.5"
                        style={{
                          backgroundColor: 'var(--surface-secondary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <p className="font-mono-data font-bold text-[var(--text-primary)]">{tbl.name}</p>
                        <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">{tbl.detail}</p>
                      </div>
                    ))}
                  </div>
                  <div
                    className="rounded-xl p-3.5 text-xs text-[var(--text-secondary)]"
                    style={{
                      backgroundColor: 'var(--surface-inset)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <strong className="text-[var(--text-primary)]">Realtime Adapter Slot:</strong>{' '}
                    <span className="font-mono-data">isRealtimeAvailable = {String(transitDataProvider.isRealtimeAvailable)}</span>.{' '}
                    When an authorized GTFS-RT endpoint is connected server-side, vehicle positions populate via{' '}
                    <span className="font-mono-data">getRealtimePositions(routeId)</span> without changing RouteCue UI components.
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
