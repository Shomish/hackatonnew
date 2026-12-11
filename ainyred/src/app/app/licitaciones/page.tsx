"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Crown,
  FileSignature,
  Filter,
  History,
  Lock,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Wallet
} from "lucide-react";
import {
  Badge,
  Button,
  ButtonLink,
  buttonClass,
  Card,
  CardHeader,
  EmptyState,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Select,
  Switch,
  Tabs,
  Textarea
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { formatDate, formatPEN, planNameKey, relativeTime } from "@/lib/utils";
import type {
  BidStatus,
  CompanyFormality,
  CompanyRecord,
  PlanId,
  RnpStatus,
  SectorId,
  Tender,
  TenderStatus
} from "@/lib/types";

const TENDER_STATUSES: TenderStatus[] = [
  "borrador",
  "publicada",
  "en_evaluacion",
  "adjudicada",
  "cerrada",
  "desierta"
];
const BID_STATUSES: BidStatus[] = [
  "recibida",
  "en_evaluacion",
  "observada",
  "adjudicada",
  "no_adjudicada",
  "retirada"
];
const RNP_STATUSES: RnpStatus[] = [
  "no_inscrito",
  "en_tramite",
  "vigente",
  "observado",
  "vencido"
];
const COMPANY_STATUSES: CompanyFormality[] = ["informal", "en_proceso", "formal"];
const SECTORS: SectorId[] = ["turismo", "agroindustria", "textil"];

function tenderTone(status: TenderStatus) {
  if (status === "publicada") return "brand" as const;
  if (status === "en_evaluacion") return "warning" as const;
  if (status === "adjudicada") return "success" as const;
  if (status === "desierta") return "danger" as const;
  if (status === "borrador") return "unverified" as const;
  return "neutral" as const;
}

function companyTone(status: CompanyFormality) {
  return status === "formal" ? ("success" as const) : status === "en_proceso" ? ("warning" as const) : ("unverified" as const);
}

function bidTone(status: BidStatus) {
  if (status === "adjudicada") return "success" as const;
  if (status === "en_evaluacion") return "warning" as const;
  if (status === "observada") return "danger" as const;
  if (status === "no_adjudicada" || status === "retirada") return "unverified" as const;
  return "brand" as const;
}

const emptyTenderForm = {
  title: "",
  entity: "",
  description: "",
  sector: "textil" as SectorId,
  budget: 50000,
  deadline: "",
  location: "Cusco",
  requirements: "",
  rnpRequired: true,
  status: "publicada" as TenderStatus
};

const emptyCompanyForm = {
  name: "",
  owner: "",
  sector: "textil" as SectorId,
  location: "Cusco",
  status: "informal" as CompanyFormality,
  rnpNumber: "",
  rnpStatus: "no_inscrito" as RnpStatus,
  plan: "normal" as PlanId
};

export default function LicitacionesPage() {
  const { t, locale } = useI18n();
  const { state, actions, isPlus } = useStore();
  const { toast } = useToast();
  const session = state.session;

  const [tab, setTab] = useState<"tenders" | "bids" | "companies" | "rnp" | "history">("tenders");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TenderStatus>("all");
  const [sectorFilter, setSectorFilter] = useState<"all" | SectorId>("all");
  const [companyQuery, setCompanyQuery] = useState("");
  const [companyStatusFilter, setCompanyStatusFilter] = useState<"all" | CompanyFormality>("all");

  const [bidTender, setBidTender] = useState<Tender | null>(null);
  const [bidAmount, setBidAmount] = useState(0);
  const [bidNote, setBidNote] = useState("");
  const [bidError, setBidError] = useState("");

  const [tenderOpen, setTenderOpen] = useState(false);
  const [editingTenderId, setEditingTenderId] = useState<string | null>(null);
  const [tenderForm, setTenderForm] = useState(emptyTenderForm);
  const [deleteTenderId, setDeleteTenderId] = useState<string | null>(null);

  const [companyOpen, setCompanyOpen] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [companyForm, setCompanyForm] = useState(emptyCompanyForm);
  const [deleteCompanyId, setDeleteCompanyId] = useState<string | null>(null);

  const [rnpCompanyId, setRnpCompanyId] = useState<string | null>(null);
  const [rnpForm, setRnpForm] = useState({
    rnpNumber: "",
    rnpStatus: "no_inscrito" as RnpStatus,
    validUntil: "",
    requestFormalization: false
  });
  const [rnpError, setRnpError] = useState("");

  const [historyCompanyId, setHistoryCompanyId] = useState<string | null>(null);

  const isAdmin = Boolean(session?.roles.includes("admin"));
  const fullAccess = isPlus || isAdmin;

  const myCompany =
    state.companyDirectory.find((company) => company.name === session?.company) ??
    state.companyDirectory.find((company) => company.owner === session?.name) ??
    null;

  const myBids = useMemo(() => {
    if (isAdmin) return state.bids;
    if (!myCompany) return [];
    return state.bids.filter((bid) => bid.companyId === myCompany.id);
  }, [state.bids, myCompany, isAdmin]);

  const tenders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tenders
      .filter((tender) => (statusFilter === "all" ? true : tender.status === statusFilter))
      .filter((tender) => (sectorFilter === "all" ? true : tender.sector === sectorFilter))
      .filter(
        (tender) =>
          !q ||
          tender.title.toLowerCase().includes(q) ||
          tender.code.toLowerCase().includes(q) ||
          tender.entity.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const priority: Record<TenderStatus, number> = {
          publicada: 0,
          en_evaluacion: 1,
          adjudicada: 2,
          borrador: 3,
          cerrada: 4,
          desierta: 5
        };
        return priority[a.status] - priority[b.status] || new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
  }, [state.tenders, search, statusFilter, sectorFilter]);

  const companies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    return state.companyDirectory
      .filter((company) => (companyStatusFilter === "all" ? true : company.status === companyStatusFilter))
      .filter(
        (company) =>
          !q ||
          company.name.toLowerCase().includes(q) ||
          company.owner.toLowerCase().includes(q) ||
          company.location.toLowerCase().includes(q)
      );
  }, [state.companyDirectory, companyQuery, companyStatusFilter]);

  const myApplications = isAdmin
    ? state.bids.length
    : state.bids.filter((bid) => bid.companyId === myCompany?.id).length;
  const openTenders = state.tenders.filter((tender) => tender.status === "publicada").length;
  const formalCompanies = state.companyDirectory.filter((company) => company.status === "formal").length;
  const validRnp = state.companyDirectory.filter((company) => company.rnpStatus === "vigente").length;

  const rnpCompany =
    state.companyDirectory.find((company) => company.id === rnpCompanyId) ??
    myCompany ??
    state.companyDirectory[0] ??
    null;

  const historyCompany =
    state.companyDirectory.find((company) => company.id === historyCompanyId) ??
    myCompany ??
    state.companyDirectory[0] ??
    null;

  const history = historyCompany
    ? state.companyHistory
        .filter((event) => event.companyId === historyCompany.id)
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    : [];

  useEffect(() => {
    if (tab !== "rnp" || !rnpCompany) return;
    setRnpForm({
      rnpNumber: rnpCompany.rnpNumber ?? "",
      rnpStatus: rnpCompany.rnpStatus,
      validUntil: rnpCompany.rnpValidUntil ? rnpCompany.rnpValidUntil.slice(0, 10) : "",
      requestFormalization: rnpCompany.status !== "formal"
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, rnpCompany?.id]);

  function openBid(tender: Tender) {
    if (!fullAccess) {
      toast({ title: t("lic.plusRequired"), description: t("lic.plusHint"), tone: "warning" });
      return;
    }
    setBidTender(tender);
    setBidAmount(Math.round(tender.budget * 0.92));
    setBidNote("");
    setBidError("");
  }

  function submitBid() {
    if (!bidTender) return;
    const result = actions.submitBid({
      tenderId: bidTender.id,
      amount: bidAmount,
      note: bidNote
    });
    if (!result.ok) {
      const map: Record<string, string> = {
        plan: t("lic.errors.plan"),
        company: t("lic.errors.company"),
        formal: t("lic.errors.formal"),
        rnp: t("lic.errors.rnp"),
        duplicate: t("lic.errors.duplicate"),
        closed: t("lic.errors.closed"),
        amount: t("lic.errors.amount")
      };
      setBidError(map[result.error ?? ""] ?? t("state.error"));
      return;
    }
    setBidTender(null);
    setTab("bids");
    toast({ title: t("lic.applySuccess") });
  }

  function openTender(tender?: Tender) {
    setEditingTenderId(tender?.id ?? null);
    setTenderForm(
      tender
        ? {
            title: tender.title,
            entity: tender.entity,
            description: tender.description,
            sector: tender.sector,
            budget: tender.budget,
            deadline: new Date(tender.deadline).toISOString().slice(0, 10),
            location: tender.location,
            requirements: tender.requirements.join(", "),
            rnpRequired: tender.rnpRequired,
            status: tender.status
          }
        : {
            ...emptyTenderForm,
            deadline: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
          }
    );
    setTenderOpen(true);
  }

  function saveTender() {
    if (tenderForm.title.trim().length < 5 || tenderForm.entity.trim().length < 3 || !tenderForm.deadline) {
      toast({ title: t("state.invalid"), tone: "warning" });
      return;
    }
    if (editingTenderId) {
      actions.updateTender(editingTenderId, {
        title: tenderForm.title,
        entity: tenderForm.entity,
        description: tenderForm.description,
        sector: tenderForm.sector,
        budget: tenderForm.budget,
        deadline: new Date(tenderForm.deadline).toISOString(),
        location: tenderForm.location,
        requirements: tenderForm.requirements.split(",").map((item) => item.trim()).filter(Boolean),
        rnpRequired: tenderForm.rnpRequired,
        status: tenderForm.status
      });
      toast({ title: t("lic.tenderUpdated") });
    } else {
      actions.createTender(tenderForm);
      toast({ title: t("lic.tenderCreated") });
    }
    setTenderOpen(false);
  }

  function openCompany(company?: CompanyRecord) {
    setEditingCompanyId(company?.id ?? null);
    setCompanyForm(
      company
        ? {
            name: company.name,
            owner: company.owner,
            sector: company.sector,
            location: company.location,
            status: company.status,
            rnpNumber: company.rnpNumber ?? "",
            rnpStatus: company.rnpStatus,
            plan: company.plan
          }
        : emptyCompanyForm
    );
    setCompanyOpen(true);
  }

  function saveCompany() {
    if (!companyForm.name.trim() || !companyForm.owner.trim()) {
      toast({ title: t("state.invalid"), tone: "warning" });
      return;
    }
    if (editingCompanyId) {
      actions.updateCompanyRecord(editingCompanyId, {
        ...companyForm,
        rnpNumber: companyForm.rnpNumber || undefined
      });
      toast({ title: t("lic.companyUpdated") });
    } else {
      actions.createCompanyRecord({
        ...companyForm,
        rnpNumber: companyForm.rnpNumber || undefined
      });
      toast({ title: t("lic.companyCreated") });
    }
    setCompanyOpen(false);
  }

  function openRnp(company: CompanyRecord) {
    if (!fullAccess) {
      toast({ title: t("lic.plusRequired"), description: t("lic.plusHint"), tone: "warning" });
      return;
    }
    if (!isAdmin && company.owner !== session?.name) {
      toast({ title: t("admin.accessDeniedHint"), tone: "warning" });
      return;
    }
    setRnpCompanyId(company.id);
    setRnpForm({
      rnpNumber: company.rnpNumber ?? "",
      rnpStatus: company.rnpStatus,
      validUntil: company.rnpValidUntil ? company.rnpValidUntil.slice(0, 10) : "",
      requestFormalization: company.status !== "formal"
    });
    setRnpError("");
  }

  function saveRnp() {
    if (!rnpCompany) return;
    if (rnpForm.rnpStatus !== "no_inscrito" && rnpForm.rnpNumber.replace(/\D/g, "").length < 8) {
      setRnpError(t("state.invalid"));
      return;
    }
    actions.registerRnp({
      companyId: rnpCompany.id,
      rnpNumber: rnpForm.rnpNumber,
      rnpStatus: rnpForm.rnpStatus,
      validUntil: rnpForm.validUntil || undefined,
      requestFormalization: rnpForm.requestFormalization
    });
    toast({ title: t("lic.rnpSaved") });
    setRnpCompanyId(null);
    setRnpForm({ rnpNumber: "", rnpStatus: "no_inscrito", validUntil: "", requestFormalization: false });
  }

  function formalize(company: CompanyRecord, status: CompanyFormality) {
    actions.formalizeCompany(company.id, status);
    toast({ title: t("lic.formalizationUpdated"), description: company.name });
  }

  if (!session) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("lic.title")}
        subtitle={t("lic.subtitle")}
        eyebrow={
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">{t("nav.licitaciones")}</Badge>
            <Badge tone="premium">{t("lic.planBadge")}</Badge>
            <span className="text-[0.65rem] text-muted dark:text-slate-400">
              {t(planNameKey(session.plan))} · {t("state.demoData")}
            </span>
          </div>
        }
        actions={
          <>
            {isAdmin ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => openCompany()}>
                  <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("lic.newCompany")}
                </Button>
                <Button size="sm" onClick={() => openTender()}>
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("lic.newTender")}
                </Button>
              </>
            ) : fullAccess ? (
              <Badge tone="success" dot>
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                {fullAccess ? t("lic.planBadge") : t("lic.viewOnly")}
              </Badge>
            ) : (
              <ButtonLink href="/app/suscripciones" size="sm">
                <Crown aria-hidden="true" className="h-3.5 w-3.5" />
                {t("lic.upgrade")}
              </ButtonLink>
            )}
          </>
        }
      />

      {!fullAccess ? (
        <Card className="flex flex-col items-start justify-between gap-3 border-cyan-200 bg-cyan-50/60 p-4 dark:border-cyan-400/20 dark:bg-cyan-400/10 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink dark:text-white">{t("lic.lockedTitle")}</p>
              <p className="mt-0.5 max-w-xl text-xs text-muted dark:text-slate-300">{t("lic.lockedHint")}</p>
            </div>
          </div>
          <ButtonLink href="/app/suscripciones" size="sm">
            {t("lic.upgrade")}
          </ButtonLink>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t("lic.kpis.open"), value: openTenders, tone: "brand" as const, icon: FileSignature },
          { label: t("lic.kpis.bids"), value: myApplications, tone: "warning" as const, icon: Send },
          { label: t("lic.kpis.formal"), value: formalCompanies, tone: "success" as const, icon: Building2 },
          { label: t("lic.kpis.rnp"), value: validRnp, tone: "info" as const, icon: ShieldCheck }
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[0.65rem] font-medium uppercase tracking-wide text-muted dark:text-slate-400">
                {item.label}
              </p>
              <item.icon aria-hidden="true" className="h-4 w-4 text-muted" />
            </div>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink dark:text-white">{item.value}</p>
            <Badge tone={item.tone} className="mt-1.5">{t("state.demoData")}</Badge>
          </Card>
        ))}
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "tenders", label: t("lic.tabs.tenders"), count: state.tenders.length },
          { value: "bids", label: t("lic.tabs.bids"), count: myBids.length },
          { value: "companies", label: t("lic.tabs.companies"), count: state.companyDirectory.length },
          { value: "rnp", label: t("lic.tabs.rnp") },
          { value: "history", label: t("lic.tabs.history") }
        ]}
      />

      {tab === "tenders" ? (
        <>
          <Card className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("lic.search")}
                aria-label={t("lic.search")}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Filter aria-hidden="true" className="hidden h-4 w-4 text-muted sm:block" />
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as "all" | TenderStatus)}
                aria-label={t("lic.status")}
                className="w-auto min-w-40"
              >
                <option value="all">{t("lic.allStatuses")}</option>
                {TENDER_STATUSES.map((status) => (
                  <option key={status} value={status}>{t("lic.status." + status)}</option>
                ))}
              </Select>
              <Select
                value={sectorFilter}
                onChange={(event) => setSectorFilter(event.target.value as "all" | SectorId)}
                aria-label={t("lic.sector")}
                className="w-auto min-w-40"
              >
                <option value="all">{t("lic.allSectors")}</option>
                {SECTORS.map((sectorItem) => (
                  <option key={sectorItem} value={sectorItem}>{t("sector." + sectorItem)}</option>
                ))}
              </Select>
            </div>
          </Card>

          {tenders.length === 0 ? (
            <EmptyState
              icon={<FileSignature aria-hidden="true" className="h-5 w-5" />}
              title={t("lic.noTenders")}
              hint={t("state.emptyHint")}
            />
          ) : (
            <div className="grid gap-3 xl:grid-cols-2">
              {tenders.map((tender) => {
                const applied = myBids.some((bid) => bid.tenderId === tender.id);
                const days = Math.ceil((new Date(tender.deadline).getTime() - Date.now()) / 86400000);
                const canApply = fullAccess && ["publicada", "en_evaluacion"].includes(tender.status) && days >= 0 && !applied;
                return (
                  <Card key={tender.id} className="flex flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={tenderTone(tender.status)} dot>{t("lic.status." + tender.status)}</Badge>
                        <span className="text-[0.62rem] font-semibold text-muted dark:text-slate-400">{tender.code}</span>
                        <Badge tone="neutral">{t("sector." + tender.sector)}</Badge>
                      </div>
                      <span className="text-[0.65rem] font-bold text-brand-800 dark:text-brand-200">
                        {formatPEN(tender.budget)}
                      </span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-ink dark:text-white">{tender.title}</h3>
                    <p className="mt-0.5 text-[0.68rem] text-muted dark:text-slate-400">{tender.entity} · {tender.location}</p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted dark:text-slate-400">
                      {tender.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {tender.requirements.slice(0, 3).map((requirement) => (
                        <Badge key={requirement} tone="neutral">{requirement}</Badge>
                      ))}
                      {tender.rnpRequired ? <Badge tone="warning">{t("lic.rnpRequired")}</Badge> : null}
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3 dark:border-white/10">
                      <span className="inline-flex items-center gap-1 text-[0.64rem] text-muted dark:text-slate-400">
                        <CalendarClock aria-hidden="true" className="h-3.5 w-3.5" />
                        {formatDate(tender.deadline, locale)}
                      </span>
                      {days >= 0 && days <= 7 ? (
                        <Badge tone="warning">{t("lic.deadlineSoon")} · {t("lic.daysLeft", { count: days })}</Badge>
                      ) : null}
                      <div className="ml-auto flex flex-wrap gap-1.5">
                        {isAdmin ? (
                          <>
                            <Button variant="soft" size="sm" onClick={() => openTender(tender)}>
                              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                              {t("action.edit")}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTenderId(tender.id)}>
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5 text-danger" />
                            </Button>
                          </>
                        ) : applied ? (
                          <Badge tone="info">{t("lic.alreadyApplied")}</Badge>
                        ) : (
                          <Button size="sm" disabled={!canApply} onClick={() => openBid(tender)}>
                            <Send aria-hidden="true" className="h-3.5 w-3.5" />
                            {t("lic.apply")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {tab === "bids" ? (
        <Card className="overflow-hidden">
          <CardHeader
            title={t("lic.myBids")}
            hint={isAdmin ? t("lic.adminCreateTender") : t("lic.onlyFormal")}
            action={<Badge tone="brand">{myBids.length}</Badge>}
          />
          {myBids.length === 0 ? (
            <div className="p-4 pt-2">
              <EmptyState
                icon={<Send aria-hidden="true" className="h-5 w-5" />}
                title={t("lic.noBids")}
                hint={t("lic.onlyFormal")}
                action={<Button variant="secondary" size="sm" onClick={() => setTab("tenders")}>{t("lic.tabs.tenders")}</Button>}
              />
            </div>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-y border-line bg-slate-50/70 text-[0.62rem] uppercase tracking-wide text-muted dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("lic.code")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("lic.companies")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("lic.bidAmount")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("lic.status")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("pay.date")}</th>
                    {isAdmin ? <th scope="col" className="px-4 py-2 font-semibold">{t("admin.actions")}</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line dark:divide-white/10">
                  {myBids.map((bid) => {
                    const tender = state.tenders.find((item) => item.id === bid.tenderId);
                    return (
                      <tr key={bid.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-ink dark:text-slate-100">{tender?.code ?? "—"}</p>
                          <p className="max-w-[260px] truncate text-[0.62rem] text-muted dark:text-slate-400">
                            {tender?.title}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-muted dark:text-slate-400">{bid.companyName}</td>
                        <td className="px-4 py-2.5 font-semibold text-ink dark:text-slate-100">
                          {formatPEN(bid.amount)}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge tone={bidTone(bid.status)}>{t("lic.bidStatus." + bid.status)}</Badge>
                        </td>
                        <td className="px-4 py-2.5 text-[0.65rem] text-muted dark:text-slate-400">
                          {formatDate(bid.submittedAt, locale)}
                        </td>
                        {isAdmin ? (
                          <td className="px-4 py-2.5">
                            <Select
                              value={bid.status}
                              onChange={(event) => {
                                actions.setBidStatus(bid.id, event.target.value as BidStatus);
                                toast({ title: t("lic.bidUpdated") });
                              }}
                              aria-label={t("lic.status")}
                              className="h-8 w-auto min-w-36 text-[0.68rem]"
                            >
                              {BID_STATUSES.map((status) => (
                                <option key={status} value={status}>{t("lic.bidStatus." + status)}</option>
                              ))}
                            </Select>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {tab === "companies" ? (
        <>
          <Card className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={companyQuery}
                onChange={(event) => setCompanyQuery(event.target.value)}
                placeholder={t("lic.searchCompanies")}
                aria-label={t("lic.searchCompanies")}
                className="pl-9"
              />
            </div>
            <Select
              value={companyStatusFilter}
              onChange={(event) => setCompanyStatusFilter(event.target.value as "all" | CompanyFormality)}
              aria-label={t("lic.status")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("lic.allStatuses")}</option>
              {COMPANY_STATUSES.map((status) => (
                <option key={status} value={status}>{t("lic." + status)}</option>
              ))}
            </Select>
          </Card>

          <InlineNotice tone="info">{t("lic.companiesHint")}</InlineNotice>

          {companies.length === 0 ? (
            <EmptyState title={t("lic.noCompanies")} hint={t("state.emptyHint")} />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {companies.map((company) => {
                const ownerCanRequest = fullAccess && company.owner === session.name && company.status === "informal";
                return (
                  <Card key={company.id} className="flex flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                          <Building2 aria-hidden="true" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink dark:text-white">{company.name}</p>
                          <p className="truncate text-[0.65rem] text-muted dark:text-slate-400">
                            {company.owner} · {company.location}
                          </p>
                        </div>
                      </div>
                      <Badge tone={companyTone(company.status)} dot>{t("lic." + company.status)}</Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge tone="brand">{t("sector." + company.sector)}</Badge>
                      <Badge tone={company.rnpStatus === "vigente" ? "success" : "warning"}>
                        {t("lic.rnp")} · {t("lic.rnpStatus." + company.rnpStatus)}
                      </Badge>
                      <Badge tone="neutral">{t("admin.plan")}: {t(planNameKey(company.plan))}</Badge>
                    </div>
                    <p className="mt-2 text-[0.65rem] text-muted dark:text-slate-400">
                      {t("lic.rnpNumber")}: {company.rnpNumber ?? "—"}
                    </p>
                    <div className="mt-auto flex flex-wrap gap-1.5 border-t border-line pt-3 dark:border-white/10">
                      <Button variant="secondary" size="sm" onClick={() => setHistoryCompanyId(company.id)}>
                        <History aria-hidden="true" className="h-3.5 w-3.5" />
                        {t("lic.viewHistory")}
                      </Button>
                      {fullAccess ? (
                        <Button variant="soft" size="sm" onClick={() => openRnp(company)}>
                          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                          {t("lic.rnp")}
                        </Button>
                      ) : null}
                      {isAdmin ? (
                        <>
                          <Button variant="ghost" size="sm" onClick={() => openCompany(company)}>
                            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteCompanyId(company.id)}>
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5 text-danger" />
                          </Button>
                          {company.status !== "formal" ? (
                            <Button
                              size="sm"
                              onClick={() => formalize(company, company.status === "informal" ? "en_proceso" : "formal")}
                            >
                              {company.status === "informal" ? t("lic.startFormalization") : t("lic.markFormal")}
                            </Button>
                          ) : (
                            <Button variant="ghost" size="sm" onClick={() => formalize(company, "informal")}>
                              {t("lic.markInformal")}
                            </Button>
                          )}
                        </>
                      ) : ownerCanRequest ? (
                        <Button size="sm" onClick={() => formalize(company, "en_proceso")}>
                          {t("lic.startFormalization")}
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {tab === "rnp" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader
              title={t("lic.rnpTitle")}
              hint={t("lic.rnpHint")}
              action={<Badge tone={rnpCompany?.rnpStatus === "vigente" ? "success" : "warning"}>{rnpCompany ? t("lic.rnpStatus." + rnpCompany.rnpStatus) : "—"}</Badge>}
            />
            <div className="space-y-3 p-4 pt-2">
              {isAdmin ? (
                <Field label={t("lic.selectCompany")} htmlFor="rnp-company">
                  <Select
                    id="rnp-company"
                    value={rnpCompany?.id ?? ""}
                    onChange={(event) => {
                      const company = state.companyDirectory.find((item) => item.id === event.target.value);
                      if (company) {
                        setRnpCompanyId(company.id);
                        setRnpForm({
                          rnpNumber: company.rnpNumber ?? "",
                          rnpStatus: company.rnpStatus,
                          validUntil: company.rnpValidUntil ? company.rnpValidUntil.slice(0, 10) : "",
                          requestFormalization: company.status !== "formal"
                        });
                      }
                    }}
                  >
                    {state.companyDirectory.map((company) => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </Select>
                </Field>
              ) : (
                <p className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5">
                  {rnpCompany?.name ?? t("lic.errors.company")}
                </p>
              )}
              <Field label={t("lic.rnpNumber")} htmlFor="rnp-number">
                <Input
                  id="rnp-number"
                  value={rnpForm.rnpNumber}
                  onChange={(event) => {
                    setRnpForm((prev) => ({ ...prev, rnpNumber: event.target.value }));
                    setRnpError("");
                  }}
                  placeholder="10482917365"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("lic.rnpStatus")} htmlFor="rnp-status">
                  <Select
                    id="rnp-status"
                    value={rnpForm.rnpStatus}
                    onChange={(event) => setRnpForm((prev) => ({ ...prev, rnpStatus: event.target.value as RnpStatus }))}
                  >
                    {RNP_STATUSES.map((status) => (
                      <option key={status} value={status}>{t("lic.rnpStatus." + status)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("lic.rnpValidUntil")} htmlFor="rnp-valid">
                  <Input
                    id="rnp-valid"
                    type="date"
                    value={rnpForm.validUntil}
                    onChange={(event) => setRnpForm((prev) => ({ ...prev, validUntil: event.target.value }))}
                  />
                </Field>
              </div>
              <Switch
                checked={rnpForm.requestFormalization}
                onChange={(checked) => setRnpForm((prev) => ({ ...prev, requestFormalization: checked }))}
                label={t("lic.requestFormalization")}
                description={t("lic.rnpGuide")}
              />
              {rnpError ? <InlineNotice tone="danger">{rnpError}</InlineNotice> : null}
              <Button block disabled={!fullAccess || !rnpCompany} onClick={saveRnp}>
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                {t("lic.saveRnp")}
              </Button>
              <InlineNotice tone="info">{t("lic.rnpGuide")}</InlineNotice>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("lic.companies")} hint={t("lic.companiesHint")} />
            <ul className="divide-y divide-line px-4 dark:divide-white/10">
              {state.companyDirectory.map((company) => (
                <li key={company.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink dark:text-slate-100">{company.name}</p>
                    <p className="truncate text-[0.62rem] text-muted dark:text-slate-400">
                      {company.rnpNumber ?? "—"} · {t("lic." + company.status)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={companyTone(company.status)}>{t("lic." + company.status)}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => openRnp(company)}>
                      {t("action.edit")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {tab === "history" ? (
        <Card>
          <CardHeader
            title={t("lic.historyTitle")}
            hint={historyCompany ? t("lic.historyFor", { name: historyCompany.name }) : t("state.empty")}
            action={
              isAdmin ? (
                <Select
                  value={historyCompany?.id ?? ""}
                  onChange={(event) => setHistoryCompanyId(event.target.value)}
                  aria-label={t("lic.selectCompany")}
                  className="h-8 w-auto min-w-40 text-[0.68rem]"
                >
                  {state.companyDirectory.map((company) => (
                    <option key={company.id} value={company.id}>{company.name}</option>
                  ))}
                </Select>
              ) : null
            }
          />
          {history.length === 0 ? (
            <div className="p-4 pt-2">
              <EmptyState icon={<History aria-hidden="true" className="h-5 w-5" />} title={t("lic.historyEmpty")} />
            </div>
          ) : (
            <ol className="relative m-4 ml-6 border-l border-line dark:border-white/10">
              {history.map((event) => (
                <li key={event.id} className="mb-4 ml-5">
                  <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full border-2 border-white bg-brand-600 dark:border-navy-850" />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={event.kind === "adjudicacion" ? "success" : event.kind === "rnp" ? "info" : event.kind === "licitacion" ? "brand" : "neutral"}>
                      {t("lic.event." + event.kind)}
                    </Badge>
                    <span className="text-[0.62rem] text-muted dark:text-slate-400">{formatDate(event.at, locale)}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-ink dark:text-slate-100">{event.title}</p>
                  <p className="text-[0.65rem] text-muted dark:text-slate-400">{event.detail}</p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      ) : null}

      <Modal
        open={Boolean(bidTender)}
        onClose={() => setBidTender(null)}
        title={bidTenderTitle(bidTender, t)}
        description={bidTender?.entity}
        size="md"
        footer={
          <>
            <button
              type="button"
              className={buttonClass({ variant: "ghost" })}
              onClick={() => setBidTender(null)}
            >
              {t("action.cancel")}
            </button>
            <button type="button" className={buttonClass()} onClick={submitBid}>
              {t("lic.submitBid")}
            </button>
          </>
        }
      >
        {bidTender ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="brand">{bidTender.code}</Badge>
              <Badge tone="neutral">{t("sector." + bidTender.sector)}</Badge>
              <Badge tone="info">{formatPEN(bidTender.budget)}</Badge>
              {bidTender.rnpRequired ? <Badge tone="warning">{t("lic.rnpRequired")}</Badge> : null}
            </div>
            <p className="text-xs leading-relaxed text-muted dark:text-slate-300">{bidTender.description}</p>
            <div className="rounded-xl bg-slate-50 p-3 text-[0.68rem] dark:bg-white/5">
              <p className="font-semibold text-ink dark:text-slate-100">{t("lic.requirements")}</p>
              <ul className="mt-1 list-inside list-disc text-muted dark:text-slate-400">
                {bidTender.requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}
              </ul>
            </div>
            <Field label={t("lic.bidAmount")} htmlFor="bid-amount" required>
              <Input
                id="bid-amount"
                type="number"
                min={1}
                value={bidAmount}
                onChange={(event) => setBidAmount(Number(event.target.value))}
              />
            </Field>
            <Field label={t("lic.bidNote")} htmlFor="bid-note">
              <Textarea
                id="bid-note"
                value={bidNote}
                onChange={(event) => setBidNote(event.target.value)}
              />
            </Field>
            <InlineNotice tone="warning">{t("lic.onlyFormal")}</InlineNotice>
            {bidError ? <InlineNotice tone="danger">{bidError}</InlineNotice> : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={tenderOpen}
        onClose={() => setTenderOpen(false)}
        title={editingTenderId ? t("lic.editTender") : t("lic.newTender")}
        description={t("lic.newTenderHint")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setTenderOpen(false)}>{t("action.cancel")}</Button>
            <Button onClick={saveTender}>{t("action.save")}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("lic.entity")} htmlFor="tender-entity" required>
              <Input id="tender-entity" value={tenderForm.entity} onChange={(event) => setTenderForm((prev) => ({ ...prev, entity: event.target.value }))} />
            </Field>
            <Field label={t("lic.status")} htmlFor="tender-status">
              <Select id="tender-status" value={tenderForm.status} onChange={(event) => setTenderForm((prev) => ({ ...prev, status: event.target.value as TenderStatus }))}>
                {TENDER_STATUSES.map((status) => <option key={status} value={status}>{t("lic.status." + status)}</option>)}
              </Select>
            </Field>
          </div>
          <Field label={t("lic.tenderTitle")} htmlFor="tender-title" required>
            <Input id="tender-title" value={tenderForm.title} onChange={(event) => setTenderForm((prev) => ({ ...prev, title: event.target.value }))} />
          </Field>
          <Field label={t("lic.description")} htmlFor="tender-description">
            <Textarea id="tender-description" value={tenderForm.description} onChange={(event) => setTenderForm((prev) => ({ ...prev, description: event.target.value }))} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("lic.sector")} htmlFor="tender-sector">
              <Select id="tender-sector" value={tenderForm.sector} onChange={(event) => setTenderForm((prev) => ({ ...prev, sector: event.target.value as SectorId }))}>
                {SECTORS.map((sectorItem) => <option key={sectorItem} value={sectorItem}>{t("sector." + sectorItem)}</option>)}
              </Select>
            </Field>
            <Field label={t("lic.location")} htmlFor="tender-location">
              <Input id="tender-location" value={tenderForm.location} onChange={(event) => setTenderForm((prev) => ({ ...prev, location: event.target.value }))} />
            </Field>
            <Field label={t("lic.budget")} htmlFor="tender-budget">
              <Input id="tender-budget" type="number" min={1} value={tenderForm.budget} onChange={(event) => setTenderForm((prev) => ({ ...prev, budget: Number(event.target.value) }))} />
            </Field>
            <Field label={t("lic.deadline")} htmlFor="tender-deadline">
              <Input id="tender-deadline" type="date" value={tenderForm.deadline} onChange={(event) => setTenderForm((prev) => ({ ...prev, deadline: event.target.value }))} />
            </Field>
          </div>
          <Field label={t("lic.requirements")} htmlFor="tender-requirements" hint={t("lic.requirementsHint")}>
            <Input id="tender-requirements" value={tenderForm.requirements} onChange={(event) => setTenderForm((prev) => ({ ...prev, requirements: event.target.value }))} />
          </Field>
          <Switch
            checked={tenderForm.rnpRequired}
            onChange={(checked) => setTenderForm((prev) => ({ ...prev, rnpRequired: checked }))}
            label={t("lic.rnpRequired")}
          />
        </div>
      </Modal>

      <Modal
        open={companyOpen}
        onClose={() => setCompanyOpen(false)}
        title={editingCompanyId ? t("lic.editCompany") : t("lic.newCompany")}
        description={t("lic.companiesHint")}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCompanyOpen(false)}>{t("action.cancel")}</Button>
            <Button onClick={saveCompany}>{t("action.save")}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label={t("lic.companyName")} htmlFor="company-name" required>
            <Input id="company-name" value={companyForm.name} onChange={(event) => setCompanyForm((prev) => ({ ...prev, name: event.target.value }))} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("lic.owner")} htmlFor="company-owner" required>
              <Input id="company-owner" value={companyForm.owner} onChange={(event) => setCompanyForm((prev) => ({ ...prev, owner: event.target.value }))} />
            </Field>
            <Field label={t("lic.status")} htmlFor="company-status">
              <Select id="company-status" value={companyForm.status} onChange={(event) => setCompanyForm((prev) => ({ ...prev, status: event.target.value as CompanyFormality }))}>
                {COMPANY_STATUSES.map((status) => <option key={status} value={status}>{t("lic." + status)}</option>)}
              </Select>
            </Field>
            <Field label={t("lic.sector")} htmlFor="company-sector">
              <Select id="company-sector" value={companyForm.sector} onChange={(event) => setCompanyForm((prev) => ({ ...prev, sector: event.target.value as SectorId }))}>
                {SECTORS.map((sectorItem) => <option key={sectorItem} value={sectorItem}>{t("sector." + sectorItem)}</option>)}
              </Select>
            </Field>
            <Field label={t("lic.location")} htmlFor="company-location">
              <Input id="company-location" value={companyForm.location} onChange={(event) => setCompanyForm((prev) => ({ ...prev, location: event.target.value }))} />
            </Field>
            <Field label={t("lic.rnpNumber")} htmlFor="company-rnp">
              <Input id="company-rnp" value={companyForm.rnpNumber} onChange={(event) => setCompanyForm((prev) => ({ ...prev, rnpNumber: event.target.value }))} />
            </Field>
            <Field label={t("lic.rnpStatus")} htmlFor="company-rnp-status">
              <Select id="company-rnp-status" value={companyForm.rnpStatus} onChange={(event) => setCompanyForm((prev) => ({ ...prev, rnpStatus: event.target.value as RnpStatus }))}>
                {RNP_STATUSES.map((status) => <option key={status} value={status}>{t("lic.rnpStatus." + status)}</option>)}
              </Select>
            </Field>
          </div>
          <Field label={t("admin.plan")} htmlFor="company-plan">
            <Select id="company-plan" value={companyForm.plan} onChange={(event) => setCompanyForm((prev) => ({ ...prev, plan: event.target.value as PlanId }))}>
              <option value="normal">{t("subs.normal.name")}</option>
              <option value="premium">{t("subs.premium.name")}</option>
              <option value="plus">{t("subs.plus.name")}</option>
            </Select>
          </Field>
          <InlineNotice tone="info">{t("state.demoData")}</InlineNotice>
        </div>
      </Modal>

      <Modal
        open={Boolean(rnpCompanyId)}
        onClose={() => setRnpCompanyId(null)}
        title={t("lic.rnpTitle")}
        description={rnpCompany?.name}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRnpCompanyId(null)}>{t("action.cancel")}</Button>
            <Button onClick={saveRnp}>{t("lic.saveRnp")}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label={t("lic.rnpNumber")} htmlFor="rnp-modal-number">
            <Input
              id="rnp-modal-number"
              value={rnpForm.rnpNumber}
              onChange={(event) => {
                setRnpForm((prev) => ({ ...prev, rnpNumber: event.target.value }));
                setRnpError("");
              }}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("lic.rnpStatus")} htmlFor="rnp-modal-status">
              <Select id="rnp-modal-status" value={rnpForm.rnpStatus} onChange={(event) => setRnpForm((prev) => ({ ...prev, rnpStatus: event.target.value as RnpStatus }))}>
                {RNP_STATUSES.map((status) => <option key={status} value={status}>{t("lic.rnpStatus." + status)}</option>)}
              </Select>
            </Field>
            <Field label={t("lic.rnpValidUntil")} htmlFor="rnp-modal-valid">
              <Input id="rnp-modal-valid" type="date" value={rnpForm.validUntil} onChange={(event) => setRnpForm((prev) => ({ ...prev, validUntil: event.target.value }))} />
            </Field>
          </div>
          <Switch
            checked={rnpForm.requestFormalization}
            onChange={(checked) => setRnpForm((prev) => ({ ...prev, requestFormalization: checked }))}
            label={t("lic.requestFormalization")}
            description={t("lic.rnpGuide")}
          />
          {rnpError ? <InlineNotice tone="danger">{rnpError}</InlineNotice> : null}
          <InlineNotice tone="info">{t("lic.rnpHint")}</InlineNotice>
        </div>
      </Modal>

      <Modal
        open={Boolean(historyCompany) && Boolean(historyCompanyId)}
        onClose={() => setHistoryCompanyId(null)}
        title={t("lic.historyFor", { name: historyCompany?.name ?? "" })}
        description={historyCompany ? `${t("lic.owner")}: ${historyCompany.owner}` : undefined}
        size="md"
      >
        {history.length === 0 ? (
          <EmptyState title={t("lic.historyEmpty")} />
        ) : (
          <ol className="relative border-l border-line pl-5 dark:border-white/10">
            {history.map((event) => (
              <li key={event.id} className="mb-4">
                <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full border-2 border-white bg-brand-600 dark:border-navy-850" />
                <p className="text-[0.62rem] text-muted dark:text-slate-400">{formatDate(event.at, locale)}</p>
                <p className="text-xs font-semibold text-ink dark:text-slate-100">{event.title}</p>
                <p className="text-[0.65rem] text-muted dark:text-slate-400">{event.detail}</p>
              </li>
            ))}
          </ol>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTenderId)}
        onClose={() => setDeleteTenderId(null)}
        title={t("lic.delete")}
        description={t("lic.deleteConfirm")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTenderId(null)}>{t("action.cancel")}</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!deleteTenderId) return;
                actions.deleteTender(deleteTenderId);
                setDeleteTenderId(null);
                toast({ title: t("lic.tenderDeleted"), tone: "warning" });
              }}
            >
              {t("lic.delete")}
            </Button>
          </>
        }
      >
        <InlineNotice tone="danger">{t("state.demoData")}</InlineNotice>
      </Modal>

      <Modal
        open={Boolean(deleteCompanyId)}
        onClose={() => setDeleteCompanyId(null)}
        title={t("lic.deleteCompany")}
        description={t("lic.deleteCompanyConfirm")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteCompanyId(null)}>{t("action.cancel")}</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!deleteCompanyId) return;
                actions.deleteCompanyRecord(deleteCompanyId);
                setDeleteCompanyId(null);
                toast({ title: t("lic.companyDeleted"), tone: "warning" });
              }}
            >
              {t("lic.deleteCompany")}
            </Button>
          </>
        }
      >
        <InlineNotice tone="danger">{t("state.demoData")}</InlineNotice>
      </Modal>
    </div>
  );
}

function bidTenderTitle(tender: Tender | null, t: (key: string, vars?: Record<string, string | number>) => string) {
  return tender ? t("lic.applyTitle", { code: tender.code }) : "";
}
