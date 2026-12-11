"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import type {
  AppNotification,
  AppSettings,
  AppState,
  BidStatus,
  CommercialRequest,
  CompanyFormality,
  CompanyRecord,
  Connectivity,
  Conversation,
  Dispute,
  Driver,
  Incident,
  IncidentStatus,
  Locale,
  MarketingRequest,
  Message,
  Payment,
  PaymentMethod,
  PlanId,
  Product,
  ReputationThreshold,
  RnpStatus,
  Role,
  SectorId,
  Specialist,
  Tender,
  TenderBid,
  TenderStatus,
  TransportOffer,
  TransportRequest,
  User,
  WeatherAlert
} from "@/lib/types";
import { createDemoState } from "@/lib/demo-data";
import {
  createSessionToken,
  hashPassword,
  verifyPassword
} from "@/lib/auth";
import { findRouteDistance } from "@/lib/geo";
import { uid } from "@/lib/utils";

const STORAGE_KEY = "ainyred_state_v2";
const SESSION_COOKIE = "ainyred_session";

function setSessionCookie(token: string | null) {
  if (typeof document === "undefined") return;
  if (token) {
    document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  } else {
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

function withAudit(state: AppState, action: string, target: string): AppState {
  return {
    ...state,
    auditLogs: [
      {
        id: uid("a"),
        actor: state.session?.name ?? "Sistema (demo)",
        action,
        target,
        at: new Date().toISOString()
      },
      ...state.auditLogs
    ].slice(0, 80)
  };
}

function notify(
  state: AppState,
  notification: Omit<AppNotification, "id" | "at" | "read">
): AppState {
  return {
    ...state,
    notifications: [
      { ...notification, id: uid("n"), at: new Date().toISOString(), read: false },
      ...state.notifications
    ].slice(0, 40)
  };
}

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  company: string;
  sector: SectorId;
  role: Role;
  locale: Locale;
  acceptedTerms: boolean;
}

export interface IncidentInput {
  type: Incident["type"];
  title?: string;
  description: string;
  route: string;
  place: string;
  lat: number;
  lng: number;
  severity: Incident["severity"];
  photoCompression: Incident["photoCompression"];
  photoUrl?: string;
  photoSizeKb?: number;
  confirmedComplete?: boolean;
}

export interface TransportRequestInput {
  origin: string;
  destination: string;
  datetime: string;
  cargo: string;
  weightKg: number;
  volumeM3: number;
  passengers: number;
  price: number;
  description: string;
  shared: boolean;
}

export interface StoreActions {
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string; user?: User }>;
  register: (input: RegisterInput) => Promise<{ ok: boolean; error?: string; user?: User }>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (patch: Partial<User>) => void;
  setConnectivity: (value: Connectivity) => void;
  addIncident: (input: IncidentInput) => Incident | null;
  confirmIncident: (id: string) => void;
  setIncidentStatus: (id: string, status: IncidentStatus) => void;
  addWeatherAlert: (input: {
    title: string;
    area: string;
    level: WeatherAlert["level"];
    lat: number;
    lng: number;
  }) => void;
  addTransportRequest: (input: TransportRequestInput) => TransportRequest | null;
  makeOffer: (requestId: string, price: number, etaMinutes: number, note: string) => void;
  acceptOffer: (requestId: string, offerId: string) => void;
  advanceTrip: (requestId: string, step: "start" | "pickup" | "deliver") => void;
  sendMessage: (
    conversationId: string,
    input: { text: string; kind?: Message["kind"]; lat?: number; lng?: number; emergency?: boolean }
  ) => void;
  syncPending: () => void;
  addConversation: (input: {
    title: string;
    subtitle: string;
    sector?: SectorId;
    route?: string;
    type?: Conversation["type"];
  }) => Conversation;
  markConversationRead: (id: string) => void;
  addProduct: (input: Omit<Product, "id" | "createdAt" | "producer" | "sponsored" | "available">) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  updateSpecialist: (id: string, patch: Partial<Specialist>) => void;
  addPortfolioItem: (specialistId: string, input: { title: string; metric: string }) => void;
  removePortfolioItem: (specialistId: string, itemId: string) => void;
  createManagedUser: (input: {
    name: string;
    email: string;
    company: string;
    sector: SectorId;
    roles: Role[];
    plan: PlanId;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateManagedUser: (id: string, patch: Partial<User>) => void;
  deleteManagedUser: (id: string) => void;
  submitBid: (input: {
    tenderId: string;
    amount: number;
    note: string;
  }) => { ok: boolean; error?: string };
  createTender: (input: {
    title: string;
    entity: string;
    description: string;
    sector: SectorId;
    budget: number;
    deadline: string;
    location: string;
    requirements: string;
    rnpRequired: boolean;
    status: TenderStatus;
  }) => void;
  updateTender: (id: string, patch: Partial<Tender>) => void;
  deleteTender: (id: string) => void;
  setBidStatus: (id: string, status: BidStatus) => void;
  registerRnp: (input: {
    companyId: string;
    rnpNumber: string;
    rnpStatus: RnpStatus;
    validUntil?: string;
    requestFormalization?: boolean;
  }) => void;
  formalizeCompany: (companyId: string, status: CompanyFormality) => void;
  createCompanyRecord: (input: {
    name: string;
    owner: string;
    sector: SectorId;
    location: string;
    status: CompanyFormality;
    rnpNumber?: string;
    rnpStatus: RnpStatus;
    plan: PlanId;
  }) => void;
  updateCompanyRecord: (id: string, patch: Partial<CompanyRecord>) => void;
  deleteCompanyRecord: (id: string) => void;
  recordPayment: (input: {
    plan: PlanId;
    method: PaymentMethod;
    amount: number;
    reference: string;
  }) => void;
  addCommercialRequest: (input: Omit<CommercialRequest, "id" | "createdAt" | "buyer" | "status">) => void;
  addMarketingRequest: (input: { specialistId: string; need: string; budget: number }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  changePlan: (plan: PlanId) => void;
  reviewDocument: (kind: "driver" | "provider", id: string, document: string, approved: boolean) => void;
  toggleDriverAvailability: (id: string) => void;
  updateThresholds: (thresholds: ReputationThreshold[]) => void;
  addDispute: (input: { kind: Dispute["kind"]; target: string; reason: string }) => void;
  resolveDispute: (id: string) => void;
  restoreDemo: () => void;
  deleteAccount: () => void;
}

interface StoreValue {
  state: AppState;
  actions: StoreActions;
  hydrated: boolean;
  isPremium: boolean;
  isPlus: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

function mergePersisted(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<AppState>;
  if (!Array.isArray(candidate.incidents) || !Array.isArray(candidate.users)) return null;
  const demo = createDemoState();
  const merged: AppState = { ...demo, ...candidate } as AppState;
  merged.settings = { ...demo.settings, ...(candidate.settings ?? {}) };
  merged.settings.plans = demo.settings.plans.map((plan) => {
    const stored = merged.settings.plans.find((item) => item.id === plan.id);
    return stored ? { ...plan, price: stored.price } : plan;
  });
  merged.tenders = merged.tenders ?? demo.tenders;
  merged.bids = merged.bids ?? demo.bids;
  merged.companyDirectory = merged.companyDirectory ?? demo.companyDirectory;
  merged.companyHistory = merged.companyHistory ?? demo.companyHistory;
  merged.payments = merged.payments ?? demo.payments;
  merged.session = candidate.session ?? null;
  merged.demo = true;
  return merged;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => createDemoState());
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const merged = mergePersisted(JSON.parse(stored));
        if (merged) {
          setState(merged);
          if (merged.session) setSessionCookie(createSessionToken());
          else setSessionCookie(null);
        }
      } else {
        setSessionCookie(null);
      }
    } catch {
      // corrupted demo storage: keep clean demo state
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      hydratedRef.current = true;
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable — demo continues in memory
    }
  }, [state, hydrated]);

  const login = useCallback(
    async (email: string, password: string) => {
      const trimmed = email.trim().toLowerCase();
      if (!trimmed.includes("@") || password.length < 6) {
        return { ok: false, error: "invalid" };
      }
      const found = state.users.find((user) => user.email.toLowerCase() === trimmed);
      if (!found || !found.passwordSalt || !found.passwordHash) {
        return { ok: false, error: "invalid" };
      }
      const valid = await verifyPassword(password, found.passwordSalt, found.passwordHash);
      if (!valid) return { ok: false, error: "invalid" };
      setState((prev) => ({ ...prev, session: found }));
      setSessionCookie(createSessionToken());
      return { ok: true, user: found };
    },
    [state.users]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      if (!input.acceptedTerms) return { ok: false, error: "terms" };
      if (!input.email.includes("@") || input.password.length < 6 || !input.name.trim()) {
        return { ok: false, error: "invalid" };
      }
      const email = input.email.trim().toLowerCase();
      const exists = state.users.some((user) => user.email.toLowerCase() === email);
      if (exists) return { ok: false, error: "exists" };
      const { salt, hash } = await hashPassword(input.password);
      const user: User = {
        id: uid("u"),
        name: input.name.trim(),
        email,
        phone: input.phone ?? "",
        company: input.company.trim() || "Mi MYPE",
        sector: input.sector,
        roles: [input.role],
        locale: input.locale,
        plan: "normal",
        subscription: "prueba",
        avatarTone: 2,
        passwordSalt: salt,
        passwordHash: hash,
        createdAt: new Date().toISOString(),
        gpsConsent: false,
        emergencyNotifications: true
      };
      setState((prev) => {
        const existsCompany = prev.companyDirectory.some(
          (company) => company.name.toLowerCase() === user.company.toLowerCase()
        );
        const company: CompanyRecord = {
          id: uid("co"),
          name: user.company,
          owner: user.name,
          sector: user.sector,
          location: "Cusco",
          status: "informal",
          rnpStatus: "no_inscrito",
          plan: user.plan,
          createdAt: user.createdAt
        };
        return {
          ...prev,
          users: [user, ...prev.users],
          session: user,
          companyDirectory: existsCompany
            ? prev.companyDirectory
            : [company, ...prev.companyDirectory],
          companyHistory: existsCompany
            ? prev.companyHistory
            : [
                {
                  id: uid("hist"),
                  companyId: company.id,
                  kind: "registro" as const,
                  title: "Marca registrada en Ainyred",
                  detail: "Perfil creado al registrarse. Pendiente de formalización y RNP.",
                  at: user.createdAt
                },
                ...prev.companyHistory
              ]
        };
      });
      setSessionCookie(createSessionToken());
      return { ok: true, user };
    },
    [state.users]
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, session: null }));
    setSessionCookie(null);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const user = state.session;
      if (!user?.passwordSalt || !user.passwordHash) {
        return { ok: false, error: "unsupported" };
      }
      if (newPassword.length < 8) return { ok: false, error: "weak" };
      const valid = await verifyPassword(currentPassword, user.passwordSalt, user.passwordHash);
      if (!valid) return { ok: false, error: "invalid" };
      const { salt, hash } = await hashPassword(newPassword);
      setState((prev) => {
        if (!prev.session) return prev;
        const updated = { ...prev.session, passwordSalt: salt, passwordHash: hash };
        return {
          ...prev,
          session: updated,
          users: prev.users.map((item) => (item.id === updated.id ? updated : item))
        };
      });
      return { ok: true };
    },
    [state.session]
  );

  const updateProfile = useCallback((patch: Partial<User>) => {
    setState((prev) => {
      if (!prev.session) return prev;
      const updated = { ...prev.session, ...patch };
      return {
        ...prev,
        session: updated,
        users: prev.users.map((user) => (user.id === updated.id ? updated : user))
      };
    });
  }, []);

  const setConnectivity = useCallback((value: Connectivity) => {
    setState((prev) => ({ ...prev, connectivity: value }));
  }, []);

  const addIncident = useCallback((input: IncidentInput) => {
    let created: Incident | null = null;
    setState((prev) => {
      const severityTitle: Record<Incident["severity"], string> = {
        baja: "Reporte de vía",
        media: "Incidencia vial",
        alta: "Incidencia grave"
      };
      const incident: Incident = {
        id: uid("i"),
        type: input.type,
        title: input.title?.trim() || `${severityTitle[input.severity]} — ${input.place}`,
        description: input.description.trim(),
        route: input.route,
        place: input.place,
        lat: input.lat,
        lng: input.lng,
        severity: input.severity,
        status: "pendiente",
        reporter: prev.session?.name ?? "Invitado",
        official: false,
        votes: 0,
        photoCompression: input.photoCompression,
        photoUrl: input.photoUrl,
        photoSizeKb: input.photoSizeKb,
        confirmedComplete: input.confirmedComplete,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      created = incident;
      const next = { ...prev, incidents: [incident, ...prev.incidents] };
      return withAudit(
        notify(next, {
          title: "Nueva incidencia registrada",
          body: `${incident.title} en ${incident.place}. Pendiente de validación.`,
          kind: "incidencia",
          href: "/incidencias"
        }),
        "Incidencia creada",
        incident.title
      );
    });
    return created;
  }, []);

  const confirmIncident = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((incident) =>
        incident.id === id
          ? {
              ...incident,
              votes: incident.votes + 1,
              status: incident.status === "pendiente" ? "comunidad" : incident.status,
              updatedAt: new Date().toISOString()
            }
          : incident
      )
    }));
  }, []);

  const setIncidentStatus = useCallback((id: string, status: IncidentStatus) => {
    setState((prev) => {
      const target = prev.incidents.find((incident) => incident.id === id);
      const next = {
        ...prev,
        incidents: prev.incidents.map((incident) =>
          incident.id === id
            ? {
                ...incident,
                status,
                official: status === "validada" ? true : incident.official,
                updatedAt: new Date().toISOString()
              }
            : incident
        )
      };
      return withAudit(next, "Incidencia actualizada", `${target?.title ?? id} → ${status}`);
    });
  }, []);

  const addWeatherAlert = useCallback(
    (input: { title: string; area: string; level: WeatherAlert["level"]; lat: number; lng: number }) => {
      setState((prev) => {
        const alert: WeatherAlert = {
          id: uid("w"),
          title: input.title,
          area: input.area,
          level: input.level,
          source: "Entidad colaboradora (demo)",
          updatedAt: new Date().toISOString(),
          validUntil: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
          lat: input.lat,
          lng: input.lng
        };
        const next = { ...prev, weather: [alert, ...prev.weather] };
        return withAudit(
          notify(next, {
            title: "Alerta oficial publicada",
            body: `${alert.title} — ${alert.area}`,
            kind: "clima",
            href: "/mapa"
          }),
          "Alerta oficial publicada",
          alert.title
        );
      });
    },
    []
  );

  const addTransportRequest = useCallback((input: TransportRequestInput) => {
    let created: TransportRequest | null = null;
    setState((prev) => {
      const request: TransportRequest = {
        id: uid("t"),
        code: `RM-${2700 + prev.transportRequests.length}`,
        requester: prev.session?.name ?? "Invitado",
        company: prev.session?.company ?? "Mi MYPE",
        sector: prev.session?.sector ?? "turismo",
        origin: input.origin,
        destination: input.destination,
        datetime: input.datetime,
        cargo: input.cargo,
        weightKg: input.weightKg,
        volumeM3: input.volumeM3,
        passengers: input.passengers,
        price: input.price,
        description: input.description,
        status: "abierta",
        shared: input.shared,
        distanceKm: findRouteDistance(input.origin, input.destination),
        offers: [],
        createdAt: new Date().toISOString()
      };
      created = request;
      return { ...prev, transportRequests: [request, ...prev.transportRequests] };
    });
    return created;
  }, []);

  const makeOffer = useCallback(
    (requestId: string, price: number, etaMinutes: number, note: string) => {
      setState((prev) => {
        const me = prev.session;
        const driver = prev.drivers.find((d) => d.name === me?.name);
        const offer: TransportOffer = {
          id: uid("o"),
          driverId: driver?.id ?? me?.id ?? "guest",
          driverName: me?.name ?? "Transportista",
          price,
          etaMinutes,
          level: driver?.level ?? 1,
          rating: driver?.rating ?? 4.5,
          status: "pendiente",
          note,
          createdAt: new Date().toISOString()
        };
        const next = {
          ...prev,
          transportRequests: prev.transportRequests.map((request) =>
            request.id === requestId
              ? {
                  ...request,
                  status: request.status === "abierta" ? ("con_ofertas" as const) : request.status,
                  offers: [offer, ...request.offers]
                }
              : request
          )
        };
        return withAudit(
          notify(next, {
            title: "Nueva oferta de transporte",
            body: `${offer.driverName} propuso S/ ${price}.`,
            kind: "transporte",
            href: "/transporte"
          }),
          "Oferta de transporte",
          `${requestId} — S/ ${price}`
        );
      });
    },
    []
  );

  const acceptOffer = useCallback((requestId: string, offerId: string) => {
    setState((prev) => {
      const request = prev.transportRequests.find((r) => r.id === requestId);
      const offer = request?.offers.find((o) => o.id === offerId);
      const next = {
        ...prev,
        transportRequests: prev.transportRequests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: "asignada" as const,
                assignedDriver: offer?.driverName,
                offers: r.offers.map((o) => ({
                  ...o,
                  status: o.id === offerId ? ("aceptada" as const) : ("rechazada" as const)
                }))
              }
            : r
        )
      };
      return withAudit(
        notify(next, {
          title: "Servicio de transporte asignado",
          body: `${offer?.driverName ?? "Transportista"} fue seleccionado para ${request?.code ?? "el pedido"}.`,
          kind: "transporte",
          href: "/transporte"
        }),
        "Oferta aceptada",
        request?.code ?? requestId
      );
    });
  }, []);

  const advanceTrip = useCallback((requestId: string, step: "start" | "pickup" | "deliver") => {
    setState((prev) => {
      const request = prev.transportRequests.find((r) => r.id === requestId);
      const status = step === "deliver" ? ("entregada" as const) : ("en_curso" as const);
      const next = {
        ...prev,
        transportRequests: prev.transportRequests.map((r) =>
          r.id === requestId ? { ...r, status } : r
        )
      };
      return withAudit(
        notify(next, {
          title: step === "deliver" ? "Entrega confirmada" : "Servicio actualizado",
          body: `${request?.code ?? "Pedido"} — ${step === "start" ? "servicio iniciado" : step === "pickup" ? "recogida confirmada" : "entrega completada"}.`,
          kind: "transporte",
          href: "/transporte"
        }),
        step === "deliver" ? "Entrega confirmada" : "Recorrido actualizado",
        request?.code ?? requestId
      );
    });
  }, []);

  const sendMessage = useCallback(
    (
      conversationId: string,
      input: { text: string; kind?: Message["kind"]; lat?: number; lng?: number; emergency?: boolean }
    ) => {
      setState((prev) => {
        const offline = prev.connectivity === "offline";
        const message: Message = {
          id: uid("msg"),
          conversationId,
          author: prev.session?.name ?? "Yo",
          mine: true,
          kind: input.emergency ? "emergency" : input.kind ?? "text",
          text: input.text,
          lat: input.lat,
          lng: input.lng,
          at: new Date().toISOString(),
          status: offline ? "pendiente" : "enviado"
        };
        const next = {
          ...prev,
          messages: [...prev.messages, message],
          conversations: prev.conversations.map((c) =>
            c.id === conversationId ? { ...c, lastAt: message.at, unread: 0 } : c
          )
        };
        return offline
          ? next
          : { ...next, messages: next.messages.map((m) => (m.id === message.id ? { ...m, status: "entregado" } : m)) };
      });
    },
    []
  );

  const syncPending = useCallback(() => {
    setState((prev) => {
      const pending = prev.messages.filter((m) => m.status === "pendiente").length;
      if (!pending) return prev;
      const next = {
        ...prev,
        messages: prev.messages.map((m) =>
          m.status === "pendiente" ? { ...m, status: "enviado" as const } : m
        )
      };
      return notify(next, {
        title: "Sincronización completada",
        body: `${pending} mensaje(s) enviados al recuperar conectividad.`,
        kind: "sistema",
        href: "/comunicacion"
      });
    });
  }, []);

  const addConversation = useCallback(
    (input: { title: string; subtitle: string; sector?: SectorId; route?: string; type?: Conversation["type"] }) => {
      const conversation: Conversation = {
        id: uid("c"),
        type: input.type ?? "group",
        title: input.title,
        subtitle: input.subtitle,
        members: input.type === "direct" ? 2 : 1,
        sector: input.sector,
        route: input.route,
        unread: 0,
        lastAt: new Date().toISOString()
      };
      setState((prev) => ({ ...prev, conversations: [conversation, ...prev.conversations] }));
      return conversation;
    },
    []
  );

  const markConversationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((conversation) =>
        conversation.id === id ? { ...conversation, unread: 0 } : conversation
      )
    }));
  }, []);

  const addProduct = useCallback(
    (input: Omit<Product, "id" | "createdAt" | "producer" | "sponsored" | "available">) => {
      setState((prev) => {
        const product: Product = {
          ...input,
          id: uid("pr"),
          producer: prev.session?.company ?? "Mi MYPE",
          createdAt: new Date().toISOString(),
          available: true,
          sponsored: false
        };
        return { ...prev, products: [product, ...prev.products] };
      });
    },
    []
  );

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((product) =>
        product.id === id ? { ...product, ...patch } : product
      )
    }));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.products.find((product) => product.id === id);
      return withAudit(
        { ...prev, products: prev.products.filter((product) => product.id !== id) },
        "Producto retirado",
        target?.title ?? id
      );
    });
  }, []);

  const updateSpecialist = useCallback((id: string, patch: Partial<Specialist>) => {
    setState((prev) => ({
      ...prev,
      specialists: prev.specialists.map((specialist) =>
        specialist.id === id ? { ...specialist, ...patch } : specialist
      )
    }));
  }, []);

  const addPortfolioItem = useCallback(
    (specialistId: string, input: { title: string; metric: string }) => {
      setState((prev) => ({
        ...prev,
        specialists: prev.specialists.map((specialist) =>
          specialist.id === specialistId
            ? {
                ...specialist,
                portfolio: [
                  ...specialist.portfolio,
                  { id: uid("pf"), title: input.title, metric: input.metric }
                ]
              }
            : specialist
        )
      }));
    },
    []
  );

  const removePortfolioItem = useCallback((specialistId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      specialists: prev.specialists.map((specialist) =>
        specialist.id === specialistId
          ? {
              ...specialist,
              portfolio: specialist.portfolio.filter((item) => item.id !== itemId)
            }
          : specialist
      )
    }));
  }, []);

  const createManagedUser = useCallback(
    async (input: {
      name: string;
      email: string;
      company: string;
      sector: SectorId;
      roles: Role[];
      plan: PlanId;
      password: string;
    }) => {
      const email = input.email.trim().toLowerCase();
      if (!email.includes("@") || input.password.length < 8 || !input.name.trim()) {
        return { ok: false, error: "invalid" };
      }
      if (state.users.some((user) => user.email.toLowerCase() === email)) {
        return { ok: false, error: "exists" };
      }
      const { salt, hash } = await hashPassword(input.password);
      const user: User = {
        id: uid("u"),
        name: input.name.trim(),
        email,
        phone: "",
        company: input.company.trim() || "Mi MYPE",
        sector: input.sector,
        roles: input.roles.length ? input.roles : ["empresario"],
        locale: "es",
        plan: input.plan,
        subscription: "activa",
        avatarTone: Math.floor(Math.random() * 6),
        passwordSalt: salt,
        passwordHash: hash,
        createdAt: new Date().toISOString(),
        gpsConsent: false,
        emergencyNotifications: true
      };
      setState((prev) => {
        const company: CompanyRecord = {
          id: uid("co"),
          name: user.company,
          owner: user.name,
          sector: user.sector,
          location: "Cusco",
          status: "informal",
          rnpStatus: "no_inscrito",
          plan: user.plan,
          createdAt: user.createdAt
        };
        return withAudit(
          {
            ...prev,
            users: [user, ...prev.users],
            companyDirectory: [company, ...prev.companyDirectory],
            companyHistory: [
              {
                id: uid("hist"),
                companyId: company.id,
                kind: "registro" as const,
                title: "Marca registrada en Ainyred",
                detail: "Ficha creada por administración.",
                at: user.createdAt
              },
              ...prev.companyHistory
            ]
          },
          "Usuario creado",
          user.email
        );
      });
      return { ok: true };
    },
    [state.users]
  );

  const updateManagedUser = useCallback((id: string, patch: Partial<User>) => {
    setState((prev) =>
      withAudit(
        {
          ...prev,
          users: prev.users.map((user) => (user.id === id ? { ...user, ...patch } : user)),
          session: prev.session?.id === id ? { ...prev.session, ...patch } : prev.session
        },
        "Usuario actualizado",
        id
      )
    );
  }, []);

  const deleteManagedUser = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.users.find((user) => user.id === id);
      return withAudit(
        { ...prev, users: prev.users.filter((user) => user.id !== id) },
        "Usuario eliminado",
        target?.email ?? id
      );
    });
  }, []);

  const submitBid = useCallback(
    (input: { tenderId: string; amount: number; note: string }) => {
      const session = state.session;
      if (!session) return { ok: false, error: "session" };
      const tender = state.tenders.find((item) => item.id === input.tenderId);
      if (!tender) return { ok: false, error: "closed" };
      if (!["publicada", "en_evaluacion"].includes(tender.status)) {
        return { ok: false, error: "closed" };
      }
      if (new Date(tender.deadline).getTime() < Date.now()) {
        return { ok: false, error: "closed" };
      }
      if (session.plan !== "plus" && !session.roles.includes("admin")) {
        return { ok: false, error: "plan" };
      }
      const company =
        state.companyDirectory.find((item) => item.name === session.company) ??
        state.companyDirectory.find((item) => item.owner === session.name);
      if (!company) return { ok: false, error: "company" };
      if (company.status !== "formal") return { ok: false, error: "formal" };
      if (company.rnpStatus !== "vigente") return { ok: false, error: "rnp" };
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: "amount" };
      }
      if (
        state.bids.some(
          (bid) => bid.tenderId === input.tenderId && bid.companyId === company.id
        )
      ) {
        return { ok: false, error: "duplicate" };
      }
      const bid: TenderBid = {
        id: uid("bid"),
        tenderId: input.tenderId,
        companyId: company.id,
        companyName: company.name,
        amount: input.amount,
        status: "recibida",
        note: input.note,
        submittedAt: new Date().toISOString()
      };
      setState((prev) => {
        const next = {
          ...prev,
          bids: [bid, ...prev.bids],
          companyHistory: [
            {
              id: uid("hist"),
              companyId: company.id,
              kind: "licitacion" as const,
              title: `Postulación a ${tender.code}`,
              detail: `Monto ofertado S/ ${input.amount.toLocaleString("es-PE")}.`,
              at: bid.submittedAt
            },
            ...prev.companyHistory
          ]
        };
        return withAudit(
          notify(next, {
            title: "Postulación registrada",
            body: `${tender.code} · ${company.name}`,
            kind: "comercial",
            href: "/licitaciones"
          }),
          "Postulación a licitación",
          `${tender.code} · ${company.name}`
        );
      });
      return { ok: true };
    },
    [state.bids, state.companyDirectory, state.session, state.tenders]
  );

  const createTender = useCallback(
    (input: {
      title: string;
      entity: string;
      description: string;
      sector: SectorId;
      budget: number;
      deadline: string;
      location: string;
      requirements: string;
      rnpRequired: boolean;
      status: TenderStatus;
    }) => {
      setState((prev) => {
        const tender: Tender = {
          id: uid("lic"),
          code: `LIC-2026-${String(prev.tenders.length + 1).padStart(3, "0")}`,
          title: input.title,
          entity: input.entity,
          description: input.description,
          sector: input.sector,
          budget: input.budget,
          deadline: new Date(input.deadline).toISOString(),
          publishedAt: new Date().toISOString(),
          status: input.status,
          requirements: input.requirements
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          rnpRequired: input.rnpRequired,
          planRequired: "plus",
          location: input.location,
          createdAt: new Date().toISOString()
        };
        return withAudit(
          { ...prev, tenders: [tender, ...prev.tenders] },
          "Licitación creada",
          `${tender.code} · ${tender.title}`
        );
      });
    },
    []
  );

  const updateTender = useCallback((id: string, patch: Partial<Tender>) => {
    setState((prev) => {
      const target = prev.tenders.find((tender) => tender.id === id);
      const next = {
        ...prev,
        tenders: prev.tenders.map((tender) =>
          tender.id === id ? { ...tender, ...patch } : tender
        )
      };
      return withAudit(next, "Licitación actualizada", target?.code ?? id);
    });
  }, []);

  const deleteTender = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tenders.find((tender) => tender.id === id);
      return withAudit(
        {
          ...prev,
          tenders: prev.tenders.filter((tender) => tender.id !== id),
          bids: prev.bids.filter((bid) => bid.tenderId !== id)
        },
        "Licitación eliminada",
        target?.code ?? id
      );
    });
  }, []);

  const setBidStatus = useCallback((id: string, status: BidStatus) => {
    setState((prev) => {
      const target = prev.bids.find((bid) => bid.id === id);
      return withAudit(
        {
          ...prev,
          bids: prev.bids.map((bid) => (bid.id === id ? { ...bid, status } : bid))
        },
        "Estado de postulación actualizado",
        `${target?.companyName ?? id} · ${status}`
      );
    });
  }, []);

  const registerRnp = useCallback(
    (input: {
      companyId: string;
      rnpNumber: string;
      rnpStatus: RnpStatus;
      validUntil?: string;
      requestFormalization?: boolean;
    }) => {
      setState((prev) => {
        if (
          !prev.session?.roles.includes("admin") &&
          prev.companyDirectory.find((item) => item.id === input.companyId)?.owner !==
            prev.session?.name
        ) {
          return prev;
        }
        const company = prev.companyDirectory.find((item) => item.id === input.companyId);
        if (!company) return prev;
        const nextStatus = input.requestFormalization
          ? company.status === "formal"
            ? "formal"
            : "en_proceso"
          : company.status;
        const next = {
          ...prev,
          companyDirectory: prev.companyDirectory.map((item) =>
            item.id === input.companyId
              ? {
                  ...item,
                  rnpNumber: input.rnpNumber,
                  rnpStatus: input.rnpStatus,
                  rnpValidUntil: input.validUntil
                    ? new Date(input.validUntil).toISOString()
                    : item.rnpValidUntil,
                  status: nextStatus as CompanyFormality
                }
              : item
          ),
          companyHistory: [
            {
              id: uid("hist"),
              companyId: input.companyId,
              kind: "rnp" as const,
              title: `RNP ${input.rnpStatus} · ${input.rnpNumber}`,
              detail: input.requestFormalization
                ? "Solicitud de formalización registrada con expediente RNP."
                : "Datos de RNP actualizados.",
              at: new Date().toISOString()
            },
            ...prev.companyHistory
          ]
        };
        return withAudit(next, "RNP actualizado", `${company.name} · ${input.rnpNumber}`);
      });
    },
    []
  );

  const formalizeCompany = useCallback((companyId: string, status: CompanyFormality) => {
    setState((prev) => {
      const company = prev.companyDirectory.find((item) => item.id === companyId);
      if (!company) return prev;
      if (
        !prev.session?.roles.includes("admin") &&
        company.owner !== prev.session?.name
      ) {
        return prev;
      }
      const next = {
        ...prev,
        companyDirectory: prev.companyDirectory.map((item) =>
          item.id === companyId
            ? {
                ...item,
                status,
                formalizedAt:
                  status === "formal" ? new Date().toISOString() : item.formalizedAt
              }
            : item
        ),
        companyHistory: [
          {
            id: uid("hist"),
            companyId,
            kind: "formalizacion" as const,
            title:
              status === "formal"
                ? "Empresa formalizada"
                : status === "en_proceso"
                  ? "Formalización en proceso"
                  : "Marca registrada como informal",
            detail:
              status === "formal"
                ? "Expediente aprobado. La empresa ya puede postular a licitaciones."
                : "Se inició el seguimiento de formalización y RNP.",
            at: new Date().toISOString()
          },
          ...prev.companyHistory
        ]
      };
      return withAudit(next, "Estado de formalización actualizado", `${company.name} · ${status}`);
    });
  }, []);

  const createCompanyRecord = useCallback(
    (input: {
      name: string;
      owner: string;
      sector: SectorId;
      location: string;
      status: CompanyFormality;
      rnpNumber?: string;
      rnpStatus: RnpStatus;
      plan: PlanId;
    }) => {
      setState((prev) => {
        const company: CompanyRecord = {
          id: uid("co"),
          name: input.name,
          owner: input.owner,
          sector: input.sector,
          location: input.location,
          status: input.status,
          rnpNumber: input.rnpNumber,
          rnpStatus: input.rnpStatus,
          plan: input.plan,
          createdAt: new Date().toISOString()
        };
        const next = {
          ...prev,
          companyDirectory: [company, ...prev.companyDirectory],
          companyHistory: [
            {
              id: uid("hist"),
              companyId: company.id,
              kind: "registro" as const,
              title: "Marca registrada en Ainyred",
              detail: "Ficha empresarial creada desde administración.",
              at: company.createdAt
            },
            ...prev.companyHistory
          ]
        };
        return withAudit(next, "Empresa/marca creada", company.name);
      });
    },
    []
  );

  const updateCompanyRecord = useCallback((id: string, patch: Partial<CompanyRecord>) => {
    setState((prev) => {
      const company = prev.companyDirectory.find((item) => item.id === id);
      return withAudit(
        {
          ...prev,
          companyDirectory: prev.companyDirectory.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          )
        },
        "Ficha empresarial actualizada",
        company?.name ?? id
      );
    });
  }, []);

  const deleteCompanyRecord = useCallback((id: string) => {
    setState((prev) => {
      const company = prev.companyDirectory.find((item) => item.id === id);
      return withAudit(
        {
          ...prev,
          companyDirectory: prev.companyDirectory.filter((item) => item.id !== id),
          companyHistory: prev.companyHistory.filter((event) => event.companyId !== id)
        },
        "Marca retirada del directorio",
        company?.name ?? id
      );
    });
  }, []);

  const recordPayment = useCallback(
    (input: { plan: PlanId; method: PaymentMethod; amount: number; reference: string }) => {
      setState((prev) => {
        if (!prev.session) return prev;
        const payment: Payment = {
          id: uid("pay"),
          userId: prev.session.id,
          company: prev.session.company,
          plan: input.plan,
          method: input.method,
          amount: input.amount,
          status: "pagado",
          reference: input.reference,
          demo: true,
          createdAt: new Date().toISOString()
        };
        const session: User = {
          ...prev.session,
          plan: input.plan,
          subscription: "activa"
        };
        const next = {
          ...prev,
          session,
          users: prev.users.map((user) => (user.id === session.id ? session : user)),
          payments: [payment, ...prev.payments]
        };
        return withAudit(
          notify(next, {
            title: "Pago de demostración registrado",
            body: `${input.plan} · ${input.method} · ${input.reference}`,
            kind: "sistema",
            href: "/suscripciones"
          }),
          "Pago registrado (demo)",
          `${input.plan} · ${input.reference}`
        );
      });
    },
    []
  );

  const addCommercialRequest = useCallback(
    (input: Omit<CommercialRequest, "id" | "createdAt" | "buyer" | "status">) => {
      setState((prev) => {
        const request: CommercialRequest = {
          ...input,
          id: uid("cr"),
          buyer: prev.session?.company ?? "Mi MYPE",
          createdAt: new Date().toISOString(),
          status: "abierta"
        };
        return { ...prev, commercialRequests: [request, ...prev.commercialRequests] };
      });
    },
    []
  );

  const addMarketingRequest = useCallback(
    (input: { specialistId: string; need: string; budget: number }) => {
      setState((prev) => {
        const request: MarketingRequest = {
          id: uid("mr"),
          company: prev.session?.company ?? "Mi MYPE",
          specialistId: input.specialistId,
          need: input.need,
          budget: input.budget,
          status: "nueva",
          createdAt: new Date().toISOString()
        };
        return { ...prev, marketingRequests: [request, ...prev.marketingRequests] };
      });
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true }))
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const changePlan = useCallback((plan: PlanId) => {
    setState((prev) => {
      if (!prev.session) return prev;
      const session: User = { ...prev.session, plan, subscription: "activa" };
      const next = {
        ...prev,
        session,
        users: prev.users.map((user) => (user.id === session.id ? session : user))
      };
      return withAudit(next, "Plan actualizado", `${plan} — ${session.company}`);
    });
  }, []);

  const reviewDocument = useCallback(
    (kind: "driver" | "provider", id: string, document: string, approved: boolean) => {
      setState((prev) => {
        const next: AppState =
          kind === "driver"
            ? {
                ...prev,
                drivers: prev.drivers.map((driver) =>
                  driver.id === id
                    ? {
                        ...driver,
                        verified: approved
                          ? driver.docs.every((doc) => doc.name === document || doc.status === "aprobado")
                          : driver.verified,
                        docs: driver.docs.map((doc) =>
                          doc.name === document
                            ? { ...doc, status: approved ? "aprobado" : "rechazado" }
                            : doc
                        )
                      }
                    : driver
                )
              }
            : {
                ...prev,
                providers: prev.providers.map((provider) =>
                  provider.id === id
                    ? { ...provider, verified: approved }
                    : provider
                )
              };
        return withAudit(
          notify(next, {
            title: approved ? "Documentación aprobada" : "Documentación rechazada",
            body: `${document} — ${kind === "driver" ? "transportista" : "proveedor"}`,
            kind: "sistema",
            href: "/admin"
          }),
          approved ? "Documento aprobado" : "Documento rechazado",
          `${id} — ${document}`
        );
      });
    },
    []
  );

  const toggleDriverAvailability = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((driver) =>
        driver.id === id ? { ...driver, available: !driver.available } : driver
      )
    }));
  }, []);

  const updateThresholds = useCallback((thresholds: ReputationThreshold[]) => {
    setState((prev) => {
      const next = {
        ...prev,
        settings: { ...prev.settings, reputation: thresholds }
      };
      return withAudit(next, "Umbrales de reputación actualizados", "Panel administrativo");
    });
  }, []);

  const addDispute = useCallback(
    (input: { kind: Dispute["kind"]; target: string; reason: string }) => {
      setState((prev) => {
        const dispute: Dispute = {
          id: uid("dp"),
          kind: input.kind,
          reporter: prev.session?.name ?? "Invitado",
          target: input.target,
          reason: input.reason,
          status: "abierta",
          createdAt: new Date().toISOString()
        };
        return withAudit(
          { ...prev, disputes: [dispute, ...prev.disputes] },
          "Denuncia registrada",
          input.target
        );
      });
    },
    []
  );

  const resolveDispute = useCallback((id: string) => {
    setState((prev) => {
      const next = {
        ...prev,
        disputes: prev.disputes.map((dispute) =>
          dispute.id === id ? { ...dispute, status: "resuelta" as const } : dispute
        )
      };
      return withAudit(next, "Denuncia resuelta", id);
    });
  }, []);

  const restoreDemo = useCallback(() => {
    setState((prev) => {
      const fresh = createDemoState();
      const existing = prev.session;
      const session = existing
        ? fresh.users.find((user) => user.email === existing.email) ?? existing
        : null;
      setSessionCookie(session ? createSessionToken() : null);
      return {
        ...fresh,
        users:
          session && !fresh.users.some((user) => user.email === session.email)
            ? [session, ...fresh.users]
            : fresh.users,
        session
      };
    });
  }, []);

  const deleteAccount = useCallback(() => {
    setState((prev) => {
      if (!prev.session) return prev;
      return {
        ...prev,
        users: prev.users.filter((user) => user.id !== prev.session?.id),
        session: null
      };
    });
    setSessionCookie(null);
  }, []);

  const actions = useMemo<StoreActions>(
    () => ({
      login,
      register,
      logout,
      changePassword,
      updateProfile,
      setConnectivity,
      addIncident,
      confirmIncident,
      setIncidentStatus,
      addWeatherAlert,
      addTransportRequest,
      makeOffer,
      acceptOffer,
      advanceTrip,
      sendMessage,
      syncPending,
      addConversation,
      markConversationRead,
      addProduct,
      updateProduct,
      deleteProduct,
      updateSpecialist,
      addPortfolioItem,
      removePortfolioItem,
      createManagedUser,
      updateManagedUser,
      deleteManagedUser,
      submitBid,
      createTender,
      updateTender,
      deleteTender,
      setBidStatus,
      registerRnp,
      formalizeCompany,
      createCompanyRecord,
      updateCompanyRecord,
      deleteCompanyRecord,
      recordPayment,
      addCommercialRequest,
      addMarketingRequest,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      changePlan,
      reviewDocument,
      toggleDriverAvailability,
      updateThresholds,
      addDispute,
      resolveDispute,
      restoreDemo,
      deleteAccount
    }),
    [
      login, register, logout, changePassword, updateProfile, setConnectivity, addIncident,
      confirmIncident, setIncidentStatus, addWeatherAlert, addTransportRequest, makeOffer, acceptOffer,
      advanceTrip, sendMessage, syncPending, addConversation, markConversationRead, addProduct,
      updateProduct, deleteProduct, updateSpecialist, addPortfolioItem, removePortfolioItem,
      createManagedUser, updateManagedUser, deleteManagedUser,
      submitBid, createTender, updateTender, deleteTender, setBidStatus,
      registerRnp, formalizeCompany, createCompanyRecord, updateCompanyRecord,
      deleteCompanyRecord, recordPayment,
      addCommercialRequest, addMarketingRequest, markNotificationRead,
      markAllNotificationsRead, updateSettings, changePlan, reviewDocument,
      toggleDriverAvailability, updateThresholds, addDispute, resolveDispute, restoreDemo, deleteAccount
    ]
  );

  const value = useMemo<StoreValue>(
    () => ({
      state,
      actions,
      hydrated,
      isPremium: Boolean(state.session && state.session.plan !== "normal"),
      isPlus: state.session?.plan === "plus"
    }),
    [state, actions, hydrated]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function useSession() {
  const { state } = useStore();
  return state.session;
}

export function driverLevelLabel(level: number) {
  return ["Registrado", "Verificado", "Bronce", "Plata", "Oro", "Élite"][level] ?? "Registrado";
}

export type { Driver };

