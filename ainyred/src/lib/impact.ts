import type { AppState } from "./types";

export interface ImpactStats {
  services: number;
  mypes: number;
  kgRecovered: number;
  co2Kg: number;
  circularRoutes: number;
  kmShared: number;
}

/**
 * Cumulative impact shown in the demo. It combines a labelled historical demo
 * baseline with the activity that already exists in the local data set.
 */
export function getImpactStats(state: AppState): ImpactStats {
  const delivered = state.transportRequests.filter((request) => request.status === "entregada");
  const shared = state.transportRequests.filter((request) => request.shared);
  const deliveredWeight = delivered.reduce((total, request) => total + request.weightKg, 0);
  const sharedKm = shared.reduce((total, request) => total + request.distanceKm, 0);
  const kgRecovered = 12480 + Math.round(deliveredWeight * 0.35);

  return {
    services: 100 + delivered.length,
    mypes: 38 + state.companyDirectory.length,
    kgRecovered,
    co2Kg: 1860 + Math.round(kgRecovered * 0.12),
    circularRoutes: 24 + shared.length,
    kmShared: 8750 + Math.round(sharedKm)
  };
}
