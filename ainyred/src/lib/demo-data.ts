import type {
  AppState,
  CompanyFormality,
  CompanyHistoryEvent,
  CompanyRecord,
  Payment,
  PlanId,
  RnpStatus,
  SectorId,
  Tender,
  TenderStatus,
  TenderBid,
  AppNotification,
  AuditLog,
  CommercialRequest,
  Conversation,
  Dispute,
  Driver,
  Incident,
  IncidentType,
  MarketingRequest,
  Message,
  PricingPlan,
  Product,
  Provider,
  Specialist,
  TransportRequest,
  User,
  WeatherAlert,
  AppSettings
} from "./types";
import { PLACES, findRouteDistance, placeByName } from "./geo";
import { uid } from "./utils";

/** Fixed reference so server and client render identical demo content. */
const REF = new Date("2026-12-11T09:30:00-05:00").getTime();
const at = (minutesAgo: number) => new Date(REF - minutesAgo * 60000).toISOString();
const hours = (h: number) => at(h * 60);

const COMPANY_NAMES = [
  "Textiles Qosqo", "Café Valle Sagrado", "Agencia Inka Trails", "Alpaca Sur", "Agro Andino",
  "Hostal Qori Qente", "Artesanías Chinchero", "Cacao Quillabamba", "Transportes Mamani", "Restaurante Túpac",
  "Lana de Oro", "Frutas de La Convención", "Tours Urubamba", "Miel Andina", "Tejidos Willoq",
  "Café Altura", "Posada Pisac", "Hortalizas Calca", "Textil Ñusta", "Guías Machupicchu",
  "Molino San Jerónimo", "Cerámica Andina", "Cacao VRAEM", "Casa del Tejido", "Aventura Sagrada",
  "Quesos Cusco", "Arte Textil Paucartambo", "Café Orgánico Santa Teresa", "Inka Trek Peru", "Huerto Andino",
  "Agencia Salkantay", "Aceites Esenciales Cusco", "Chompas Acomayo", "Frutícola Urcos", "Hotel Sol de Oro",
  "Textiles Túpac Amaru", "Derivados Lácteos Sicuani", "Tour Sacred Valley", "Mantas de Chinchero", "Café de Altura Quispicanchi",
  "Cerveza Artesanal Andina", "Aventura Vilcanota", "Quinua Real", "Bordados Cusqueños", "Alojamiento Ollantaytambo",
  "Palta de La Convención", "Artesanía Inka", "Panadería Los Andes", "Mercado Comunitario", "Eco Tours Machu"
];

const PERSON_NAMES = [
  "María Quispe", "Rosa Huamán", "Julio Mamani", "Diego Loayza", "Valeria Huamán",
  "Lucía Ttito", "Celestino Auccapuma", "Elena Condori", "José Ccori", "Ana Puma",
  "Luis Chávez", "Karina Huillca", "Miguel Álvarez", "Patricia Sallo", "Raúl Cusi",
  "Sofía Vera", "Andrés Ccama", "Milagros Cruz", "Víctor Apaza", "Carmen Yupanqui",
  "Pablo Quispe", "Ruth Ticona", "Jorge Huamán", "Yolanda Choque", "Edwin Paredes",
  "Norma Ccahuana", "Henry Palomino", "Gloria Auqui", "Washington Ccoya", "Luz Marina Flores",
  "Rómulo Quispe", "Martha Huaraya", "Fredy Ataucuri", "Silvia Ccorimanya", "Efraín Ccasa",
  "Doris Villafuerte", "Néstor Huamán", "Roxana Chura", "Wilber Ccopa", "Elsa Pacheco",
  "Juan Carlos Loayza", "Marisol Huanca", "David Ccahuana", "Kely Quispe", "Emilio Sánchez",
  "Betty Ancori", "René Huillca", "Estela Ccana", "Félix Quispe", "Gladys Mamani"
];

const DRIVER_NAMES = [
  "Julio Mamani", "Efraín Ccasa", "Rómulo Quispe", "Wilber Ccopa", "Félix Quispe",
  "Néstor Huamán", "Edwin Paredes", "René Huillca", "David Ccahuana", "Fredy Ataucuri",
  "Víctor Apaza", "Pablo Quispe", "Emilio Sánchez", "Henry Palomino", "Raúl Cusi",
  "Miguel Álvarez", "Jorge Huamán", "Andrés Ccama", "Luis Chávez", "Washington Ccoya"
];

const SPECIALIST_NAMES = [
  "Diego Loayza", "Roxana Chura", "Kely Quispe", "Marisol Huanca", "Estela Ccana",
  "Silvia Ccorimanya", "Doris Villafuerte", "Martha Huaraya", "Gloria Auqui", "Karen Cárdenas",
  "Piero Guzmán", "Andrea Zegarra", "Fabricio Mendoza", "Nicole Béjar", "Studio Killari"
];

const SPECIALIST_CATEGORIES: Specialist["categories"] = [
  "community_manager", "trafficker", "meta_ads", "google_ads", "tiktok_ads",
  "diseno_grafico", "editor_video", "filmmaker", "fotografo", "creador_contenido",
  "desarrollo_web", "seo", "consultor", "ventas", "agencia"
];

const SPECIALIST_LABELS = [
  "Community Manager", "Trafficker digital", "Especialista Meta Ads", "Especialista Google Ads",
  "Especialista TikTok Ads", "Diseñadora gráfica", "Editor de video", "Filmmaker",
  "Fotógrafa de producto", "Creador de contenido", "Desarrollador web", "Especialista SEO",
  "Consultora de marketing", "Ejecutivo de ventas", "Agencia de marketing"
];

const PRODUCT_PHOTOS = [
  "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1511381939415-e44015466834?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1580894243659-6c4b5f1c7e64?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1559525839-b184a4d698c7?auto=format&fit=crop&w=640&q=65",
  "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=640&q=65"
];

const INCIDENT_PHOTOS = [
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=65",
  "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=900&q=65"
];

const PRODUCT_PRODUCERS = [
  "Café Quillabamba",
  "Cacao Quillabamba",
  "Frutas de La Convención",
  "Textiles Qosqo",
  "Artesanías Chinchero",
  "Alpaca Sur",
  "Agencia Inka Trails",
  "Hostal Qori Qente",
  "Restaurante Túpac",
  "Miel Andina",
  "Quinua Real",
  "Quesos Cusco",
  "Textil Ñusta",
  "Guías Machupicchu",
  "Cerámica Andina",
  "Huerto Andino",
  "Café Orgánico Santa Teresa",
  "Posada Pisac"
];

const INCIDENT_TYPES: IncidentType[] = [
  "derrumbe", "huaico", "inundacion", "accidente", "bloqueo",
  "deslizamiento", "restringida", "habilitada", "climatica", "otra",
  "derrumbe", "bloqueo"
];

const SECTORS = ["turismo", "agroindustria", "textil"] as const;

function sectorOf(index: number) {
  return SECTORS[index % SECTORS.length];
}

function tone(index: number) {
  return index % 6;
}

