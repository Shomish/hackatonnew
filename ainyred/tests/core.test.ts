import { describe, expect, it } from "vitest";
import { haversineKm, toCsv } from "../src/lib/utils";
import { findRouteDistance, PLACES } from "../src/lib/geo";
import { createDemoState } from "../src/lib/demo-data";
import { incidentMapColor } from "../src/lib/labels";
import { incidentCompleteness } from "../src/lib/incidents";
import { DEMO_PASSWORD, verifyPassword } from "../src/lib/auth";
import { getImpactStats } from "../src/lib/impact";
import es from "../src/lib/i18n/es";
import en from "../src/lib/i18n/en";
import qu from "../src/lib/i18n/qu";

describe("demo dataset", () => {
  const state = createDemoState();

  it("contains the requested demonstration volumes", () => {
    expect(state.drivers).toHaveLength(20);
    expect(state.providers).toHaveLength(30);
    expect(state.specialists).toHaveLength(15);
    expect(state.transportRequests).toHaveLength(10);
    expect(state.incidents).toHaveLength(12);
    expect(state.weather).toHaveLength(5);
    expect(state.users.filter((user) => user.id.startsWith("u_company_"))).toHaveLength(50);
    expect(state.products.length).toBeGreaterThanOrEqual(18);
    expect(state.conversations.length).toBeGreaterThanOrEqual(5);
  });

  it("covers all three sectors and the main Cusco corridors", () => {
    const sectors = new Set(state.providers.map((provider) => provider.sector));
    expect(sectors.has("turismo")).toBe(true);
    expect(sectors.has("agroindustria")).toBe(true);
    expect(sectors.has("textil")).toBe(true);
    const places = new Set(state.incidents.map((incident) => incident.place));
    expect(places.size).toBeGreaterThan(3);
  });

  it("does not label demo weather alerts as official real emergencies", () => {
    state.weather.forEach((alert) => {
      expect(alert.source).toContain("demo");
    });
  });

  it("includes the Plus tender dataset and company formalization states", () => {
    expect(state.tenders).toHaveLength(8);
    expect(state.bids).toHaveLength(8);
    expect(state.companyDirectory).toHaveLength(14);
    expect(state.payments).toHaveLength(2);
    const plusPlan = state.settings.plans.find((plan) => plan.id === "plus");
    expect(plusPlan?.price).toBeGreaterThan(0);
    const statuses = new Set(state.companyDirectory.map((company) => company.status));
    expect(statuses.has("formal")).toBe(true);
    expect(statuses.has("informal")).toBe(true);
    expect(statuses.has("en_proceso")).toBe(true);
    const tenderStatuses = new Set(state.tenders.map((tender) => tender.status));
    expect(tenderStatuses.has("publicada")).toBe(true);
    expect(tenderStatuses.has("adjudicada")).toBe(true);
  });

  it("links every company history event to an existing company", () => {
    const companyIds = new Set(state.companyDirectory.map((company) => company.id));
    state.companyHistory.forEach((event) => {
      expect(companyIds.has(event.companyId)).toBe(true);
    });
    state.bids.forEach((bid) => {
      expect(companyIds.has(bid.companyId)).toBe(true);
      expect(state.tenders.some((tender) => tender.id === bid.tenderId)).toBe(true);
    });
  });

  it("marks formal companies with a valid RNP for tender participation", () => {
    const formal = state.companyDirectory.filter((company) => company.status === "formal");
    expect(formal.length).toBeGreaterThan(0);
    expect(formal.some((company) => company.rnpStatus === "vigente")).toBe(true);
  });

  it("keeps driver levels within 0-5 and sorted thresholds ascending", () => {
    state.drivers.forEach((driver) => {
      expect(driver.level).toBeGreaterThanOrEqual(0);
      expect(driver.level).toBeLessThanOrEqual(5);
    });
    const km = state.settings.reputation.map((level) => level.km);
    expect([...km].sort((a, b) => a - b)).toEqual(km);
  });
});

