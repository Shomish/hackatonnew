"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  CreditCard,
  FileCheck2,
  Gavel,
  Languages,
  Pencil,
  Plug,
  Plus,
  ScrollText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  Users
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Switch,
  Table,
  Tabs
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore, driverLevelLabel } from "@/lib/store";
import { subscriptionTone } from "@/lib/labels";
import { formatDate, formatPEN, planNameKey, relativeTime } from "@/lib/utils";
import type { PlanId, ReputationThreshold, Role, User } from "@/lib/types";

type AdminTab =
  | "overview"
  | "users"
  | "docs"
  | "levels"
  | "moderation"
  | "plans"
  | "disputes"
  | "audit"
  | "translations"
  | "integrations";

const ROLES: Role[] = ["empresario", "transportista", "productor", "proveedor", "marketing", "entidad", "admin"];
const PAGE_SIZE = 8;

export default function AdminPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const session = state.session;
  const isAdmin = Boolean(session?.roles.includes("admin"));

  const [tab, setTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
  const [planFilter, setPlanFilter] = useState<"all" | PlanId>("all");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [managedOpen, setManagedOpen] = useState(false);
  const [managedId, setManagedId] = useState<string | null>(null);
  const [managedSaving, setManagedSaving] = useState(false);
  const [managedError, setManagedError] = useState("");
  const [deleteUserTarget, setDeleteUserTarget] = useState<User | null>(null);
  const [managedForm, setManagedForm] = useState({
    name: "",
    email: "",
    company: "",
    sector: "turismo" as User["sector"],
    roles: ["empresario"] as Role[],
    plan: "normal" as PlanId,
    password: ""
  });
  const [docsQuery, setDocsQuery] = useState("");
  const [thresholds, setThresholds] = useState<ReputationThreshold[]>(() =>
    state.settings.reputation.map((item) => ({ ...item }))
  );
  const [prices, setPrices] = useState({
    normal: state.settings.plans.find((plan) => plan.id === "normal")?.price ?? 0,
    premium: state.settings.plans.find((plan) => plan.id === "premium")?.price ?? 29.9,
    plus: state.settings.plans.find((plan) => plan.id === "plus")?.price ?? 59.9
  });
  const [commissions, setCommissions] = useState({
    marketing: state.settings.commissionMarketing,
    logistics: state.settings.commissionLogistics
  });
  const [quechuaStatus, setQuechuaStatus] = useState(state.settings.quechuaReviewStatus);
  const [whatsapp, setWhatsapp] = useState(state.settings.whatsappConnected);
  const [satellite, setSatellite] = useState(state.settings.satelliteTestMode);
  const [alertWhatsapp, setAlertWhatsapp] = useState(state.settings.alertWhatsapp);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, planFilter, tab]);

  const users = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users
      .filter((user) => (roleFilter === "all" ? true : user.roles.includes(roleFilter)))
      .filter((user) => (planFilter === "all" ? true : user.plan === planFilter))
      .filter(
        (user) =>
          !q ||
          user.name.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q) ||
          user.company.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.users, search, roleFilter, planFilter]);

  const pages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const pageUsers = users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pendingDocs = useMemo(
    () =>
      state.drivers
        .flatMap((driver) =>
          driver.docs
            .filter((doc) => doc.status !== "aprobado")
            .map((doc) => ({
              driverId: driver.id,
              driverName: driver.name,
              company: driver.company,
              doc: doc.name,
              status: doc.status
            }))
        )
        .filter(
          (item) =>
            !docsQuery.trim() ||
            item.driverName.toLowerCase().includes(docsQuery.toLowerCase()) ||
            item.doc.toLowerCase().includes(docsQuery.toLowerCase())
        ),
    [state.drivers, docsQuery]
  );

  const providersPending = state.providers.filter((provider) => !provider.verified);
  const openDisputes = state.disputes.filter((dispute) => dispute.status !== "resuelta");
  const activeIncidents = state.incidents.filter(
    (incident) => !["resuelta", "desactualizada"].includes(incident.status)
  );
  const pendingDocsCount = pendingDocs.length + providersPending.length;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <Card className="flex flex-col items-center p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger dark:bg-danger/10">
            <ShieldCheck aria-hidden="true" className="h-6 w-6" />
          </span>
          <h1 className="mt-3 text-lg font-bold text-ink dark:text-white">{t("admin.accessDenied")}</h1>
          <p className="mt-1 text-sm text-muted dark:text-slate-400">{t("admin.accessDeniedHint")}</p>
          <ButtonLink href="/app" className="mt-4" variant="secondary" size="sm">
            {t("nav.dashboard")}
          </ButtonLink>
        </Card>
      </div>
    );
  }

  function openManagedUser(user?: User | null) {
    setManagedError("");
    setManagedId(user?.id ?? null);
    setManagedForm(
      user
        ? {
            name: user.name,
            email: user.email,
            company: user.company,
            sector: user.sector,
            roles: user.roles,
            plan: user.plan,
            password: ""
          }
        : {
            name: "",
            email: "",
            company: "",
            sector: "turismo",
            roles: ["empresario"],
            plan: "normal",
            password: ""
          }
    );
    setManagedOpen(true);
  }

  async function saveManagedUser() {
    if (!managedForm.name.trim() || managedForm.roles.length === 0) {
      setManagedError(t("state.invalid"));
      return;
    }
    setManagedSaving(true);
    setManagedError("");
    try {
      if (managedId) {
        actions.updateManagedUser(managedId, {
          name: managedForm.name.trim(),
          company: managedForm.company.trim(),
          sector: managedForm.sector,
          roles: managedForm.roles,
          plan: managedForm.plan,
          subscription: "activa"
        });
        setManagedOpen(false);
        setSelectedUser(null);
        toast({ title: t("admin.userUpdated") });
      } else {
        const result = await actions.createManagedUser({
          name: managedForm.name,
          email: managedForm.email,
          company: managedForm.company,
          sector: managedForm.sector,
          roles: managedForm.roles,
          plan: managedForm.plan,
          password: managedForm.password
        });
        if (!result.ok) {
          setManagedError(
            result.error === "exists" ? t("auth.emailExists") : t("auth.passwordNewShort")
          );
          return;
        }
        setManagedOpen(false);
        toast({ title: t("admin.userCreated") });
      }
    } catch {
      setManagedError(t("state.error"));
    } finally {
      setManagedSaving(false);
    }
  }

  function saveThresholds() {
    actions.updateThresholds(thresholds);
    toast({ title: t("state.saved"), description: t("admin.thresholdsHint") });
  }

  function savePlans() {
    if (prices.normal < 0 || prices.premium <= 0 || prices.plus <= 0) {
      toast({ title: t("state.invalid"), tone: "warning" });
      return;
    }
    actions.updateSettings({
      plans: state.settings.plans.map((plan) => ({
        ...plan,
        price:
          plan.id === "normal"
            ? prices.normal
            : plan.id === "premium"
              ? prices.premium
              : prices.plus
      })),
      commissionMarketing: commissions.marketing,
      commissionLogistics: commissions.logistics
    });
    toast({ title: t("admin.savedPrices") });
  }

  function saveIntegrations() {
    actions.updateSettings({
      whatsappConnected: whatsapp,
      satelliteTestMode: satellite,
      alertWhatsapp
    });
    toast({ title: t("admin.savedSettings") });
  }

  return (
    <div className="admin-shell space-y-5">
      <PageHeader
        title={t("admin.title")}
        subtitle={t("admin.subtitle")}
        actions={
          <>
            <Badge tone="info">{t("nav.admin")}</Badge>
            <Button size="sm" onClick={() => openManagedUser()}>
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              {t("admin.newUser")}
            </Button>
          </>
        }
      />

      <div className="overflow-x-auto no-scrollbar">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            { value: "overview", label: t("admin.overview") },
            { value: "users", label: t("admin.users"), count: state.users.length },
            { value: "docs", label: t("admin.docs"), count: pendingDocsCount },
            { value: "levels", label: t("admin.levels") },
            { value: "moderation", label: t("admin.moderation"), count: activeIncidents.length },
            { value: "plans", label: t("admin.plans") },
            { value: "disputes", label: t("admin.disputes"), count: openDisputes.length },
            { value: "audit", label: t("admin.audit") },
            { value: "translations", label: t("admin.translations") },
            { value: "integrations", label: t("admin.integrations") }
          ]}
        />
      </div>

      {tab === "overview" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: t("admin.totalUsers"), value: state.users.length, icon: Users, tone: "brand" as const, target: "users" as AdminTab },
              { label: t("admin.activeSubs"), value: state.users.filter((user) => user.subscription === "activa").length, icon: CreditCard, tone: "success" as const, target: "plans" as AdminTab },
              { label: t("admin.pendingDocsCount"), value: pendingDocsCount, icon: FileCheck2, tone: "warning" as const, target: "docs" as AdminTab },
              { label: t("admin.disputes"), value: openDisputes.length, icon: Gavel, tone: "danger" as const, target: "disputes" as AdminTab }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setTab(item.target)}
                className="rounded-2xl border border-line bg-white p-4 text-left shadow-soft transition hover:border-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-white/10 dark:bg-navy-850"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[0.68rem] font-medium uppercase tracking-wide text-muted dark:text-slate-400">
                    {item.label}
                  </p>
                  <item.icon aria-hidden="true" className="h-4 w-4 text-muted" />
                </div>
                <p className="mt-1 text-2xl font-bold tabular-nums text-ink dark:text-white">{item.value}</p>
                <span className="mt-1 inline-flex items-center gap-0.5 text-[0.62rem] font-semibold text-brand-700 dark:text-brand-300">
                  {t("action.viewAll")}
                  <ChevronRight aria-hidden="true" className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title={t("admin.logs")} action={<Badge tone="neutral">{state.auditLogs.length}</Badge>} />
              <ul className="mt-1 divide-y divide-line px-4 dark:divide-white/10">
                {state.auditLogs.slice(0, 6).map((log) => (
                  <li key={log.id} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <p className="font-medium text-ink dark:text-slate-100">{log.action}</p>
                      <p className="text-[0.62rem] text-muted dark:text-slate-400">
                        {log.actor} · {log.target}
                      </p>
                    </div>
                    <span className="shrink-0 text-[0.6rem] text-muted dark:text-slate-500">{relativeTime(log.at, locale)}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <div className="space-y-4">
              <InlineNotice tone="warning" title={t("admin.docs")}>
                {t("admin.docsCount", { count: pendingDocsCount })} · {t("admin.thresholdsHint")}
              </InlineNotice>
              <InlineNotice tone="info" title={t("admin.quechuaStatus")}>
                {t("admin.quechua." + state.settings.quechuaReviewStatus)}
              </InlineNotice>
              <InlineNotice tone="brand" title={t("admin.integrStatus")}>
                {t("admin.paymentsInfo")}
              </InlineNotice>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "users" ? (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-line p-3 dark:border-white/10 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("admin.searchUsers")}
                aria-label={t("admin.searchUsers")}
                className="pl-9"
              />
            </div>
            <Select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as "all" | Role)}
              aria-label={t("admin.role")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("admin.allRoles")}</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>{t("role." + role)}</option>
              ))}
            </Select>
            <Select
              value={planFilter}
              onChange={(event) => setPlanFilter(event.target.value as "all" | PlanId)}
              aria-label={t("admin.plan")}
              className="w-auto min-w-36"
            >
              <option value="all">{t("admin.allPlans")}</option>
              <option value="normal">{t("subs.normal.name")}</option>
              <option value="premium">{t("subs.premium.name")}</option>
              <option value="plus">{t("subs.plus.name")}</option>
            </Select>
          </div>
          <Table.Wrap>
            <Table.Table>
              <Table.Head>
                <tr>
                  <Table.Th>{t("auth.name")}</Table.Th>
                  <Table.Th>{t("admin.role")}</Table.Th>
                  <Table.Th>{t("admin.plan")}</Table.Th>
                  <Table.Th>{t("admin.status")}</Table.Th>
                  <Table.Th>{t("admin.registered")}</Table.Th>
                  <Table.Th>{t("admin.actions")}</Table.Th>
                </tr>
              </Table.Head>
              <Table.Body>
                {pageUsers.map((user) => (
                  <Table.Row key={user.id}>
                    <Table.Cell>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={user.name} tone={user.avatarTone} size="sm" src={user.avatarUrl} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink dark:text-white">{user.name}</p>
                          <p className="truncate text-[0.62rem] text-muted dark:text-slate-400">{user.company}</p>
                        </div>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.slice(0, 2).map((role) => (
                          <Badge key={role} tone="brand">{t("role." + role)}</Badge>
                        ))}
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge tone={user.plan !== "normal" ? "premium" : "neutral"}>
                        {t(planNameKey(user.plan))}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge tone={subscriptionTone(user.subscription)} dot>
                        {t("subs." + user.subscription)}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-[0.68rem] text-muted dark:text-slate-400">
                      {formatDate(user.createdAt, locale)}
                    </Table.Cell>
                    <Table.Cell>
                      <Button variant="secondary" size="sm" onClick={() => setSelectedUser(user)}>
                        {t("action.seeDetails")}
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Table>
          </Table.Wrap>
          <div className="border-t border-line px-4 dark:border-white/10">
            <Pagination
              page={page}
              pages={pages}
              onChange={setPage}
              label={t("admin.pagination", { page, pages, total: users.length })}
            />
          </div>
        </Card>
      ) : null}

      {tab === "docs" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title={t("admin.docs")} hint={t("providers.docsHint")} action={<Badge tone="warning">{pendingDocs.length}</Badge>} />
            <div className="p-3">
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={docsQuery}
                  onChange={(event) => setDocsQuery(event.target.value)}
                  placeholder={t("admin.searchDocs")}
                  aria-label={t("admin.searchDocs")}
                  className="pl-9"
                />
              </div>
            </div>
            {pendingDocs.length === 0 ? (
              <p className="px-4 pb-5 text-center text-xs text-muted dark:text-slate-400">{t("admin.noPendingDocs")}</p>
            ) : (
              <ul className="divide-y divide-line border-t border-line dark:divide-white/10 dark:border-white/10">
                {pendingDocs.map((item) => (
                  <li key={`${item.driverId}-${item.doc}`} className="flex flex-wrap items-center gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink dark:text-white">{item.driverName}</p>
                      <p className="truncate text-[0.62rem] text-muted dark:text-slate-400">
                        {item.doc} · {item.company}
                      </p>
                    </div>
                    <Badge tone={item.status === "rechazado" ? "danger" : "warning"}>
                      {item.status === "rechazado" ? t("providers.docRejected") : t("providers.docPending")}
                    </Badge>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => {
                          actions.reviewDocument("driver", item.driverId, item.doc, true);
                          toast({ title: t("admin.approved"), description: `${item.driverName} · ${item.doc}` });
                        }}
                      >
                        {t("admin.approve")}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          actions.reviewDocument("driver", item.driverId, item.doc, false);
                          toast({ title: t("admin.rejected"), description: `${item.driverName} · ${item.doc}`, tone: "warning" });
                        }}
                      >
                        {t("admin.reject")}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title={t("providers.business")}
              hint={t("admin.providerVerification")}
              action={<Badge tone="warning">{providersPending.length}</Badge>}
            />
            {providersPending.length === 0 ? (
              <p className="px-4 pb-5 pt-2 text-center text-xs text-muted dark:text-slate-400">{t("admin.noPendingDocs")}</p>
            ) : (
              <ul className="divide-y divide-line px-4 dark:divide-white/10">
                {providersPending.slice(0, 12).map((provider) => (
                  <li key={provider.id} className="flex flex-wrap items-center gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink dark:text-white">{provider.name}</p>
                      <p className="truncate text-[0.62rem] text-muted dark:text-slate-400">
                        {provider.specialty} · {provider.location}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        actions.reviewDocument("provider", provider.id, t("admin.providerVerification"), true);
                        toast({ title: t("admin.approved"), description: provider.name });
                      }}
                    >
                      {t("admin.approve")}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        actions.reviewDocument("provider", provider.id, t("admin.providerVerification"), false);
                        toast({ title: t("admin.rejected"), description: provider.name, tone: "warning" });
                      }}
                    >
                      {t("admin.reject")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}

      {tab === "levels" ? (
        <Card className="overflow-hidden">
          <CardHeader title={t("admin.thresholds")} hint={t("admin.thresholdsHint")} />
          <Table.Wrap className="mt-2">
            <Table.Table>
              <Table.Head>
                <tr>
                  <Table.Th>{t("admin.level")}</Table.Th>
                  <Table.Th>{t("admin.kmRequired")}</Table.Th>
                  <Table.Th>{t("admin.tripsRequired")}</Table.Th>
                  <Table.Th>{t("admin.minRating")}</Table.Th>
                </tr>
              </Table.Head>
              <Table.Body>
                {thresholds.map((threshold, index) => (
                  <Table.Row key={threshold.level}>
                    <Table.Cell>
                      <div className="flex items-center gap-2">
                        <Badge tone="brand">N{threshold.level}</Badge>
                        <span className="text-xs font-medium">{driverLevelLabel(threshold.level)}</span>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Input
                        type="number"
                        min={0}
                        value={threshold.km}
                        aria-label={`${t("admin.kmRequired")} N${threshold.level}`}
                        onChange={(event) =>
                          setThresholds((prev) =>
                            prev.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, km: Number(event.target.value) } : item
                            )
                          )
                        }
                        className="h-9 w-32"
                      />
                    </Table.Cell>
                    <Table.Cell>
                      <Input
                        type="number"
                        min={0}
                        value={threshold.trips}
                        aria-label={`${t("admin.tripsRequired")} N${threshold.level}`}
                        onChange={(event) =>
                          setThresholds((prev) =>
                            prev.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, trips: Number(event.target.value) } : item
                            )
                          )
                        }
                        className="h-9 w-24"
                      />
                    </Table.Cell>
                    <Table.Cell>
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        step={0.1}
                        value={threshold.minRating}
                        aria-label={`${t("admin.minRating")} N${threshold.level}`}
                        onChange={(event) =>
                          setThresholds((prev) =>
                            prev.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, minRating: Number(event.target.value) } : item
                            )
                          )
                        }
                        className="h-9 w-24"
                      />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Table>
          </Table.Wrap>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-3 dark:border-white/10">
            <p className="max-w-lg text-[0.65rem] text-muted dark:text-slate-400">{t("admin.thresholdsHint")}</p>
            <Button size="sm" onClick={saveThresholds}>{t("admin.saveThresholds")}</Button>
          </div>
        </Card>
      ) : null}

      {tab === "moderation" ? (
        <Card className="overflow-hidden">
          <CardHeader title={t("admin.incidentModeration")} hint={t("incidents.flowHint")} action={<Badge tone="warning">{activeIncidents.length}</Badge>} />
          <Table.Wrap className="mt-2">
            <Table.Table>
              <Table.Head>
                <tr>
                  <Table.Th>{t("incidents.title")}</Table.Th>
                  <Table.Th>{t("incidents.route")}</Table.Th>
                  <Table.Th>{t("incidents.status")}</Table.Th>
                  <Table.Th>{t("incidents.severity")}</Table.Th>
                  <Table.Th>{t("admin.actions")}</Table.Th>
                </tr>
              </Table.Head>
              <Table.Body>
                {activeIncidents.map((incident) => (
                  <Table.Row key={incident.id}>
                    <Table.Cell>
                      <p className="max-w-[260px] truncate text-xs font-medium">{incident.title}</p>
                      <p className="text-[0.6rem] text-muted dark:text-slate-400">{incident.reporter}</p>
                    </Table.Cell>
                    <Table.Cell className="text-[0.68rem] text-muted dark:text-slate-400">{incident.route}</Table.Cell>
                    <Table.Cell>
                      <Badge tone="warning" dot>{t("incidents.status." + incident.status)}</Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge tone={incident.severity === "alta" ? "danger" : incident.severity === "media" ? "warning" : "success"}>
                        {t("incidents.severity." + incident.severity)}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          size="sm"
                          onClick={() => {
                            actions.setIncidentStatus(incident.id, "validada");
                            toast({ title: t("admin.reviewed"), description: incident.title });
                          }}
                        >
                          {t("admin.validate")}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            actions.setIncidentStatus(incident.id, "resuelta");
                            toast({ title: t("admin.reviewed"), description: incident.title });
                          }}
                        >
                          {t("admin.markResolved")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            actions.setIncidentStatus(incident.id, "desactualizada");
                            toast({ title: t("admin.reviewed"), description: incident.title, tone: "warning" });
                          }}
                        >
                          {t("admin.markOutdated")}
                        </Button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Table>
          </Table.Wrap>
        </Card>
      ) : null}

      {tab === "plans" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title={t("admin.pricing")} hint={t("subs.paymentHint")} />
            <div className="space-y-3 p-4 pt-2">
              <Field label={`${t("subs.normal.name")} · ${t("admin.price")}`} htmlFor="price-normal">
                <Input
                  id="price-normal"
                  type="number"
                  min={0}
                  step={0.1}
                  value={prices.normal}
                  onChange={(event) => setPrices((prev) => ({ ...prev, normal: Number(event.target.value) }))}
                />
              </Field>
              <Field label={`${t("subs.premium.name")} · ${t("admin.price")}`} htmlFor="price-premium">
                <Input
                  id="price-premium"
                  type="number"
                  min={0}
                  step={0.1}
                  value={prices.premium}
                  onChange={(event) => setPrices((prev) => ({ ...prev, premium: Number(event.target.value) }))}
                />
              </Field>
              <Field label={`${t("subs.plus.name")} · ${t("admin.price")}`} htmlFor="price-plus">
                <Input
                  id="price-plus"
                  type="number"
                  min={0}
                  step={0.1}
                  value={prices.plus}
                  onChange={(event) => setPrices((prev) => ({ ...prev, plus: Number(event.target.value) }))}
                />
              </Field>
              <p className="text-[0.65rem] text-muted dark:text-slate-400">
                {formatPEN(prices.normal)} · {formatPEN(prices.premium)} · {formatPEN(prices.plus)}{" "}
                {t("subs.period")}
              </p>
              <InlineNotice tone="warning">{t("subs.gatewayPending")}</InlineNotice>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("admin.commissions")} hint={t("subs.addonsHint")} />
            <div className="space-y-3 p-4 pt-2">
              <Field label={t("admin.marketingCommission")} htmlFor="commission-marketing">
                <Input
                  id="commission-marketing"
                  type="number"
                  min={0}
                  max={100}
                  value={commissions.marketing}
                  onChange={(event) => setCommissions((prev) => ({ ...prev, marketing: Number(event.target.value) }))}
                />
              </Field>
              <Field label={t("admin.logisticsCommission")} htmlFor="commission-logistics">
                <Input
                  id="commission-logistics"
                  type="number"
                  min={0}
                  max={100}
                  value={commissions.logistics}
                  onChange={(event) => setCommissions((prev) => ({ ...prev, logistics: Number(event.target.value) }))}
                />
              </Field>
              <Button block onClick={savePlans}>{t("admin.save")}</Button>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "disputes" ? (
        <Card>
          <CardHeader title={t("admin.disputes")} action={<Badge tone="danger">{openDisputes.length}</Badge>} />
          {state.disputes.length === 0 ? (
            <p className="px-4 pb-5 pt-2 text-center text-xs text-muted dark:text-slate-400">{t("admin.noDisputes")}</p>
          ) : (
            <ul className="divide-y divide-line px-4 dark:divide-white/10">
              {state.disputes.map((dispute) => (
                <li key={dispute.id} className="flex flex-wrap items-start gap-2 py-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger dark:bg-danger/10">
                    <Gavel aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink dark:text-white">{dispute.target}</p>
                    <p className="mt-0.5 text-[0.65rem] text-muted dark:text-slate-400">{dispute.reason}</p>
                    <p className="mt-0.5 text-[0.6rem] text-muted dark:text-slate-500">
                      {dispute.reporter} · {relativeTime(dispute.createdAt, locale)}
                    </p>
                  </div>
                  <Badge tone={dispute.status === "resuelta" ? "success" : dispute.status === "en_revision" ? "warning" : "danger"} dot>
                    {t("admin.disputeStatus." + dispute.status)}
                  </Badge>
                  {dispute.status !== "resuelta" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        actions.resolveDispute(dispute.id);
                        toast({ title: t("admin.disputeResolved") });
                      }}
                    >
                      {t("admin.resolveDispute")}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {tab === "audit" ? (
        <Card className="overflow-hidden">
          <CardHeader title={t("admin.audit")} hint={t("admin.subtitle")} />
          <Table.Wrap className="mt-2">
            <Table.Table>
              <Table.Head>
                <tr>
                  <Table.Th>{t("admin.date")}</Table.Th>
                  <Table.Th>{t("admin.actor")}</Table.Th>
                  <Table.Th>{t("admin.action")}</Table.Th>
                  <Table.Th>{t("admin.target")}</Table.Th>
                </tr>
              </Table.Head>
              <Table.Body>
                {state.auditLogs.map((log) => (
                  <Table.Row key={log.id}>
                    <Table.Cell className="whitespace-nowrap text-[0.65rem] text-muted dark:text-slate-400">
                      {formatDate(log.at, locale)}
                    </Table.Cell>
                    <Table.Cell className="text-xs">{log.actor}</Table.Cell>
                    <Table.Cell className="text-xs font-medium">{log.action}</Table.Cell>
                    <Table.Cell className="text-[0.68rem] text-muted dark:text-slate-400">{log.target}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Table>
          </Table.Wrap>
        </Card>
      ) : null}

      {tab === "translations" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title={t("admin.quechuaStatus")} hint={t("admin.translationNote")} />
            <div className="space-y-3 p-4 pt-2">
              <Field label={t("admin.translations")} htmlFor="quechua-status">
                <Select
                  id="quechua-status"
                  value={quechuaStatus}
                  onChange={(event) => setQuechuaStatus(event.target.value as typeof quechuaStatus)}
                >
                  <option value="borrador">{t("admin.quechua.borrador")}</option>
                  <option value="en_revision">{t("admin.quechua.en_revision")}</option>
                  <option value="validado">{t("admin.quechua.validado")}</option>
                </Select>
              </Field>
              <Button
                onClick={() => {
                  actions.updateSettings({ quechuaReviewStatus: quechuaStatus });
                  toast({ title: t("admin.savedSettings"), description: t("admin.translationNote") });
                }}
              >
                {t("admin.save")}
              </Button>
              <InlineNotice tone="warning">{t("state.quechuaNotice")}</InlineNotice>
            </div>
          </Card>
          <Card>
            <CardHeader title={t("help.status")} />
            <ul className="space-y-2 p-4 pt-2">
              <li className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 dark:border-white/10">
                <span className="text-xs font-medium">Español</span>
                <Badge tone="success" dot>ES</Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 dark:border-white/10">
                <span className="text-xs font-medium">English</span>
                <Badge tone="info" dot>EN</Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 dark:border-white/10">
                <span className="text-xs font-medium">Quechua Cusco-Collao</span>
                <Badge tone="warning" dot>QU · {t("admin.quechua." + state.settings.quechuaReviewStatus)}</Badge>
              </li>
            </ul>
            <div className="border-t border-line p-3 dark:border-white/10">
              <InlineNotice tone="info">{t("state.quechuaNotice")}</InlineNotice>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "integrations" ? (
        <Card>
          <CardHeader title={t("admin.integrations")} hint={t("help.pendingValidation")} />
          <div className="space-y-4 p-4 pt-2">
            <Switch
              checked={whatsapp}
              onChange={setWhatsapp}
              label={t("admin.whatsappConnected")}
              description={t("comms.whatsappHint")}
            />
            <Field label={t("admin.satelliteMode")} htmlFor="satellite-mode">
              <Select
                id="satellite-mode"
                value={satellite}
                onChange={(event) => setSatellite(event.target.value as typeof satellite)}
              >
                <option value="no_iniciado">{t("admin.satellite.no_iniciado")}</option>
                <option value="pruebas">{t("admin.satellite.pruebas")}</option>
                <option value="validado">{t("admin.satellite.validado")}</option>
              </Select>
            </Field>
            <Field
              label={t("admin.alertWhatsapp")}
              htmlFor="alert-whatsapp"
              hint={t("admin.alertWhatsappHint")}
            >
              <Input
                id="alert-whatsapp"
                type="tel"
                placeholder="+51 9xx xxx xxx"
                value={alertWhatsapp}
                onChange={(event) => setAlertWhatsapp(event.target.value)}
              />
            </Field>
            <div className="rounded-xl border border-line p-3 text-xs dark:border-white/10">
              <p className="flex items-center gap-2 font-semibold text-ink dark:text-white">
                <CreditCard aria-hidden="true" className="h-4 w-4" />
                {t("help.payments")}
                <Badge tone="unverified">{t("subs.notConfigured")}</Badge>
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">{t("admin.paymentsInfo")}</p>
            </div>
            <div className="rounded-xl border border-line p-3 text-xs dark:border-white/10">
              <p className="flex items-center gap-2 font-semibold text-ink dark:text-white">
                <Plug aria-hidden="true" className="h-4 w-4" />
                {t("help.maplibre")}
                <Badge tone="success">
                  {process.env.NEXT_PUBLIC_MAP_STYLE_URL ? t("help.configured") : t("map.satelliteReferenceShort")}
                </Badge>
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">
                {t("map.satelliteReference")}
              </p>
            </div>
            <Button onClick={saveIntegrations}>{t("admin.saveIntegrations")}</Button>
          </div>
        </Card>
      ) : null}

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name ?? ""}
        description={selectedUser?.company}
        size="md"
        footer={
          selectedUser ? (
            <>
              <Button
                variant="danger"
                size="sm"
                disabled={selectedUser.id === session?.id}
                onClick={() => {
                  setDeleteUserTarget(selectedUser);
                  setSelectedUser(null);
                }}
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                {t("admin.deleteUser")}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => openManagedUser(selectedUser)}>
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                {t("admin.editUser")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedUser(null)}>
                {t("action.close")}
              </Button>
            </>
          ) : null
        }
      >
        {selectedUser ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={selectedUser.name} tone={selectedUser.avatarTone} size="lg" src={selectedUser.avatarUrl} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink dark:text-white">{selectedUser.name}</p>
                <p className="truncate text-xs text-muted dark:text-slate-400">{selectedUser.email}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selectedUser.roles.map((role) => (
                    <Badge key={role} tone="brand">{t("role." + role)}</Badge>
                  ))}
                </div>
              </div>
            </div>
            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("admin.plan")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{t(planNameKey(selectedUser.plan))}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("admin.status")}</dt>
                <dd><Badge tone={subscriptionTone(selectedUser.subscription)}>{t("subs." + selectedUser.subscription)}</Badge></dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("settings.phone")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{selectedUser.phone || "â€”"}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("settings.sector")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{t("sector." + selectedUser.sector)}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("settings.gps")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">
                  {selectedUser.gpsConsent ? t("settings.gpsOn") : t("settings.gpsOff")}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("admin.registered")}</dt>
                <dd className="font-medium text-ink dark:text-slate-100">{formatDate(selectedUser.createdAt, locale)}</dd>
              </div>
            </dl>
            <InlineNotice tone="info">{t("state.demoData")}</InlineNotice>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={managedOpen}
        onClose={() => setManagedOpen(false)}
        title={managedId ? t("admin.editUser") : t("admin.newUser")}
        description={managedId ? t("admin.emailReadonly") : t("admin.passwordTempHint")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setManagedOpen(false)}>{t("action.cancel")}</Button>
            <Button loading={managedSaving} onClick={saveManagedUser}>
              {managedId ? t("action.save") : t("admin.newUser")}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("auth.name")} htmlFor="managed-name" required>
              <Input
                id="managed-name"
                value={managedForm.name}
                onChange={(event) => setManagedForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </Field>
            <Field label={t("auth.email")} htmlFor="managed-email" required>
              <Input
                id="managed-email"
                type="email"
                value={managedForm.email}
                disabled={Boolean(managedId)}
                onChange={(event) => setManagedForm((prev) => ({ ...prev, email: event.target.value }))}
              />
            </Field>
            <Field label={t("auth.company")} htmlFor="managed-company">
              <Input
                id="managed-company"
                value={managedForm.company}
                onChange={(event) => setManagedForm((prev) => ({ ...prev, company: event.target.value }))}
              />
            </Field>
            <Field label={t("settings.sector")} htmlFor="managed-sector">
              <Select
                id="managed-sector"
                value={managedForm.sector}
                onChange={(event) =>
                  setManagedForm((prev) => ({ ...prev, sector: event.target.value as User["sector"] }))
                }
              >
                <option value="turismo">{t("sector.turismo")}</option>
                <option value="agroindustria">{t("sector.agroindustria")}</option>
                <option value="textil">{t("sector.textil")}</option>
              </Select>
            </Field>
            <Field label={t("admin.plan")} htmlFor="managed-plan">
              <Select
                id="managed-plan"
                value={managedForm.plan}
                onChange={(event) =>
                  setManagedForm((prev) => ({ ...prev, plan: event.target.value as PlanId }))
                }
              >
                <option value="normal">{t("subs.normal.name")}</option>
                <option value="premium">{t("subs.premium.name")}</option>
                <option value="plus">{t("subs.plus.name")}</option>
              </Select>
            </Field>
            {!managedId ? (
              <Field label={t("admin.passwordTemp")} htmlFor="managed-password" required hint={t("admin.passwordTempHint")}>
                <Input
                  id="managed-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={managedForm.password}
                  onChange={(event) => setManagedForm((prev) => ({ ...prev, password: event.target.value }))}
                />
              </Field>
            ) : null}
          </div>

          <fieldset>
            <legend className="mb-1.5 text-xs font-semibold text-ink dark:text-slate-200">{t("settings.roles")}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {ROLES.map((role) => {
                const checked = managedForm.roles.includes(role);
                return (
                  <label
                    key={role}
                    className={
                      "flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs " +
                      (checked
                        ? "border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10"
                        : "border-line dark:border-white/10")
                    }
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setManagedForm((prev) => ({
                          ...prev,
                          roles: checked
                            ? prev.roles.length > 1
                              ? prev.roles.filter((item) => item !== role)
                              : prev.roles
                            : [...prev.roles, role]
                        }))
                      }
                      className="h-4 w-4 rounded border-line accent-brand-700"
                    />
                    {t("role." + role)}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {managedError ? <InlineNotice tone="danger">{managedError}</InlineNotice> : null}
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        title={t("admin.deleteUser")}
        description={t("admin.deleteUserConfirm")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteUserTarget(null)}>{t("action.cancel")}</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!deleteUserTarget) return;
                actions.deleteManagedUser(deleteUserTarget.id);
                setDeleteUserTarget(null);
                toast({ title: t("admin.userDeleted"), tone: "warning" });
              }}
            >
              {t("admin.deleteUser")}
            </Button>
          </>
        }
      >
        <InlineNotice tone="danger">{deleteUserTarget?.email}</InlineNotice>
      </Modal>

      <div className="flex flex-wrap gap-2 text-[0.65rem] text-muted dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5"><SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />{t("admin.thresholdsHint")}</span>
        <span className="inline-flex items-center gap-1.5"><ScrollText aria-hidden="true" className="h-3.5 w-3.5" />{t("admin.audit")}</span>
        <span className="inline-flex items-center gap-1.5"><Languages aria-hidden="true" className="h-3.5 w-3.5" />{t("admin.quechuaStatus")}</span>
        <span className="inline-flex items-center gap-1.5"><TriangleAlert aria-hidden="true" className="h-3.5 w-3.5" />{t("state.demoNotice")}</span>
      </div>
    </div>
  );
}