function buildUsers(): User[] {
  const base: User[] = [
    {
      id: "u_maria",
      name: "María Quispe",
      email: "maria@textilesqosqo.pe",
      phone: "+51 984 112 233",
      company: "Textiles Qosqo",
      sector: "textil",
      roles: ["empresario", "productor"],
      locale: "es",
      plan: "plus",
      subscription: "activa",
      avatarTone: 0,
      passwordSalt: "ybg/BAJygmHPsKYIV3dDjA==",
      passwordHash: "cFDeP1mgvNPFFjsfiWfSo224WCdGzZAu8gEQf4pUleY=",
      avatarUrl: "https://i.pravatar.cc/200?img=5",
      createdAt: hours(24 * 320),
      gpsConsent: true,
      emergencyNotifications: true
    },
    {
      id: "u_julio",
      name: "Julio Mamani",
      email: "julio@transportesmamani.pe",
      phone: "+51 984 445 566",
      company: "Transportes Mamani",
      sector: "agroindustria",
      roles: ["transportista"],
      locale: "es",
      plan: "normal",
      subscription: "activa",
      avatarTone: 1,
      passwordSalt: "cSjCUZkMuB5EvthDJsDbuQ==",
      passwordHash: "SDmNTTagWVlh00seG62LCXRnL/aMnq07/GQsLV5PuEc=",
      avatarUrl: "https://i.pravatar.cc/200?img=33",
      createdAt: hours(24 * 210),
      gpsConsent: true,
      emergencyNotifications: true
    },
    {
      id: "u_rosa",
      name: "Rosa Huamán",
      email: "rosa@agroandino.pe",
      phone: "+51 984 778 899",
      company: "Agro Andino",
      sector: "agroindustria",
      roles: ["proveedor", "productor"],
      locale: "es",
      plan: "premium",
      subscription: "activa",
      avatarTone: 2,
      passwordSalt: "fy7v7fqkINOHwBRaF517rQ==",
      passwordHash: "6n2ArT7FFyb+Ur4xruz/t8huuanSRJxCAA5nyEVWhiY=",
      avatarUrl: "https://i.pravatar.cc/200?img=25",
      createdAt: hours(24 * 180),
      gpsConsent: true,
      emergencyNotifications: true
    },
    {
      id: "u_celestino",
      name: "Celestino Auccapuma",
      email: "celestino@cafequillabamba.pe",
      phone: "+51 984 330 112",
      company: "Café Quillabamba",
      sector: "agroindustria",
      roles: ["productor"],
      locale: "es",
      plan: "normal",
      subscription: "activa",
      avatarTone: 3,
      passwordSalt: "h6kWuU567A0EUXZ3/D01qQ==",
      passwordHash: "tqkzn3Jm6+172F4aG2V8fLA572N48ryXzOkRsobh9oc=",
      avatarUrl: "https://i.pravatar.cc/200?img=49",
      createdAt: hours(24 * 120),
      gpsConsent: true,
      emergencyNotifications: true
    },
    {
      id: "u_diego",
      name: "Diego Loayza",
      email: "diego@estudiowari.pe",
      phone: "+51 984 556 677",
      company: "Estudio Wari",
      sector: "turismo",
      roles: ["marketing"],
      locale: "es",
      plan: "normal",
      subscription: "prueba",
      avatarTone: 4,
      passwordSalt: "A+GCLg4pFDTIhV/FJss2IQ==",
      passwordHash: "J1OEfX3UXTtlkozhQMIpTL7rlfP6cla1gyZQb56E+R0=",
      avatarUrl: "https://i.pravatar.cc/200?img=20",
      createdAt: hours(24 * 60),
      gpsConsent: false,
      emergencyNotifications: true
    },
    {
      id: "u_lucia",
      name: "Lucía Ttito",
      email: "lucia@muniurubamba.gob.pe",
      phone: "+51 984 990 001",
      company: "Municipalidad Provincial de Urubamba",
      sector: "turismo",
      roles: ["entidad"],
      locale: "es",
      plan: "premium",
      subscription: "activa",
      avatarTone: 5,
      passwordSalt: "9NuxQYHS/OTrpSTLZgXEWw==",
      passwordHash: "UCucoyHXFBD2ulcc17+pZPLTOKtQ94PKkF5Owc1Ac/I=",
      avatarUrl: "https://i.pravatar.cc/200?img=60",
      createdAt: hours(24 * 400),
      gpsConsent: true,
      emergencyNotifications: true
    },
    {
      id: "u_valeria",
      name: "Valeria Huamán",
      email: "admin@ainyred.pe",
      phone: "+51 984 000 111",
      company: "Ainyred",
      sector: "turismo",
      roles: ["admin", "entidad"],
      locale: "es",
      plan: "plus",
      subscription: "activa",
      avatarTone: 0,
      passwordSalt: "i5yvm8rF5re3IImiR63Csw==",
      passwordHash: "j//fTfnAcLz2ffYl4/2jrkQmzWZBUaWhLBn7eGJTRfk=",
      avatarUrl: "https://i.pravatar.cc/200?img=66",
      createdAt: hours(24 * 500),
      gpsConsent: true,
      emergencyNotifications: true
    }
  ];

  const extra = COMPANY_NAMES.map((company, index) => {
    const emailSlug = company
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/(^\.|\.$)/g, "");
    return {
      id: `u_company_${index + 1}`,
      name: PERSON_NAMES[(index + 3) % PERSON_NAMES.length],
      email: `${emailSlug}@demo.pe`,
      phone: `+51 9${String(40 + (index % 60)).padStart(2, "0")} ${String(100 + index).padStart(3, "0")} ${String(200 + index).padStart(3, "0")}`,
      company,
      sector: sectorOf(index),
      roles: (
        index % 7 === 0
          ? ["empresario", "proveedor"]
          : index % 5 === 0
            ? ["productor"]
            : ["empresario"]
      ) as User["roles"],
      locale: (index % 9 === 0 ? "en" : "es") as User["locale"],
      plan: (index % 4 === 0 ? "premium" : "normal") as User["plan"],
      subscription: (index % 11 === 0 ? "vencida" : index % 7 === 0 ? "pendiente" : "activa") as User["subscription"],
      avatarTone: tone(index + 2),
      createdAt: hours(24 * (15 + index * 3)),
      gpsConsent: index % 3 !== 0,
      emergencyNotifications: true
    } satisfies User;
  });

  return [...base, ...extra];
}

function buildDrivers(): Driver[] {
  const types: Driver["vehicle"]["type"][] = [
    "camion", "camioneta", "furgon", "trailer", "moto", "bus"
  ];
  return DRIVER_NAMES.map((name, index) => {
    const place = PLACES[(index + 1) % PLACES.length];
    const level = (index === 0 ? 4 : index % 6) as Driver["level"];
    const km = [5230, 312, 1240, 640, 2100, 48, 286, 70, 980, 34, 2440, 520, 112, 1680, 860, 56, 3200, 130, 690, 22][index] ?? 300;
    const docsApproved = level > 0 || index % 4 === 0;
    return {
      id: `d_${index + 1}`,
      name,
      company: index === 0 ? "Transportes Mamani" : `Transportes ${name.split(" ")[1]}`,
      photoUrl: `https://i.pravatar.cc/200?img=${(index * 3) % 60 + 8}`,
      phone: `+51 9${String(51 + (index % 40)).padStart(2, "0")} ${String(300 + index).padStart(3, "0")} ${String(400 + index).padStart(3, "0")}`,
      base: place.name,
      lat: place.lat + (index % 3) * 0.01,
      lng: place.lng + (index % 4) * 0.01,
      level,
      km,
      trips: Math.floor(km / 55),
      rating: Math.round((4.2 + ((index * 7) % 8) / 10) * 10) / 10,
      reviews: 8 + index * 3,
      available: index % 3 !== 0,
      verified: docsApproved,
      vehicle: {
        type: types[index % types.length],
        plate: `V${1 + (index % 9)}${String.fromCharCode(65 + (index % 6))}-${100 + index}`,
        capacityKg: [800, 1200, 2500, 4500, 3500, 12000][index % 6],
        refrigerated: index % 5 === 0
      },
      docs: [
        { name: "DNI", status: docsApproved ? "aprobado" : "pendiente" },
        { name: "Licencia de conducir", status: docsApproved ? "aprobado" : index % 2 ? "pendiente" : "rechazado" },
        { name: "Tarjeta vehicular", status: docsApproved ? "aprobado" : "pendiente" },
        { name: "SOAT", status: index % 4 === 0 ? "aprobado" : index % 3 === 0 ? "pendiente" : "aprobado" },
        { name: "Autorización de transporte", status: index % 2 === 0 ? "aprobado" : "pendiente" }
      ],
      sector: sectorOf(index),
      lastSeen: at(4 + index * 7)
    };
  });
}

