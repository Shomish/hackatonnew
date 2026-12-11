"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Camera,
  CheckCircle2,
  Download,
  KeyRound,
  Languages,
  MapPinOff,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Wifi
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Select,
  Switch
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { ROLE_ICONS, ROLE_ORDER } from "@/components/role-icons";
import { LOCALES, useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { downloadFile, formatDate, planNameKey } from "@/lib/utils";
import { compressAvatar } from "@/lib/media";
import type { Locale, Role, SectorId } from "@/lib/types";

export default function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const { state, actions } = useStore();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const router = useRouter();
  const session = state.session;

  const [form, setForm] = useState({
    name: "",
    company: "",
    phone: "",
    sector: "turismo" as SectorId,
    roles: [] as Role[]
  });
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordForm, setPasswordForm] = useState({ current: "", next: "" });
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    setForm({
      name: session.name,
      company: session.company,
      phone: session.phone,
      sector: session.sector,
      roles: session.roles
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  if (!session) return null;

  const isAdmin = session.roles.includes("admin");

  function toggleRole(role: Role) {
    if (role === "admin" && !isAdmin) return;
    setForm((prev) => {
      const has = prev.roles.includes(role);
      if (has && prev.roles.length === 1) {
        toast({ title: t("settings.rolesMin"), tone: "warning" });
        return prev;
      }
      return {
        ...prev,
        roles: has ? prev.roles.filter((item) => item !== role) : [...prev.roles, role]
      };
    });
  }

  function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.company.trim()) {
      toast({ title: t("state.invalid"), tone: "warning" });
      return;
    }
    const primary = form.roles[0] ?? "empresario";
    actions.updateProfile({
      name: form.name.trim(),
      company: form.company.trim(),
      phone: form.phone,
      sector: form.sector,
      roles: [primary, ...form.roles.slice(1).filter((role) => role !== primary)],
      locale
    });
    toast({ title: t("settings.profileSaved"), description: t("state.saved") });
  }

  function changeLocale(next: Locale) {
    setLocale(next);
    actions.updateProfile({ locale: next });
  }

  function exportData() {
    if (!session) return;
    const { passwordHash: _hash, passwordSalt: _salt, ...safeUser } = session;
    const json = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        note: "Datos de demostración de Ainyred. No representan información real.",
        user: safeUser,
        incidents: state.incidents,
        transportRequests: state.transportRequests,
        messages: state.messages,
        products: state.products,
        marketingRequests: state.marketingRequests,
        subscriptions: { plan: session.plan, status: session.subscription }
      },
      null,
      2
    );
    downloadFile("ainyred-datos-demo.json", json, "application/json");
    toast({ title: t("settings.exported") });
  }

  return (
    <div className="space-y-5">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={t("settings.profile")} hint={t("auth.roleHint")} />
          <form onSubmit={saveProfile} className="space-y-4 p-4 pt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("auth.name")} htmlFor="profile-name" required>
                <Input
                  id="profile-name"
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  required
                />
              </Field>
              <Field label={t("auth.email")} htmlFor="profile-email">
                <Input id="profile-email" value={session.email} readOnly disabled />
              </Field>
              <Field label={t("auth.company")} htmlFor="profile-company" required>
                <Input
                  id="profile-company"
                  value={form.company}
                  onChange={(event) => setForm((prev) => ({ ...prev, company: event.target.value }))}
                  required
                />
              </Field>
              <Field label={t("settings.phone")} htmlFor="profile-phone">
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                  placeholder="+51 9xx xxx xxx"
                />
              </Field>
              <Field label={t("settings.sector")} htmlFor="profile-sector" className="sm:col-span-2">
                <Select
                  id="profile-sector"
                  value={form.sector}
                  onChange={(event) => setForm((prev) => ({ ...prev, sector: event.target.value as SectorId }))}
                >
                  <option value="turismo">{t("sector.turismo")}</option>
                  <option value="agroindustria">{t("sector.agroindustria")}</option>
                  <option value="textil">{t("sector.textil")}</option>
                </Select>
              </Field>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-xs font-semibold text-ink dark:text-slate-200">
                {t("settings.roles")}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {ROLE_ORDER.map((role) => {
                  const Icon = ROLE_ICONS[role];
                  const checked = form.roles.includes(role);
                  const disabled = role === "admin" && !isAdmin;
                  return (
                    <label
                      key={role}
                      className={
                        "flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition " +
                        (checked
                          ? "border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10"
                          : "border-line hover:border-brand-300 dark:border-white/10") +
                        (disabled ? " cursor-not-allowed opacity-50" : "")
                      }
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRole(role)}
                        disabled={disabled}
                        className="mt-0.5 h-4 w-4 rounded border-line accent-brand-700"
                      />
                      <span className="flex min-w-0 items-start gap-2">
                        <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-300" />
                        <span>
                          <span className="block text-xs font-semibold text-ink dark:text-white">
                            {t("role." + role)}
                          </span>
                          <span className="mt-0.5 block text-[0.62rem] leading-snug text-muted dark:text-slate-400">
                            {t("role." + role + ".desc")}
                          </span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[0.65rem] text-muted dark:text-slate-400">{t("settings.rolesHint")}</p>
            </fieldset>

            <div className="flex justify-end">
              <Button type="submit" size="md">
                {t("settings.saveProfile")}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader title={t("settings.accountInfo")} hint={t("settings.account")} />
          <div className="space-y-3 p-4 pt-2">
            <div className="flex items-center gap-3">
              <Avatar name={session.name} tone={session.avatarTone} size="lg" src={session.avatarUrl} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink dark:text-white">{session.name}</p>
                <p className="truncate text-xs text-muted dark:text-slate-400">{session.email}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge tone={session.plan !== "normal" ? "premium" : "neutral"}>
                    {t(planNameKey(session.plan))}
                  </Badge>
                  <Badge tone={session.subscription === "activa" ? "success" : "info"}>
                    {t("subs." + session.subscription)}
                  </Badge>
                </div>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[0.65rem] font-semibold text-brand-700 hover:underline dark:text-brand-300">
                  <Camera aria-hidden="true" className="h-3.5 w-3.5" />
                  {photoBusy ? t("incidents.photoProcessing") : t("settings.changePhoto")}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={photoBusy}
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      setPhotoBusy(true);
                      try {
                        const compressed = await compressAvatar(file);
                        actions.updateProfile({ avatarUrl: compressed.dataUrl });
                        toast({ title: t("settings.photoSaved"), description: `${compressed.sizeKb} KB` });
                      } catch {
                        toast({ title: t("state.error"), tone: "error" });
                      } finally {
                        setPhotoBusy(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <dl className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-[0.68rem] dark:bg-white/5">
              <div className="flex justify-between gap-2">
                <dt className="text-muted dark:text-slate-400">{t("settings.company")}</dt>
                <dd className="text-right font-medium text-ink dark:text-slate-100">{session.company}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted dark:text-slate-400">{t("settings.sector")}</dt>
                <dd className="text-right font-medium text-ink dark:text-slate-100">{t("sector." + session.sector)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted dark:text-slate-400">{t("settings.created")}</dt>
                <dd className="text-right font-medium text-ink dark:text-slate-100">{formatDate(session.createdAt, locale)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted dark:text-slate-400">{t("settings.roles")}</dt>
                <dd className="text-right font-medium text-ink dark:text-slate-100">{session.roles.length}</dd>
              </div>
            </dl>
            <Button
              variant="secondary"
              size="sm"
              block
              onClick={() => {
                setPasswordError("");
                setPasswordForm({ current: "", next: "" });
                setPasswordOpen(true);
              }}
            >
              <KeyRound aria-hidden="true" className="h-3.5 w-3.5" />
              {t("settings.passwordChange")}
            </Button>
            <p className="text-[0.62rem] leading-relaxed text-muted dark:text-slate-400">
              {t("settings.sessionsHint")}
            </p>
            <InlineNotice tone="info">{t("state.demoData")}</InlineNotice>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("settings.preferences")} hint={t("settings.languageHint")} />
          <div className="space-y-4 p-4 pt-2">
            <fieldset>
              <legend className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink dark:text-slate-200">
                <Languages aria-hidden="true" className="h-4 w-4" />
                {t("settings.language")}
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {LOCALES.map((item) => {
                  const active = locale === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeLocale(item.id as Locale)}
                      aria-pressed={active}
                      className={
                        "rounded-xl border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 " +
                        (active
                          ? "border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10"
                          : "border-line hover:border-brand-300 dark:border-white/10")
                      }
                    >
                      <span className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-ink dark:text-white">{item.label}</span>
                        {active ? <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" /> : null}
                      </span>
                      <span className="mt-0.5 block text-[0.6rem] font-bold text-muted dark:text-slate-400">
                        {item.short}
                        {item.pending ? ` · ${t("footer.langNote")}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink dark:text-slate-200">
                <Monitor aria-hidden="true" className="h-4 w-4" />
                {t("settings.theme")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  aria-pressed={theme === "light"}
                  className={
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition " +
                    (theme === "light"
                      ? "border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-100"
                      : "border-line text-ink hover:border-brand-300 dark:border-white/10 dark:text-slate-200")
                  }
                >
                  <Sun aria-hidden="true" className="h-4 w-4" />
                  {t("settings.theme.light")}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  aria-pressed={theme === "dark"}
                  className={
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition " +
                    (theme === "dark"
                      ? "border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-100"
                      : "border-line text-ink hover:border-brand-300 dark:border-white/10 dark:text-slate-200")
                  }
                >
                  <Moon aria-hidden="true" className="h-4 w-4" />
                  {t("settings.theme.dark")}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <p className="text-xs font-semibold text-ink dark:text-slate-100">{t("settings.offlineData")}</p>
              <p className="mt-1 text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">
                {t("settings.offlineDataHint")}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => {
                  const online = typeof navigator === "undefined" ? true : navigator.onLine;
                  actions.setConnectivity(online ? "online" : "offline");
                  toast({ title: t("connectivity.label"), description: t("connectivity." + (online ? "online" : "offline")), tone: online ? "success" : "warning" });
                }}
              >
                <Wifi aria-hidden="true" className="h-3.5 w-3.5" />
                {t("settings.connTest")}
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title={t("settings.notifications")} hint={t("settings.notifDemo")} />
          <div className="space-y-4 p-4 pt-2">
            <Switch
              checked={session.emergencyNotifications}
              onChange={(checked) => actions.updateProfile({ emergencyNotifications: checked })}
              label={t("settings.emergency")}
              description={t("settings.emergencyHint")}
            />
            <Switch
              checked={emailNotif}
              onChange={(checked) => {
                setEmailNotif(checked);
                toast({ title: t("state.saved"), description: t("state.comingSoonHint"), tone: "info" });
              }}
              label={t("settings.notifEmail")}
            />
            <Switch
              checked={pushNotif}
              onChange={(checked) => {
                setPushNotif(checked);
                toast({ title: t("state.saved"), description: t("state.comingSoonHint"), tone: "info" });
              }}
              label={t("settings.notifPush")}
            />
            <InlineNotice tone="info">{t("settings.notifDemo")}</InlineNotice>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("settings.privacy")} hint={t("settings.privacyHint")} />
          <div className="space-y-4 p-4 pt-2">
            <div className="flex items-start justify-between gap-3 rounded-xl border border-line p-3 dark:border-white/10">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink dark:text-slate-100">
                  <MapPinOff aria-hidden="true" className="h-4 w-4" />
                  {t("settings.gps")}
                </p>
                <p className="mt-1 text-[0.64rem] leading-relaxed text-muted dark:text-slate-400">
                  {t("settings.gpsHint")}
                </p>
                <Badge tone={session.gpsConsent ? "success" : "unverified"} className="mt-1.5" dot>
                  {session.gpsConsent ? t("settings.gpsOn") : t("settings.gpsOff")}
                </Badge>
              </div>
              <Switch
                checked={session.gpsConsent}
                onChange={(checked) => {
                  actions.updateProfile({ gpsConsent: checked });
                  toast({
                    title: checked ? t("settings.gpsOn") : t("settings.gpsRevoke"),
                    description: t("settings.privacyHint"),
                    tone: checked ? "success" : "info"
                  });
                }}
                label={t("settings.gps")}
              />
            </div>

            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink dark:text-slate-100">
                <Download aria-hidden="true" className="h-4 w-4" />
                {t("settings.dataExport")}
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">{t("settings.exportHint")}</p>
              <Button variant="secondary" size="sm" className="mt-2" onClick={exportData}>
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                {t("settings.dataExport")}
              </Button>
            </div>

            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink dark:text-slate-100">
                <RefreshCw aria-hidden="true" className="h-4 w-4" />
                {t("settings.resetDemo")}
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">{t("settings.resetHint")}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => {
                  actions.restoreDemo();
                  toast({ title: t("settings.resetDone") });
                }}
              >
                {t("settings.resetDemo")}
              </Button>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/50 p-3 dark:border-danger/30 dark:bg-danger/10">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-danger">
                <Trash2 aria-hidden="true" className="h-4 w-4" />
                {t("settings.delete")}
              </p>
              <p className="mt-1 text-[0.65rem] leading-relaxed text-danger-ink/80 dark:text-red-200/80">
                {t("settings.deleteHint")} {t("settings.deleteNote")}
              </p>
              <Button variant="danger" size="sm" className="mt-2" onClick={() => setDeleteOpen(true)}>
                {t("settings.delete")}
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title={t("settings.about")} />
          <div className="space-y-3 p-4 pt-2 text-[0.68rem] text-muted dark:text-slate-300">
            <div className="flex items-center gap-2">
              <Building2 aria-hidden="true" className="h-4 w-4 text-brand-700 dark:text-brand-300" />
              <span className="font-semibold text-ink dark:text-white">Ainyred</span>
              <span>(ainyred)</span>
              <Badge tone="brand">v0.1.0</Badge>
            </div>
            <p>{t("app.tagline")}</p>
            <p>{t("help.version")}</p>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="neutral">Next.js</Badge>
              <Badge tone="neutral">Supabase (previsto)</Badge>
              <Badge tone="neutral">MapLibre</Badge>
              <Badge tone="neutral">i18next</Badge>
            </div>
            <InlineNotice tone="success">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                {t("help.pwa")}
              </span>
            </InlineNotice>
            <p className="text-[0.62rem] leading-relaxed">{t("state.demoNotice")}</p>
            <p className="text-[0.62rem] leading-relaxed">{t("settings.languageHint")}</p>
          </div>
        </Card>
      </div>

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title={t("settings.passwordTitle")}
        description={t("settings.passwordHint")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPasswordOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button
              loading={passwordSaving}
              onClick={async () => {
                setPasswordSaving(true);
                setPasswordError("");
                try {
                  const result = await actions.changePassword(
                    passwordForm.current,
                    passwordForm.next
                  );
                  if (!result.ok) {
                    setPasswordError(
                      result.error === "weak"
                        ? t("auth.passwordNewShort")
                        : result.error === "unsupported"
                          ? t("auth.passwordUnsupported")
                          : t("auth.passwordCurrentWrong")
                    );
                    return;
                  }
                  setPasswordOpen(false);
                  setPasswordForm({ current: "", next: "" });
                  toast({ title: t("settings.passwordSuccess") });
                } finally {
                  setPasswordSaving(false);
                }
              }}
            >
              {t("auth.changePassword")}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label={t("auth.currentPassword")} htmlFor="password-current" required>
            <Input
              id="password-current"
              type="password"
              autoComplete="current-password"
              value={passwordForm.current}
              onChange={(event) => setPasswordForm((prev) => ({ ...prev, current: event.target.value }))}
            />
          </Field>
          <Field
            label={t("auth.newPassword")}
            htmlFor="password-next"
            required
            error={passwordError}
            hint={t("auth.passwordNewShort")}
          >
            <Input
              id="password-next"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={passwordForm.next}
              onChange={(event) => setPasswordForm((prev) => ({ ...prev, next: event.target.value }))}
            />
          </Field>
          <InlineNotice tone="info">{t("settings.passwordHint")}</InlineNotice>
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t("settings.delete")}
        description={t("settings.deleteNote")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>{t("action.cancel")}</Button>
            <Button
              variant="danger"
              onClick={() => {
                actions.deleteAccount();
                setDeleteOpen(false);
                toast({ title: t("settings.deleted"), tone: "warning" });
                router.replace("/login");
              }}
            >
              {t("settings.delete")}
            </Button>
          </>
        }
      >
        <InlineNotice tone="danger">{t("settings.deleteConfirm")}</InlineNotice>
      </Modal>
    </div>
  );
}