describe("credentials", () => {
  it("seeded demo accounts use the documented PBKDF2 password", async () => {
    const state = createDemoState();
    const admin = state.users.find((user) => user.email === "admin@ainyred.pe");
    expect(admin?.passwordSalt).toBeTruthy();
    expect(admin?.passwordHash).toBeTruthy();
    const valid = await verifyPassword(DEMO_PASSWORD, admin!.passwordSalt!, admin!.passwordHash!);
    expect(valid).toBe(true);
    const invalid = await verifyPassword("incorrecta", admin!.passwordSalt!, admin!.passwordHash!);
    expect(invalid).toBe(false);
  });

  it("never stores the plain demo password in user records", () => {
    const state = createDemoState();
    const serialized = JSON.stringify(state.users);
    expect(serialized.includes(DEMO_PASSWORD)).toBe(false);
  });
});

describe("incident completeness", () => {
  it("scores complete demo incidents at 100%", () => {
    const incident = createDemoState().incidents[0];
    const result = incidentCompleteness(incident);
    expect(result.score).toBe(100);
    expect(result.missing).toHaveLength(0);
  });

  it("reports missing photo, confirmation and description", () => {
    const incident = createDemoState().incidents[0];
    const result = incidentCompleteness({
      ...incident,
      photoUrl: undefined,
      confirmedComplete: false,
      description: ""
    });
    expect(result.score).toBeLessThan(100);
    expect(result.missing).toContain("incidents.photo");
    expect(result.missing).toContain("incidents.confirmComplete");
    expect(result.missing).toContain("incidents.description");
  });
});

describe("cumulative impact", () => {
  it("shows a positive baseline plus current activity", () => {
    const state = createDemoState();
    const impact = getImpactStats(state);
    expect(impact.services).toBeGreaterThanOrEqual(100);
    expect(impact.mypes).toBeGreaterThan(0);
    expect(impact.kgRecovered).toBeGreaterThan(0);
    expect(impact.co2Kg).toBeGreaterThan(0);
    expect(impact.circularRoutes).toBeGreaterThan(0);
  });
});

describe("geo helpers", () => {
  it("estimates road distance above straight-line distance", () => {
    const cusco = PLACES.find((place) => place.name === "Cusco")!;
    const urubamba = PLACES.find((place) => place.name === "Urubamba")!;
    const straight = haversineKm(cusco, urubamba);
    const road = findRouteDistance("Cusco", "Urubamba");
    expect(road).toBeGreaterThan(straight);
    expect(road).toBeGreaterThan(40);
    expect(road).toBeLessThan(150);
  });
});

describe("incident map colours", () => {
  const base = createDemoState().incidents[0];
  it("uses green for resolved roads", () => {
    expect(incidentMapColor({ ...base, status: "resuelta" })).toBe("#16A34A");
  });
  it("uses grey for unverified reports", () => {
    expect(incidentMapColor({ ...base, status: "pendiente" })).toBe("#94A3B8");
  });
  it("uses red for severe verified incidents", () => {
    expect(incidentMapColor({ ...base, status: "validada", severity: "alta" })).toBe("#DC2626");
  });
});

describe("csv export", () => {
  it("escapes quotes and commas", () => {
    const csv = toCsv([{ name: 'MYPE "El Sol", Cusco', total: 12 }]);
    expect(csv).toContain('"MYPE ""El Sol"", Cusco"');
    expect(csv.split("\n")).toHaveLength(2);
  });
});

describe("translations", () => {
  it("spanish and english share the same keys", () => {
    const missingInEn = Object.keys(es).filter((key) => !(key in en));
    expect(missingInEn).toEqual([]);
  });

  it("quechua keys all exist in the spanish fallback", () => {
    const orphans = Object.keys(qu).filter((key) => !(key in es));
    expect(orphans).toEqual([]);
  });
});