function buildProviders(): Provider[] {
  const specialties = [
    "Agencia de viajes", "Operador turístico", "Guía oficial", "Hospedaje", "Restaurante",
    "Transporte turístico", "Café de especialidad", "Cacao y derivados", "Frutas frescas",
    "Insumos agrícolas", "Productos procesados", "Fibra de alpaca", "Materia prima textil",
    "Artesanías", "Prendas textiles", "Servicios de confección", "Catering andino",
    "Logística refrigerada", "Empaque y embalaje", "Marketing turístico", "Diseño de marca",
    "Fotografía gastronómica", "Mantenimiento de vehículos", "Seguridad alimentaria",
    "Certificaciones orgánicas", "Turismo vivencial", "Apicultura", "Quesos artesanales",
    "Textiles técnicos", "Distribución mayorista"
  ];
  return COMPANY_NAMES.slice(0, 30).map((company, index) => {
    const place = PLACES[(index * 3 + 2) % PLACES.length];
    const sector = sectorOf(index);
    const basePrice = [120, 180, 90, 220, 60, 350, 25, 32, 4.5, 55, 12, 38, 45, 85, 95, 150, 28, 260, 15, 400, 300, 250, 180, 220, 500, 140, 22, 35, 60, 210][index] ?? 100;
    return {
      id: `p_${index + 1}`,
      name: company,
      sector,
      specialty: specialties[index],
      photoUrl: PRODUCT_PHOTOS[(index + 3) % PRODUCT_PHOTOS.length],
      location: place.name,
      rating: Math.round((4.1 + ((index * 3) % 9) / 10) * 10) / 10,
      reviews: 6 + index * 4,
      servicesCompleted: 12 + index * 7,
      verified: index % 5 !== 0,
      level: index % 5,
      available: index % 4 !== 0,
      priceFrom: basePrice,
      priceUnit: sector === "turismo" ? "por persona" : "por unidad",
      services: [
        specialties[index],
        sector === "turismo" ? "Atención en español, quechua e inglés" : "Venta al por mayor y menor",
        "Facturación electrónica disponible"
      ],
      sponsored: index % 7 === 0,
      years: 2 + (index % 12)
    };
  });
}

function buildSpecialists(): Specialist[] {
  return SPECIALIST_NAMES.map((name, index) => {
    const category = SPECIALIST_CATEGORIES[index];
    return {
      id: `m_${index + 1}`,
      name,
      specialty: SPECIALIST_LABELS[index],
      photoUrl: `https://i.pravatar.cc/200?img=${(index * 4) % 60 + 4}`,
      categories: [category],
      experienceYears: 2 + (index % 9),
      rating: Math.round((4.3 + ((index * 5) % 7) / 10) * 10) / 10,
      reviews: 10 + index * 5,
      completed: 8 + index * 4,
      priceFrom: [450, 600, 500, 650, 550, 350, 400, 800, 700, 380, 1500, 900, 1200, 500, 2500][index],
      modality: (["remoto", "mixto", "remoto", "remoto", "mixto"] as Specialist["modality"][])[index % 5],
      sectors: [sectorOf(index), sectorOf(index + 1)],
      sponsored: index === 0 || index === 4 || index === 14,
      available: index % 6 !== 5,
      bio: `Especialista en ${SPECIALIST_LABELS[index].toLowerCase()} con experiencia en MYPE de Cusco. Perfil de demostración.`,
      portfolio: [
        { id: `pf_${index + 1}_1`, title: "Campaña de temporada", metric: `+${40 + index * 5}% alcance` },
        { id: `pf_${index + 1}_2`, title: "Contenido para redes", metric: `${12 + index} piezas` },
        { id: `pf_${index + 1}_3`, title: "Caso MYPE local", metric: `ROI ${1 + (index % 4)}.${index % 9}x` }
      ]
    };
  });
}

function buildTransportRequests(drivers: Driver[]): TransportRequest[] {
  const rows: Array<{
    company: string; origin: string; destination: string; cargo: string; price: number;
    status: TransportRequest["status"]; shared: boolean; minute: number; requester: string;
  }> = [
    { company: "Café Valle Sagrado", origin: "Quillabamba", destination: "Cusco", cargo: "Café pergamino", price: 850, status: "con_ofertas", shared: true, minute: 90, requester: "María Quispe" },
    { company: "Textiles Qosqo", origin: "Chinchero", destination: "Cusco", cargo: "Prendas de alpaca", price: 220, status: "con_ofertas", shared: false, minute: 160, requester: "María Quispe" },
    { company: "Frutas de La Convención", origin: "Quillabamba", destination: "Urubamba", cargo: "Palta Hass", price: 620, status: "abierta", shared: true, minute: 240, requester: "Rosa Huamán" },
    { company: "Cacao Quillabamba", origin: "Quillabamba", destination: "Sicuani", cargo: "Cacao en grano", price: 980, status: "asignada", shared: false, minute: 300, requester: "Celestino Auccapuma" },
    { company: "Agencia Inka Trails", origin: "Cusco", destination: "Ollantaytambo", cargo: "Equipaje de turistas", price: 380, status: "en_curso", shared: false, minute: 360, requester: "Diego Loayza" },
    { company: "Hostal Qori Qente", origin: "Cusco", destination: "Pisac", cargo: "Insumos de hospedaje", price: 160, status: "entregada", shared: false, minute: 1100, requester: "Lucía Ttito" },
    { company: "Agro Andino", origin: "Calca", destination: "Cusco", cargo: "Hortalizas", price: 240, status: "abierta", shared: true, minute: 70, requester: "Rosa Huamán" },
    { company: "Textil Ñusta", origin: "Paucartambo", destination: "Cusco", cargo: "Frazadas y mantas", price: 300, status: "con_ofertas", shared: false, minute: 420, requester: "Elena Condori" },
    { company: "Tour Sacred Valley", origin: "Urubamba", destination: "Machupicchu Pueblo", cargo: "Pasajeros", price: 540, status: "entregada", shared: false, minute: 2600, requester: "José Ccori" },
    { company: "Panadería Los Andes", origin: "San Jerónimo", destination: "Saylla", cargo: "Harina e insumos", price: 120, status: "abierta", shared: true, minute: 45, requester: "Ana Puma" }
  ];

  return rows.map((row, index) => {
    const distance = findRouteDistance(row.origin, row.destination);
    const offerCount = row.status === "abierta" ? 0 : 2 + (index % 3);
    const offers = Array.from({ length: offerCount }).map((_, offerIndex) => {
      const driver = drivers[(index * 3 + offerIndex) % drivers.length];
      const priceAdjust = Math.round((offerIndex === 0 ? -30 : 25 + offerIndex * 20) + index * 5);
      return {
        id: `o_${index + 1}_${offerIndex + 1}`,
        driverId: driver.id,
        driverName: driver.name,
        price: Math.max(80, row.price + priceAdjust),
        etaMinutes: 30 + offerIndex * 15 + index * 2,
        level: driver.level,
        rating: driver.rating,
        status: (row.status === "asignada" || row.status === "en_curso" || row.status === "entregada") && offerIndex === 0
          ? "aceptada"
          : "pendiente",
        note: offerIndex === 0 ? "Puedo salir de inmediato, con sogas y cobertores." : "Tengo espacio disponible en la ruta.",
        createdAt: hours(1 + offerIndex)
      } satisfies TransportRequest["offers"][number];
    });
    return {
      id: `t_${index + 1}`,
      code: `RM-${2600 + index}`,
      requester: row.requester,
      company: row.company,
      sector: sectorOf(index),
      origin: row.origin,
      destination: row.destination,
      datetime: at(-row.minute),
      cargo: row.cargo,
      weightKg: [800, 120, 2000, 3500, 400, 90, 600, 250, 900, 300][index],
      volumeM3: [3.2, 0.6, 6.5, 8, 2, 1.2, 4, 1.5, 5, 2.4][index],
      passengers: row.cargo === "Pasajeros" ? 14 : 0,
      price: row.price,
      description: "Carga de demostración. Coordinar horario por chat y verificar accesos por lluvias.",
      status: row.status,
      shared: row.shared,
      distanceKm: distance,
      offers,
      assignedDriver: offers.find((o) => o.status === "aceptada")?.driverName,
      createdAt: hours(2 + index * 3)
    };
  });
}

