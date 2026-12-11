export type Locale = "es" | "qu" | "en";

export type SectorId = "turismo" | "agroindustria" | "textil";

export type Role =
  | "empresario"
  | "transportista"
  | "productor"
  | "proveedor"
  | "marketing"
  | "entidad"
  | "admin";

export type PlanId = "normal" | "premium" | "plus";

export type TenderStatus =
  | "borrador"
  | "publicada"
  | "en_evaluacion"
  | "adjudicada"
  | "cerrada"
  | "desierta";

export type BidStatus =
  | "recibida"
  | "en_evaluacion"
  | "observada"
  | "adjudicada"
  | "no_adjudicada"
  | "retirada";

export type RnpStatus =
  | "no_inscrito"
  | "en_tramite"
  | "vigente"
  | "observado"
  | "vencido";

export type CompanyFormality = "informal" | "en_proceso" | "formal";

export type PaymentMethod =
  | "yape"
  | "plin"
  | "interbank"
  | "bcp"
  | "bbva"
  | "scotiabank"
  | "mercadopago"
  | "culqi"
  | "card";

export type SubscriptionStatus =
  | "activa"
  | "pendiente"
  | "vencida"
  | "cancelada"
  | "prueba";

export type Connectivity = "online" | "satellite" | "limited" | "offline";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  sector: SectorId;
  roles: Role[];
  locale: Locale;
  plan: PlanId;
  subscription: SubscriptionStatus;
  avatarTone: number;
  avatarUrl?: string;
  passwordHash?: string;
  passwordSalt?: string;
  createdAt: string;
  gpsConsent: boolean;
  emergencyNotifications: boolean;
}

export type IncidentType =
  | "derrumbe"
  | "huaico"
  | "inundacion"
  | "accidente"
  | "bloqueo"
  | "deslizamiento"
  | "restringida"
  | "habilitada"
  | "climatica"
  | "otra";

export type IncidentStatus =
  | "pendiente"
  | "comunidad"
  | "confirmada"
  | "validada"
  | "resuelta"
  | "desactualizada";

export type Severity = "baja" | "media" | "alta";

export interface Incident {
  id: string;
  type: IncidentType;
  title: string;
  description: string;
  route: string;
  place: string;
  lat: number;
  lng: number;
  severity: Severity;
  status: IncidentStatus;
  reporter: string;
  official: boolean;
  votes: number;
  photoPreset?: string;
  photoUrl?: string;
  photoSizeKb?: number;
  confirmedComplete?: boolean;
  photoCompression: "alta" | "estandar" | "original";
  createdAt: string;
  updatedAt: string;
}

export interface WeatherAlert {
  id: string;
  title: string;
  area: string;
  level: "amarillo" | "naranja" | "rojo";
  source: string;
  updatedAt: string;
  validUntil: string;
  lat: number;
  lng: number;
}

export interface Driver {
  id: string;
  name: string;
  company: string;
  phone: string;
  base: string;
  lat: number;
  lng: number;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  km: number;
  trips: number;
  rating: number;
  reviews: number;
  available: boolean;
  verified: boolean;
  vehicle: {
    type: "camioneta" | "camion" | "furgon" | "bus" | "moto" | "trailer";
    plate: string;
    capacityKg: number;
    refrigerated: boolean;
  };
  docs: { name: string; status: "aprobado" | "pendiente" | "rechazado" }[];
  sector: SectorId;
  lastSeen: string;
  photoUrl?: string;
}

export type TransportStatus =
  | "abierta"
  | "con_ofertas"
  | "asignada"
  | "en_curso"
  | "entregada"
  | "cancelada";

export interface TransportOffer {
  id: string;
  driverId: string;
  driverName: string;
  price: number;
  etaMinutes: number;
  level: number;
  rating: number;
  status: "pendiente" | "aceptada" | "rechazada";
  note?: string;
  createdAt: string;
}

export interface TransportRequest {
  id: string;
  code: string;
  requester: string;
  company: string;
  sector: SectorId;
  origin: string;
  destination: string;
  datetime: string;
  cargo: string;
  weightKg: number;
  volumeM3: number;
  passengers: number;
  price: number;
  description: string;
  status: TransportStatus;
  shared: boolean;
  distanceKm: number;
  offers: TransportOffer[];
  assignedDriver?: string;
  createdAt: string;
}

export interface Provider {
  id: string;
  name: string;
  sector: SectorId;
  specialty: string;
  location: string;
  rating: number;
  reviews: number;
  servicesCompleted: number;
  verified: boolean;
  level: number;
  available: boolean;
  priceFrom: number;
  priceUnit: string;
  services: string[];
  sponsored: boolean;
  years: number;
  photoUrl?: string;
}

export interface Product {
  id: string;
  title: string;
  category: string;
  sector: SectorId;
  producer: string;
  location: string;
  price: number;
  unit: string;
  quantity: number;
  available: boolean;
  emoji: string;
  imageUrl?: string;
  createdAt: string;
  sponsored: boolean;
}

