import {
  GTFS_AGENCIES,
  GTFS_ROUTES,
  GTFS_STOPS,
  GTFS_STOP_TIMES,
  GTFS_TRIPS,
  ROUTE_ACCESSIBILITY,
  SAMPLE_DATA_DISCLOSURE,
  STOP_ACCESSIBILITY,
} from '../data/routecueData';
import type {
  GtfsAgency,
  GtfsRoute,
  GtfsStop,
  GtfsStopTime,
  GtfsTrip,
  RouteAccessibilityInfo,
  StopAccessibilityInfo,
  TransitDataProvider,
  TransitRealtimeVehiclePosition,
} from '../types/platform';

/**
 * Static GTFS-ready sample provider.
 * Future integration: replace with an adapter fetching agency GTFS static feeds
 * and optional GTFS-RT protobuf/JSON endpoints via server proxy.
 */
export class StaticGtfsSampleProvider implements TransitDataProvider {
  readonly providerName = 'RouteCue Static GTFS-Style Sample Feed';
  readonly isRealtimeAvailable = false;
  readonly dataDisclosure = SAMPLE_DATA_DISCLOSURE;

  async getAgencies(): Promise<GtfsAgency[]> {
    return [...GTFS_AGENCIES];
  }

  async getRoutes(): Promise<GtfsRoute[]> {
    return [...GTFS_ROUTES];
  }

  async getAllStops(): Promise<GtfsStop[]> {
    return [...GTFS_STOPS];
  }

  async getTripsForRoute(routeId: string): Promise<GtfsTrip[]> {
    return GTFS_TRIPS.filter((t) => t.route_id === routeId);
  }

  async getStopTimesForTrip(tripId: string): Promise<GtfsStopTime[]> {
    return GTFS_STOP_TIMES.filter((st) => st.trip_id === tripId).sort(
      (a, b) => a.stop_sequence - b.stop_sequence
    );
  }

  async getStopsForRoute(routeId: string): Promise<GtfsStop[]> {
    const trips = await this.getTripsForRoute(routeId);
    const primaryTrip = trips.find((t) => t.direction_id === 0) ?? trips[0];
    if (!primaryTrip) return [];

    const stopTimes = await this.getStopTimesForTrip(primaryTrip.trip_id);
    const stopsById = new Map(GTFS_STOPS.map((s) => [s.stop_id, s]));
    return stopTimes
      .map((st) => stopsById.get(st.stop_id))
      .filter((s): s is GtfsStop => Boolean(s));
  }

  async getRouteAccessibility(routeId: string): Promise<RouteAccessibilityInfo | null> {
    return ROUTE_ACCESSIBILITY[routeId] ?? null;
  }

  async getStopAccessibility(stopId: string): Promise<StopAccessibilityInfo | null> {
    return STOP_ACCESSIBILITY[stopId] ?? null;
  }

  async getRealtimePositions(_routeId: string): Promise<TransitRealtimeVehiclePosition[]> {
    // Deliberately returns empty — prototype never fabricates live GPS vehicle positions.
    return [];
  }
}

export const transitDataProvider: TransitDataProvider = new StaticGtfsSampleProvider();

export function formatStaticTime(hhmmss: string): string {
  const [hStr, mStr] = hhmmss.split(':');
  const hour = Number(hStr);
  if (Number.isNaN(hour)) return hhmmss;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(displayHour).padStart(2, '0')}:${mStr} ${suffix}`;
}