function buildIncidents(): Incident[] {
  const rows: Array<{
    type: IncidentType; title: string; route: string; place: string;
    status: Incident["status"]; severity: Incident["severity"]; official: boolean;
    description: string; minutes: number;
  }> = [
    { type: "derrumbe", title: "Derrumbe en la vía a Quillabamba", route: "Cusco → Quillabamba", place: "Abra Malaga, km 112", status: "comunidad", severity: "alta", official: false, description: "Piedras y lodo sobre la calzada. Paso restringido a un carril.", minutes: 55 },
    { type: "huaico", title: "Huaico en el sector Chaullay", route: "Quillabamba → Santa Teresa", place: "Chaullay", status: "validada", severity: "alta", official: true, description: "Alerta oficial de la municipalidad. No transitar de noche.", minutes: 120 },
    { type: "inundacion", title: "Inundación parcial en puente", route: "Cusco → Pisac", place: "Puente Pisac", status: "confirmada", severity: "media", official: false, description: "Agua sobre la vía, transitabilidad lenta en horas de lluvia.", minutes: 200 },
    { type: "accidente", title: "Accidente de carga pesada", route: "Cusco → Urubamba", place: "Ollantaytambo", status: "resuelta", severity: "media", official: false, description: "Vehículo retirado de la vía. Circulación normal.", minutes: 480 },
    { type: "bloqueo", title: "Bloqueo por obras de mantenimiento", route: "Cusco → Sicuani", place: "San Pedro", status: "confirmada", severity: "media", official: true, description: "Cierre programado de 06:00 a 10:00 por mantenimiento.", minutes: 300 },
    { type: "deslizamiento", title: "Deslizamiento de talud", route: "Quillabamba → Santa Teresa", place: "Santa María", status: "pendiente", severity: "alta", official: false, description: "Reporte de material suelto en la vía. Pendiente de validación.", minutes: 30 },
    { type: "restringida", title: "Vía restringida por lluvias", route: "Cusco → Paucartambo", place: "Paucartambo", status: "validada", severity: "media", official: true, description: "Restricción nocturna vigente por incremento de caudales.", minutes: 700 },
    { type: "habilitada", title: "Vía habilitada tras limpieza", route: "Cusco → Urubamba", place: "Calca", status: "validada", severity: "baja", official: true, description: "Maquinaria municipal despejó la calzada. Circulación normal.", minutes: 900 },
    { type: "climatica", title: "Lluvias intensas en el valle", route: "Cusco → Urubamba", place: "Valle Sagrado", status: "confirmada", severity: "media", official: true, description: "Precipitaciones moderadas a intensas durante la tarde.", minutes: 65 },
    { type: "otra", title: "Poste caído en la berma", route: "Cusco → San Jerónimo", place: "San Jerónimo", status: "pendiente", severity: "baja", official: false, description: "Poste de alumbrado caído en la berma; no bloquea la vía.", minutes: 150 },
    { type: "bloqueo", title: "Protesta y bloqueo intermitente", route: "Cusco → Sicuani", place: "Urcos", status: "desactualizada", severity: "media", official: false, description: "Reporte sin confirmación reciente. Circular con precaución.", minutes: 1400 },
    { type: "derrumbe", title: "Derrumbe menor en carretera", route: "Cusco → Paucartambo", place: "Puente Mapacho", status: "comunidad", severity: "baja", official: false, description: "Material menor en la berma. Paso libre.", minutes: 320 }
  ];

  return rows.map((row, index) => {
    const place = placeByName(row.place.split(",")[0]);
    return {
      id: `i_${index + 1}`,
      type: row.type,
      title: row.title,
      description: row.description,
      route: row.route,
      place: row.place,
      lat: place.lat + (index % 3) * 0.018 - 0.01,
      lng: place.lng + (index % 4) * 0.016 - 0.02,
      severity: row.severity,
      status: row.status,
      reporter: index % 4 === 0 ? "Comunidad" : index % 3 === 0 ? "Entidad colaboradora" : DRIVER_NAMES[index % DRIVER_NAMES.length],
      official: row.official,
      votes: 3 + ((index * 7) % 20),
      photoCompression: index % 3 === 0 ? "alta" : "estandar",
      photoUrl: INCIDENT_PHOTOS[index % INCIDENT_PHOTOS.length],
      photoSizeKb: 28 + (index % 4) * 14,
      confirmedComplete: true,
      createdAt: at(row.minutes),
      updatedAt: at(Math.max(10, row.minutes - 20))
    };
  });
}

function buildWeather(): WeatherAlert[] {
  return [
    { id: "w_1", title: "Lluvia intensa en La Convención", area: "La Convención", level: "naranja", source: "SENAMHI (demo)", updatedAt: hours(1), validUntil: hours(-20), lat: -12.8633, lng: -72.6931 },
    { id: "w_2", title: "Precipitaciones moderadas en el Valle Sagrado", area: "Urubamba", level: "amarillo", source: "NASA GPM (demo)", updatedAt: hours(2), validUntil: hours(-16), lat: -13.3042, lng: -72.1161 },
    { id: "w_3", title: "Alerta por deslizamientos en ladera", area: "Quispicanchi", level: "amarillo", source: "SENAMHI (demo)", updatedAt: hours(4), validUntil: hours(-14), lat: -13.5886, lng: -71.6028 },
    { id: "w_4", title: "Riesgo alto en ruta a Santa Teresa", area: "Santa Teresa", level: "rojo", source: "Entidad colaboradora (demo)", updatedAt: hours(1), validUntil: hours(-8), lat: -13.1297, lng: -72.5942 },
    { id: "w_5", title: "Neblina en zona altoandina", area: "Paucartambo", level: "amarillo", source: "SENAMHI (demo)", updatedAt: hours(6), validUntil: hours(-10), lat: -13.3167, lng: -71.5917 }
  ];
}