export interface CommercialRequest {
  id: string;
  title: string;
  buyer: string;
  sector: SectorId;
  quantity: string;
  budget: number;
  deadline: string;
  status: "abierta" | "en_negociacion" | "cerrada";
  description: string;
  createdAt: string;
}

export type SpecialistCategory =
  | "community_manager"
  | "trafficker"
  | "meta_ads"
  | "google_ads"
  | "tiktok_ads"
  | "diseno_grafico"
  | "editor_video"
  | "filmmaker"
  | "fotografo"
  | "creador_contenido"
  | "desarrollo_web"
  | "seo"
  | "consultor"
  | "ventas"
  | "agencia";

export interface Specialist {
  id: string;
  name: string;
  specialty: string;
  categories: SpecialistCategory[];
  experienceYears: number;
  rating: number;
  reviews: number;
  completed: number;
  priceFrom: number;
  modality: "remoto" | "presencial" | "mixto";
  sectors: SectorId[];
  sponsored: boolean;
  available: boolean;
  bio: string;
  photoUrl?: string;
  portfolio: { id: string; title: string; metric: string }[];
}

export interface MarketingRequest {
  id: string;
  company: string;
  specialistId: string;
  need: string;
  budget: number;
  status: "nueva" | "cotizada" | "contratada" | "cerrada";
  createdAt: string;
}

export interface Conversation {
  id: string;
  type: "direct" | "group" | "order";
  title: string;
  subtitle: string;
  members: number;
  sector?: SectorId;
  route?: string;
  orderRef?: string;
  unread: number;
  lastAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  author: string;
  mine: boolean;
  kind: "text" | "image" | "audio" | "location" | "emergency";
  text: string;
  lat?: number;
  lng?: number;
  at: string;
  status: "enviado" | "entregado" | "pendiente" | "fallido";
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: "incidencia" | "clima" | "transporte" | "comercial" | "sistema";
  at: string;
  read: boolean;
  href: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
}

export interface Dispute {
  id: string;
  kind: "denuncia_usuario" | "informacion_falsa" | "reclamo_servicio";
  reporter: string;
  target: string;
  reason: string;
  status: "abierta" | "en_revision" | "resuelta";
  createdAt: string;
}

export interface PricingPlan {
  id: PlanId;
  name: string;
  price: number;
  features: string[];
}

export interface CompanyRecord {
  id: string;
  name: string;
  owner: string;
  sector: SectorId;
  location: string;
  status: CompanyFormality;
  rnpNumber?: string;
  rnpStatus: RnpStatus;
  rnpValidUntil?: string;
  plan: PlanId;
  formalizedAt?: string;
  createdAt: string;
}

export interface CompanyHistoryEvent {
  id: string;
  companyId: string;
  kind: "registro" | "rnp" | "formalizacion" | "licitacion" | "adjudicacion";
  title: string;
  detail: string;
  at: string;
}

export interface Tender {
  id: string;
  code: string;
  entity: string;
  title: string;
  description: string;
  sector: SectorId;
  budget: number;
  deadline: string;
  publishedAt: string;
  status: TenderStatus;
  requirements: string[];
  rnpRequired: boolean;
  planRequired: "plus";
  location: string;
  createdAt: string;
}

export interface TenderBid {
  id: string;
  tenderId: string;
  companyId: string;
  companyName: string;
  amount: number;
  technicalScore?: number;
  status: BidStatus;
  note: string;
  submittedAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  company: string;
  plan: PlanId;
  method: PaymentMethod;
  amount: number;
  status: "pagado" | "pendiente";
  reference: string;
  demo: boolean;
  createdAt: string;
}

export interface ReputationThreshold {
  level: number;
  name: string;
  km: number;
  trips: number;
  minRating: number;
}

export interface AppSettings {
  plans: PricingPlan[];
  commissionMarketing: number;
  commissionLogistics: number;
  reputation: ReputationThreshold[];
  quechuaReviewStatus: "borrador" | "en_revision" | "validado";
  whatsappConnected: boolean;
  satelliteTestMode: "no_iniciado" | "pruebas" | "validado";
  soundAlerts: boolean;
  alertWhatsapp: string;
}

export interface AppState {
  users: User[];
  session: User | null;
  incidents: Incident[];
  weather: WeatherAlert[];
  drivers: Driver[];
  transportRequests: TransportRequest[];
  providers: Provider[];
  products: Product[];
  commercialRequests: CommercialRequest[];
  specialists: Specialist[];
  marketingRequests: MarketingRequest[];
  conversations: Conversation[];
  messages: Message[];
  notifications: AppNotification[];
  disputes: Dispute[];
  auditLogs: AuditLog[];
  tenders: Tender[];
  bids: TenderBid[];
  companyDirectory: CompanyRecord[];
  companyHistory: CompanyHistoryEvent[];
  payments: Payment[];
  settings: AppSettings;
  locale: Locale;
  theme: "light" | "dark";
  connectivity: Connectivity;
  demo: boolean;
}
