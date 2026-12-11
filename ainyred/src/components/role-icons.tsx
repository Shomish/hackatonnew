import {
  Building2,
  Landmark,
  Megaphone,
  Package,
  ShieldCheck,
  Sprout,
  Truck,
  type LucideIcon
} from "lucide-react";
import type { Role } from "@/lib/types";

export const ROLE_ICONS: Record<Role, LucideIcon> = {
  empresario: Building2,
  transportista: Truck,
  productor: Sprout,
  proveedor: Package,
  marketing: Megaphone,
  entidad: Landmark,
  admin: ShieldCheck
};

export const ROLE_ORDER: Role[] = [
  "empresario",
  "transportista",
  "productor",
  "proveedor",
  "marketing",
  "entidad",
  "admin"
];

export const DEMO_ROLE_META: {
  role: Role;
  name: string;
  company: string;
  email: string;
}[] = [
  { role: "empresario", name: "María Quispe", company: "Textiles Qosqo", email: "maria@textilesqosqo.pe" },
  { role: "transportista", name: "Julio Mamani", company: "Transportes Mamani", email: "julio@transportesmamani.pe" },
  { role: "proveedor", name: "Rosa Huamán", company: "Agro Andino", email: "rosa@agroandino.pe" },
  { role: "productor", name: "Celestino Auccapuma", company: "Café Quillabamba", email: "celestino@cafequillabamba.pe" },
  { role: "marketing", name: "Diego Loayza", company: "Estudio Wari", email: "diego@estudiowari.pe" },
  { role: "entidad", name: "Lucía Ttito", company: "Muni. Urubamba", email: "lucia@muniurubamba.gob.pe" },
  { role: "admin", name: "Valeria Huamán", company: "Ainyred", email: "admin@ainyred.pe" }
];