function buildProducts(): Product[] {
  const rows: Array<[string, string, Product["sector"], number, string, string, number, string]> = [
    ["Café orgánico de Quillabamba", "Café", "agroindustria", 32, "kg", "Quillabamba", 450, "☕"],
    ["Cacao fino de aroma", "Cacao", "agroindustria", 28, "kg", "Quillabamba", 300, "🍫"],
    ["Palta Hass de La Convención", "Frutas", "agroindustria", 6.5, "kg", "Quillabamba", 1200, "🥑"],
    ["Chompas de alpaca", "Prendas textiles", "textil", 180, "unidad", "Chinchero", 24, "🧶"],
    ["Mantas tejidas a mano", "Artesanías", "textil", 95, "unidad", "Chinchero", 40, "🧵"],
    ["Fibra de alpaca procesada", "Fibra de alpaca", "textil", 120, "kg", "Paucartambo", 80, "🐑"],
    ["Tours Valle Sagrado", "Operadores", "turismo", 120, "por persona", "Urubamba", 30, "🏞️"],
    ["Noche de hospedaje rural", "Hospedajes", "turismo", 85, "por noche", "Ollantaytambo", 12, "🛏️"],
    ["Menú andino para grupos", "Restaurantes", "turismo", 25, "por persona", "Cusco", 60, "🍲"],
    ["Miel de eucalipto", "Productos procesados", "agroindustria", 18, "botella", "Calca", 90, "🍯"],
    ["Quinua real orgánica", "Productos agrícolas", "agroindustria", 9.5, "kg", "Sicuani", 500, "🌾"],
    ["Queso andino artesanal", "Productos procesados", "agroindustria", 22, "kg", "Acomayo", 70, "🧀"],
    ["Servicio de confección", "Servicios de confección", "textil", 250, "pedido", "Cusco", 15, "✂️"],
    ["Guía oficial de trekking", "Guías", "turismo", 180, "por día", "Machupicchu Pueblo", 8, "🥾"],
    ["Artesanía en cerámica", "Artesanías", "textil", 45, "unidad", "Pisac", 35, "🏺"],
    ["Hortalizas frescas", "Productos agrícolas", "agroindustria", 3.5, "kg", "Calca", 300, "🥬"],
    ["Café tostado en grano", "Café", "agroindustria", 42, "kg", "Santa Teresa", 60, "🫘"],
    ["Alojamiento con desayuno", "Hospedajes", "turismo", 110, "por noche", "Pisac", 10, "🏨"]
  ];
  return rows.map(([title, category, sector, price, unit, location, quantity, emoji], index) => ({
    id: `pr_${index + 1}`,
    title,
    category,
    sector,
    producer: PRODUCT_PRODUCERS[index] ?? COMPANY_NAMES[index % COMPANY_NAMES.length],
    location,
    price,
    unit,
    quantity,
    available: index % 9 !== 8,
    emoji,
    imageUrl: PRODUCT_PHOTOS[index % PRODUCT_PHOTOS.length],
    createdAt: hours(2 + index * 5),
    sponsored: index === 0 || index === 6
  }));
}

function buildCommercialRequests(): CommercialRequest[] {
  const rows: Array<[string, string, CommercialRequest["sector"], string, number, string, CommercialRequest["status"], string]> = [
    ["Compra de café para cafetería", "Café Altura", "agroindustria", "150 kg mensuales", 6000, "2026-12-20", "abierta", "Buscamos café tostado con entrega mensual en Cusco."],
    ["Proveedor de mantas para hotel", "Hotel Sol de Oro", "textil", "60 unidades", 5400, "2026-12-18", "en_negociacion", "Mantas de alpaca con diseño corporativo para 20 habitaciones."],
    ["Operador para paquetes de 2 días", "Aventura Sagrada", "turismo", "8 salidas mensuales", 9000, "2026-12-28", "abierta", "Buscamos operador local para Valle Sagrado y Machupicchu."],
    ["Palta Hass para restaurantes", "Restaurante Túpac", "agroindustria", "400 kg semanales", 3200, "2026-12-16", "abierta", "Entrega en Cusco, producto fresco de La Convención."],
    ["Insumos de empaque", "Cacao VRAEM", "agroindustria", "2,000 bolsas", 1800, "2026-12-22", "cerrada", "Bolsas kraft con válvula para café y cacao."],
    ["Fotografía de producto", "Artesanías Chinchero", "textil", "40 fotos", 1200, "2026-12-30", "en_negociacion", "Necesitamos catálogo para tienda online."]
  ];
  return rows.map(([title, buyer, sector, quantity, budget, deadline, status, description], index) => ({
    id: `cr_${index + 1}`,
    title,
    buyer,
    sector,
    quantity,
    budget,
    deadline,
    status,
    description,
    createdAt: hours(3 + index * 8)
  }));
}

function buildConversations(): { conversations: Conversation[]; messages: Message[] } {
  const conversations: Conversation[] = [
    { id: "c_sector_agro", type: "group", title: "Agroindustria Cusco", subtitle: "Grupo sectorial · 48 miembros", members: 48, sector: "agroindustria", unread: 2, lastAt: at(12) },
    { id: "c_route_quillabamba", type: "group", title: "Ruta Cusco → Quillabamba", subtitle: "Grupo por ruta · 26 miembros", members: 26, route: "Cusco → Quillabamba", unread: 5, lastAt: at(4) },
    { id: "c_order_rm2600", type: "order", title: "Pedido RM-2600 · Café Valle Sagrado", subtitle: "Transporte · Julio Mamani", members: 3, orderRef: "RM-2600", unread: 0, lastAt: at(35) },
    { id: "c_direct_maria_julio", type: "direct", title: "Julio Mamani", subtitle: "Transportista · Nivel 4", members: 2, unread: 0, lastAt: at(70) },
    { id: "c_sector_turismo", type: "group", title: "Turismo Cusco", subtitle: "Grupo sectorial · 61 miembros", members: 61, sector: "turismo", unread: 1, lastAt: hours(2) },
    { id: "c_sector_textil", type: "group", title: "Textil y artesanía", subtitle: "Grupo sectorial · 33 miembros", members: 33, sector: "textil", unread: 0, lastAt: hours(4) },
    { id: "c_route_urubamba", type: "group", title: "Ruta Cusco → Urubamba", subtitle: "Grupo por ruta · 39 miembros", members: 39, route: "Cusco → Urubamba", unread: 0, lastAt: hours(5) },
    { id: "c_order_rm2601", type: "order", title: "Pedido RM-2601 · Textiles Qosqo", subtitle: "Transporte · Efraín Ccasa", members: 3, orderRef: "RM-2601", unread: 0, lastAt: hours(7) }
  ];

  const messages: Message[] = [
    { id: "msg_1", conversationId: "c_route_quillabamba", author: "Julio Mamani", mine: false, kind: "emergency", text: "Huaico en Chaullay. Eviten la ruta nocturna, la vía está restringida.", at: at(4), status: "entregado" },
    { id: "msg_2", conversationId: "c_route_quillabamba", author: "Rosa Huamán", mine: false, kind: "location", text: "Comparto ubicación del bloqueo.", lat: -13.1297, lng: -72.5942, at: at(11), status: "entregado" },
    { id: "msg_3", conversationId: "c_route_quillabamba", author: "María Quispe", mine: true, kind: "text", text: "Gracias. ¿Hay paso por Santa María?", at: at(15), status: "entregado" },
    { id: "msg_4", conversationId: "c_route_quillabamba", author: "Julio Mamani", mine: false, kind: "text", text: "Sí, pero solo hasta las 5 p.m. Después cierran por seguridad.", at: at(12), status: "entregado" },
    { id: "msg_5", conversationId: "c_route_quillabamba", author: "Efraín Ccasa", mine: false, kind: "image", text: "Foto del tramo afectado, comprimida para ahorrar datos.", at: at(9), status: "entregado" },
    { id: "msg_6", conversationId: "c_order_rm2600", author: "María Quispe", mine: true, kind: "text", text: "Julio, la carga está lista desde las 6 a.m. en Quillabamba.", at: at(60), status: "entregado" },
    { id: "msg_7", conversationId: "c_order_rm2600", author: "Julio Mamani", mine: false, kind: "text", text: "Perfecto. Llego con sogas y cobertores. Precio acordado S/ 850.", at: at(48), status: "entregado" },
    { id: "msg_8", conversationId: "c_order_rm2600", author: "María Quispe", mine: true, kind: "text", text: "Confirmado. Te comparto el punto de recojo.", at: at(35), status: "entregado" },
    { id: "msg_9", conversationId: "c_direct_maria_julio", author: "Julio Mamani", mine: false, kind: "text", text: "Buenos días, ¿necesitas transporte esta semana?", at: hours(3), status: "entregado" },
    { id: "msg_10", conversationId: "c_direct_maria_julio", author: "María Quispe", mine: true, kind: "text", text: "Sí, tengo dos pedidos para Urubamba el viernes.", at: hours(2), status: "entregado" },
    { id: "msg_11", conversationId: "c_sector_agro", author: "Rosa Huamán", mine: false, kind: "text", text: "¿Alguien tiene café pergamino disponible para esta semana?", at: at(40), status: "entregado" },
    { id: "msg_12", conversationId: "c_sector_agro", author: "Celestino Auccapuma", mine: false, kind: "text", text: "Yo tengo 300 kg en Quillabamba. Puedo enviar con Julio.", at: at(30), status: "entregado" },
    { id: "msg_13", conversationId: "c_sector_agro", author: "María Quispe", mine: true, kind: "text", text: "Me interesa. Te escribo por privado.", at: at(12), status: "entregado" },
    { id: "msg_14", conversationId: "c_sector_turismo", author: "Diego Loayza", mine: false, kind: "text", text: "Temporada de lluvias: recomiendo confirmar rutas alternas antes de cada salida.", at: hours(2), status: "entregado" },
    { id: "msg_15", conversationId: "c_sector_textil", author: "Elena Condori", mine: false, kind: "text", text: "Llegó fibra de alpaca nueva a Chinchero. Precio por mayor disponible.", at: hours(4), status: "entregado" },
    { id: "msg_16", conversationId: "c_route_urubamba", author: "Ana Puma", mine: false, kind: "text", text: "Vía habilitada en Calca después de la limpieza. Circulación normal.", at: hours(5), status: "entregado" },
    { id: "msg_17", conversationId: "c_order_rm2601", author: "María Quispe", mine: true, kind: "text", text: "Efraín, confirma la hora de recojo en Chinchero.", at: hours(8), status: "entregado" },
    { id: "msg_18", conversationId: "c_order_rm2601", author: "Efraín Ccasa", mine: false, kind: "text", text: "A las 7 a.m. estaré en el taller.", at: hours(7), status: "entregado" }
  ];

  return { conversations, messages };
}

