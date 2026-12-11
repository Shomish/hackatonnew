import {
  BarChart3,
  CreditCard,
  FileSignature,
  HelpCircle,
  Network,
  LayoutDashboard,
  Map,
  Megaphone,
  MessageSquare,
  Settings,
  ShieldCheck,
  Store,
  TriangleAlert,
  Truck,
  Users,
  type LucideIcon
} from "lucide-react";

export interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  exact?: boolean;
}

export interface NavGroup {
  key: string;
  labelKey: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: "operations",
    labelKey: "nav.sectionOperations",
    items: [
      { href: "/app", labelKey: "nav.dashboard", icon: LayoutDashboard, exact: true },
      { href: "/app/mapa", labelKey: "nav.map", icon: Map },
      { href: "/app/comunicacion", labelKey: "nav.comms", icon: MessageSquare },
      { href: "/app/transporte", labelKey: "nav.transport", icon: Truck },
      { href: "/app/incidencias", labelKey: "nav.incidents", icon: TriangleAlert }
    ]
  },
  {
    key: "business",
    labelKey: "nav.sectionBusiness",
    items: [
      { href: "/app/proveedores", labelKey: "nav.providers", icon: Users },
      { href: "/app/mercado", labelKey: "nav.market", icon: Store },
      { href: "/app/nodos", labelKey: "nav.network", icon: Network },
      { href: "/app/marketing", labelKey: "nav.marketing", icon: Megaphone },
      { href: "/app/licitaciones", labelKey: "nav.licitaciones", icon: FileSignature },
      { href: "/app/estadisticas", labelKey: "nav.stats", icon: BarChart3 }
    ]
  },
  {
    key: "account",
    labelKey: "nav.sectionAccount",
    items: [
      { href: "/app/suscripciones", labelKey: "nav.subscriptions", icon: CreditCard },
      { href: "/app/configuracion", labelKey: "nav.settings", icon: Settings },
      { href: "/app/ayuda", labelKey: "nav.help", icon: HelpCircle },
      { href: "/app/admin", labelKey: "nav.admin", icon: ShieldCheck, adminOnly: true }
    ]
  }
];