function buildMarketingRequests(): MarketingRequest[] {
  const rows: Array<[string, string, string, number, MarketingRequest["status"]]> = [
    ["Textiles Qosqo", "m_1", "Campaña de fin de año y catálogo para redes.", 900, "cotizada"],
    ["Hostal Qori Qente", "m_9", "Fotografía de habitaciones y desayuno.", 700, "nueva"],
    ["Café Valle Sagrado", "m_11", "Tienda web con catálogo y pagos.", 1500, "contratada"],
    ["Artesanías Chinchero", "m_6", "Identidad visual para línea de mantas.", 500, "nueva"]
  ];
  return rows.map(([company, specialistId, need, budget, status], index) => ({
    id: `mr_${index + 1}`,
    company,
    specialistId,
    need,
    budget,
    status,
    createdAt: hours(5 + index * 12)
  }));
}

function buildProvidersAll() {
  return buildProviders();
}


function buildCompanyDirectory(): CompanyRecord[] {
  const rows: Array<{
    name: string;
    owner: string;
    sector: SectorId;
    location: string;
    status: CompanyFormality;
    rnpStatus: RnpStatus;
    rnpNumber?: string;
    plan?: PlanId;
    days?: number;
  }> = [
    { name: "Textiles Qosqo", owner: "María Quispe", sector: "textil", location: "Cusco", status: "formal", rnpStatus: "vigente", rnpNumber: "10482917365", plan: "plus", days: 320 },
    { name: "Agro Andino", owner: "Rosa Huamán", sector: "agroindustria", location: "Calca", status: "formal", rnpStatus: "vigente", rnpNumber: "10557382194", plan: "plus", days: 180 },
    { name: "Café Valle Sagrado", owner: "José Ccori", sector: "agroindustria", location: "Urubamba", status: "en_proceso", rnpStatus: "en_tramite", rnpNumber: "10774512103", plan: "premium", days: 210 },
    { name: "Agencia Inka Trails", owner: "Diego Loayza", sector: "turismo", location: "Cusco", status: "formal", rnpStatus: "vigente", rnpNumber: "10339812747", plan: "premium", days: 260 },
    { name: "Tejidos Mama Killa", owner: "Elena Condori", sector: "textil", location: "Chinchero", status: "informal", rnpStatus: "no_inscrito", days: 90 },
    { name: "Miel de los Andes", owner: "Ana Puma", sector: "agroindustria", location: "Calca", status: "informal", rnpStatus: "no_inscrito", days: 75 },
    { name: "Cacao Quillabamba", owner: "Celestino Auccapuma", sector: "agroindustria", location: "Quillabamba", status: "en_proceso", rnpStatus: "observado", rnpNumber: "10802444519", plan: "premium", days: 120 },
    { name: "Hostal Qori Qente", owner: "Lucía Ttito", sector: "turismo", location: "Cusco", status: "formal", rnpStatus: "vencido", rnpNumber: "10112349876", plan: "premium", days: 400 },
    { name: "Artesanías Chinchero", owner: "Elena Condori", sector: "textil", location: "Chinchero", status: "informal", rnpStatus: "no_inscrito", days: 65 },
    { name: "Frutas de La Convención", owner: "Rosa Huamán", sector: "agroindustria", location: "Quillabamba", status: "informal", rnpStatus: "no_inscrito", days: 55 },
    { name: "Textil Ñusta", owner: "Elena Condori", sector: "textil", location: "Paucartambo", status: "formal", rnpStatus: "vigente", rnpNumber: "10661209873", plan: "premium", days: 150 },
    { name: "Café Altura", owner: "Celestino Auccapuma", sector: "agroindustria", location: "Santa Teresa", status: "formal", rnpStatus: "vigente", rnpNumber: "10992301654", plan: "premium", days: 130 },
    { name: "Aventura Vilcanota", owner: "José Ccori", sector: "turismo", location: "Ollantaytambo", status: "en_proceso", rnpStatus: "en_tramite", plan: "normal", days: 45 },
    { name: "Quesos Cusco", owner: "Ana Puma", sector: "agroindustria", location: "Acomayo", status: "informal", rnpStatus: "no_inscrito", days: 35 }
  ];
  return rows.map((row, index) => ({
    id: `co_${index + 1}`,
    name: row.name,
    owner: row.owner,
    sector: row.sector,
    location: row.location,
    status: row.status,
    rnpNumber: row.rnpNumber,
    rnpStatus: row.rnpStatus,
    rnpValidUntil: row.rnpStatus === "vigente" ? hours(-24 * 300) : undefined,
    plan: row.plan ?? "normal",
    formalizedAt: row.status === "formal" ? hours(24 * (30 + index * 7)) : undefined,
    createdAt: hours(24 * (row.days ?? 40))
  }));
}

function buildTenders(): Tender[] {
  const rows: Array<{
    entity: string;
    title: string;
    description: string;
    sector: SectorId;
    budget: number;
    days: number;
    status: TenderStatus;
    location: string;
    requirements: string[];
    rnp?: boolean;
  }> = [
    {
      entity: "Municipalidad Provincial del Cusco",
      title: "Adquisición de mantas de alpaca para temporada de frío",
      description: "Compra de 1,200 mantas de alpaca para el programa de apoyo social en comunidades altoandinas.",
      sector: "textil",
      budget: 185000,
      days: 11,
      status: "publicada",
      location: "Cusco",
      requirements: ["RNP vigente", "Experiencia mínima de 2 años", "Muestra física aprobada", "Facturación electrónica"],
      rnp: true
    },
    {
      entity: "Gobierno Regional del Cusco",
      title: "Suministro de café molido para programa social",
      description: "Entrega mensual de 1,500 kg de café molido de productores locales certificados.",
      sector: "agroindustria",
      budget: 96000,
      days: 6,
      status: "en_evaluacion",
      location: "Cusco",
      requirements: ["RNP vigente", "Certificado sanitario", "Registro de productor local"],
      rnp: true
    },
    {
      entity: "Municipalidad de Urubamba",
      title: "Servicio de alimentación para evento turístico",
      description: "Servicio de catering para 300 personas durante el festival de fin de año.",
      sector: "turismo",
      budget: 64000,
      days: 9,
      status: "publicada",
      location: "Urubamba",
      requirements: ["RNP vigente", "Licencia de funcionamiento", "Carne de sanidad"],
      rnp: true
    },
    {
      entity: "SERNANP",
      title: "Confección de uniformes para guardaparques",
      description: "Producción de 240 uniformes técnicos con material impermeable y bordado institucional.",
      sector: "textil",
      budget: 128000,
      days: -8,
      status: "adjudicada",
      location: "Cusco",
      requirements: ["RNP vigente", "Ficha técnica textil", "Muestra aprobada"],
      rnp: true
    },
    {
      entity: "Municipalidad de La Convención",
      title: "Adquisición de frutas para desayunos escolares",
      description: "Provisión semanal de fruta fresca para 45 instituciones educativas.",
      sector: "agroindustria",
      budget: 75000,
      days: 14,
      status: "publicada",
      location: "Quillabamba",
      requirements: ["RNP vigente", "Registro sanitario", "Capacidad logística"],
      rnp: true
    },
    {
      entity: "Dircetur Cusco",
      title: "Producción audiovisual de promoción turística",
      description: "Producción de seis piezas audiovisuales para promoción regional.",
      sector: "turismo",
      budget: 45000,
      days: -15,
      status: "cerrada",
      location: "Cusco",
      requirements: ["Portafolio audiovisual", "Equipo profesional", "Derechos de imagen"],
      rnp: false
    },
    {
      entity: "Municipalidad de Calca",
      title: "Compra de abono orgánico para agricultores",
      description: "Adquisición de 20 toneladas de abono orgánico certificado.",
      sector: "agroindustria",
      budget: 32000,
      days: -4,
      status: "desierta",
      location: "Calca",
      requirements: ["RNP vigente", "Certificación orgánica"],
      rnp: true
    },
    {
      entity: "Dirección Desconcentrada de Cultura",
      title: "Restauración de textiles históricos",
      description: "Servicio especializado de conservación de piezas textiles del periodo colonial.",
      sector: "textil",
      budget: 90000,
      days: 21,
      status: "borrador",
      location: "Cusco",
      requirements: ["Experiencia comprobada", "Equipo de conservación", "RNP vigente"],
      rnp: true
    }
  ];

  return rows.map((row, index) => ({
    id: `lic_${index + 1}`,
    code: `LIC-2026-${String(index + 1).padStart(3, "0")}`,
    entity: row.entity,
    title: row.title,
    description: row.description,
    sector: row.sector,
    budget: row.budget,
    deadline: hours(-24 * row.days),
    publishedAt: hours(24 * (12 - index) + 8),
    status: row.status,
    requirements: row.requirements,
    rnpRequired: row.rnp ?? true,
    planRequired: "plus",
    location: row.location,
    createdAt: hours(24 * (15 - index) + 12)
  }));
}

function buildBids(tenders: Tender[], companies: CompanyRecord[]): TenderBid[] {
  const rows: Array<[number, number, number, TenderBid["status"], string]> = [
    [0, 0, 178500, "recibida", "Propuesta con muestras de alpaca y plan de entrega en 30 días."],
    [1, 2, 92100, "en_evaluacion", "Café de la cuenca de Urubamba con certificación orgánica."],
    [4, 1, 71800, "recibida", "Entrega semanal con cadena de frío y trazabilidad."],
    [0, 10, 181500, "observada", "Se solicita subsanar carta de compromiso de producción."],
    [3, 0, 124000, "adjudicada", "Contrato adjudicado. Buena pro publicada."],
    [2, 7, 61000, "no_adjudicada", "Propuesta fuera del rango presupuestal."],
    [5, 3, 43800, "adjudicada", "Servicio audiovisual con seis piezas entregadas."],
    [1, 11, 94500, "recibida", "Lote de café tostado con entrega escalonada."]
  ];
  return rows.map(([tenderIndex, companyIndex, amount, status, note], index) => {
    const tender = tenders[tenderIndex];
    const company = companies[companyIndex];
    return {
      id: `bid_${index + 1}`,
      tenderId: tender.id,
      companyId: company.id,
      companyName: company.name,
      amount,
      technicalScore: status === "adjudicada" ? 92 : status === "en_evaluacion" ? 84 : undefined,
      status,
      note,
      submittedAt: hours(24 * (index + 2) + 6)
    };
  });
}

function buildCompanyHistory(companies: CompanyRecord[], bids: TenderBid[], tenders: Tender[]): CompanyHistoryEvent[] {
  const events: CompanyHistoryEvent[] = [];
  companies.forEach((company, index) => {
    events.push({
      id: `hist_${company.id}_registro`,
      companyId: company.id,
      kind: "registro",
      title: "Marca registrada en Ainyred",
      detail: "Perfil comercial creado para participación en el mercado y licitaciones.",
      at: company.createdAt
    });
    if (company.status === "informal") {
      events.push({
        id: `hist_${company.id}_informal`,
        companyId: company.id,
        kind: "formalizacion",
        title: "Marca identificada para formalización",
        detail: "Pendiente de RUC, RNP y documentación comercial para postular a licitaciones.",
        at: hours(24 * (index + 1))
      });
    }
    if (company.status === "en_proceso") {
      events.push({
        id: `hist_${company.id}_proceso`,
        companyId: company.id,
        kind: "formalizacion",
        title: "Expediente de formalización en proceso",
        detail: `RNP ${company.rnpNumber ?? "sin número"} en revisión documental.`,
        at: hours(24 * (index + 2))
      });
    }
    if (company.status === "formal") {
      events.push({
        id: `hist_${company.id}_formal`,
        companyId: company.id,
        kind: "formalizacion",
        title: "Empresa formalizada",
        detail: "RUC activo y documentación comercial aprobada por administración.",
        at: company.formalizedAt ?? hours(24 * 60)
      });
      if (company.rnpNumber) {
        events.push({
          id: `hist_${company.id}_rnp`,
          companyId: company.id,
          kind: "rnp",
          title: "RNP registrado",
          detail: `Inscripción ${company.rnpNumber} · estado ${company.rnpStatus}.`,
          at: hours(24 * (index + 4))
        });
      }
    }
  });
  bids.forEach((bid) => {
    const tender = tenders.find((item) => item.id === bid.tenderId);
    events.push({
      id: `hist_${bid.id}_licitacion`,
      companyId: bid.companyId,
      kind: "licitacion",
      title: `Postulación a ${tender?.code ?? "licitación"}`,
      detail: `Monto ofertado S/ ${bid.amount.toLocaleString("es-PE")} · estado ${bid.status}.`,
      at: bid.submittedAt
    });
    if (bid.status === "adjudicada") {
      events.push({
        id: `hist_${bid.id}_adjudicacion`,
        companyId: bid.companyId,
        kind: "adjudicacion",
        title: `Buena pro adjudicada · ${tender?.code ?? ""}`,
        detail: "Contrato registrado y notificado al área usuaria.",
        at: hours(24 * 2)
      });
    }
  });
  return events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

function buildPayments(users: User[]): Payment[] {
  const admin = users.find((user) => user.id === "u_valeria");
  const maria = users.find((user) => user.id === "u_maria");
  if (!admin || !maria) return [];
  return [
    {
      id: "pay_demo_1",
      userId: maria.id,
      company: maria.company,
      plan: "plus",
      method: "yape",
      amount: 59.9,
      status: "pagado",
      reference: "YAPE-DEMO-1042",
      demo: true,
      createdAt: hours(24 * 5)
    },
    {
      id: "pay_demo_2",
      userId: admin.id,
      company: admin.company,
      plan: "plus",
      method: "interbank",
      amount: 59.9,
      status: "pagado",
      reference: "IBK-DEMO-8821",
      demo: true,
      createdAt: hours(24 * 12)
    }
  ];
}

export function createDemoState(): AppState {
  const users = buildUsers();
  const drivers = buildDrivers();
  const providers = buildProviders();
  const specialists = buildSpecialists();
  const transportRequests = buildTransportRequests(drivers);
  const companyDirectory = buildCompanyDirectory();
  const tenders = buildTenders();
  const bids = buildBids(tenders, companyDirectory);
  const companyHistory = buildCompanyHistory(companyDirectory, bids, tenders);
  const payments = buildPayments(users);
  const incidents = buildIncidents();
  const weather = buildWeather();
  const products = buildProducts();
  const commercialRequests = buildCommercialRequests();
  const { conversations, messages } = buildConversations();

  const plans: PricingPlan[] = [
    {
      id: "normal",
      name: "Normal",
      price: 0,
      features: [
        "subs.freeFeature1", "subs.freeFeature2", "subs.freeFeature3", "subs.freeFeature4", "subs.freeFeature5"
      ]
    },
    {
      id: "premium",
      name: "Premium Empresarial",
      price: 29.9,
      features: [
        "subs.premiumFeature1", "subs.premiumFeature2", "subs.premiumFeature3", "subs.premiumFeature4", "subs.premiumFeature5"
      ]
    },
    {
      id: "plus",
      name: "Plus Licitaciones",
      price: 59.9,
      features: [
        "subs.plusFeature1", "subs.plusFeature2", "subs.plusFeature3", "subs.plusFeature4", "subs.plusFeature5", "subs.plusFeature6"
      ]
    }
  ];

  const settings: AppSettings = {
    plans,
    commissionMarketing: 8,
    commissionLogistics: 5,
    reputation: [
      { level: 0, name: "Registrado", km: 0, trips: 0, minRating: 0 },
      { level: 1, name: "Verificado", km: 50, trips: 0, minRating: 0 },
      { level: 2, name: "Bronce", km: 50, trips: 1, minRating: 3.5 },
      { level: 3, name: "Plata", km: 500, trips: 10, minRating: 4 },
      { level: 4, name: "Oro", km: 2000, trips: 40, minRating: 4.3 },
      { level: 5, name: "Élite", km: 5000, trips: 100, minRating: 4.6 }
    ],
    quechuaReviewStatus: "borrador",
    whatsappConnected: false,
    satelliteTestMode: "no_iniciado",
    soundAlerts: true,
    alertWhatsapp: ""
  };

  const notifications: AppNotification[] = [
    { id: "n_1", title: "Huaico en Chaullay", body: "La ruta a Santa Teresa está restringida. Evita viajar de noche.", kind: "clima", at: at(12), read: false, href: "/mapa" },
    { id: "n_2", title: "Nueva oferta de transporte", body: "Julio Mamani ofreció S/ 820 para el pedido RM-2600.", kind: "transporte", at: at(35), read: false, href: "/transporte" },
    { id: "n_3", title: "Solicitud de cotización", body: "Textiles Qosqo solicitó una campaña de fin de año.", kind: "comercial", at: hours(2), read: false, href: "/marketing" },
    { id: "n_4", title: "Incidencia validada", body: "La entidad colaboradora validó la vía habilitada en Calca.", kind: "incidencia", at: hours(3), read: true, href: "/incidencias" },
    { id: "n_5", title: "Documentación aprobada", body: "Tu SOAT fue verificado correctamente.", kind: "sistema", at: hours(6), read: true, href: "/proveedores" },
    { id: "n_6", title: "Nueva necesidad comercial", body: "Hotel Sol de Oro busca 60 mantas de alpaca.", kind: "comercial", at: hours(8), read: true, href: "/mercado" },
    { id: "n_7", title: "Reporte pendiente de sincronización", body: "1 incidencia se enviará al recuperar conexión.", kind: "sistema", at: hours(9), read: true, href: "/incidencias" },
    { id: "n_8", title: "Plan Premium activo", body: "Tus reportes PDF y CSV están disponibles.", kind: "sistema", at: hours(20), read: true, href: "/suscripciones" }
  ];

  const disputes: Dispute[] = [
    { id: "dp_1", kind: "informacion_falsa", reporter: "María Quispe", target: "Reporte: bloqueo intermitente en Urcos", reason: "El reporte no se actualiza hace más de 20 horas.", status: "abierta", createdAt: hours(10) },
    { id: "dp_2", kind: "reclamo_servicio", reporter: "Rosa Huamán", target: "Pedido RM-2603", reason: "El transportista no llegó a la hora acordada.", status: "en_revision", createdAt: hours(30) },
    { id: "dp_3", kind: "denuncia_usuario", reporter: "Carlos Núñez", target: "Usuario demo", reason: "Mensajes reiterativos no solicitados.", status: "resuelta", createdAt: hours(70) },
    { id: "dp_4", kind: "informacion_falsa", reporter: "Entidad colaboradora", target: "Reporte: vía libre en Chaullay", reason: "La ruta continúa restringida por seguridad.", status: "abierta", createdAt: hours(5) }
  ];

  const auditLogs: AuditLog[] = [
    { id: "a_1", actor: "Valeria Huamán", action: "Documentación aprobada", target: "Julio Mamani · SOAT", at: hours(2) },
    { id: "a_2", actor: "Lucía Ttito", action: "Incidencia validada", target: "Vía habilitada en Calca", at: hours(3) },
    { id: "a_3", actor: "Valeria Huamán", action: "Umbral de nivel actualizado", target: "Nivel Oro · 2,000 km", at: hours(12) },
    { id: "a_4", actor: "Valeria Huamán", action: "Reporte marcado desactualizado", target: "Bloqueo en Urcos", at: hours(18) },
    { id: "a_5", actor: "Valeria Huamán", action: "Plan Premium actualizado", target: "S/ 29.90 mensual", at: hours(26) },
    { id: "a_6", actor: "Lucía Ttito", action: "Alerta oficial publicada", target: "Restricción nocturna Paucartambo", at: hours(40) },
    { id: "a_7", actor: "Valeria Huamán", action: "Denuncia resuelta", target: "Usuario demo", at: hours(55) },
    { id: "a_8", actor: "Sistema", action: "Copia de seguridad simulada", target: "Base de datos demo", at: hours(72) }
  ];

  const session = null;

  return {
    users,
    session,
    incidents,
    weather,
    drivers,
    transportRequests,
    providers,
    products,
    commercialRequests,
    specialists,
    marketingRequests: buildMarketingRequests(),
    conversations,
    messages,
    notifications,
    disputes,
    auditLogs,
    tenders,
    bids,
    companyDirectory,
    companyHistory,
    payments,
    settings,
    locale: "es",
    theme: "light",
    connectivity: "online",
    demo: true
  };
}

export const DEMO_SESSION_BY_ROLE = {
  empresario: "u_maria",
  transportista: "u_julio",
  productor: "u_celestino",
  proveedor: "u_rosa",
  marketing: "u_diego",
  entidad: "u_lucia",
  admin: "u_valeria"
} as const;

export const DEMO_REFERENCE_DATE = REF;

export function findUserForLogin(email: string): User | undefined {
  const state = createDemoState();
  return state.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
}

export function createGuestUser(name: string, email: string, company: string): User {
  return {
    id: uid("u"),
    name: name || "Usuario Ainyred",
    email,
    phone: "",
    company: company || "Mi MYPE",
    sector: "turismo",
    roles: ["empresario"],
    locale: "es",
    plan: "normal",
    subscription: "prueba",
    avatarTone: 1,
    createdAt: new Date().toISOString(),
    gpsConsent: false,
    emergencyNotifications: true
  };
}

export { buildProvidersAll };

