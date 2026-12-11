"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Mountain,
  Phone,
  Shirt,
  Wheat
} from "lucide-react";
import { AuthAside } from "@/components/auth/auth-aside";
import { LanguageSelector } from "@/components/language-selector";
import { LogoMark } from "@/components/brand/logo";
import { ROLE_ICONS, ROLE_ORDER } from "@/components/role-icons";
import {
  Badge,
  Button,
  Field,
  InlineNotice,
  Input,
  Modal,
  Progress,
  Tabs
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { LOCALES, useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Locale, Role, SectorId } from "@/lib/types";

const SECTOR_ICONS = { turismo: Mountain, agroindustria: Wheat, textil: Shirt };

export default function RegisterPage() {
  const { t, locale, setLocale } = useI18n();
  const { actions } = useStore();
  const { toast } = useToast();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    company: "",
    sector: "turismo" as SectorId,
    role: "empresario" as Role
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function validateStep(current: number) {
    const next: Record<string, string> = {};
    if (current === 1) {
      if (form.name.trim().length < 3) next.name = t("auth.nameShort");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = t("auth.emailInvalid");
      if (form.password.length < 6) next.password = t("auth.passwordShort");
    }
    if (current === 2) {
      if (form.company.trim().length < 2) next.company = t("auth.companyShort");
    }
    if (current === 3 && !accepted) next.terms = t("auth.termsRequired");
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function goNext(event: FormEvent) {
    event.preventDefault();
    if (mode === "phone" && step === 1) {
      setFormError(t("auth.phoneDemo"));
      return;
    }
    if (!validateStep(step)) return;
    setFormError(null);
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setLoading(true);
    try {
      const result = await actions.register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        company: form.company,
        sector: form.sector,
        role: form.role,
        locale,
        acceptedTerms: accepted
      });
      if (!result.ok) {
        if (result.error === "exists") setFormError(t("auth.emailExists"));
        else setFormError(t("state.invalid"));
        return;
      }
      toast({
        title: t("auth.register"),
        description: t("dashboard.greeting", { name: form.name })
      });
      router.push("/app");
    } catch {
      setFormError(t("state.error"));
    } finally {
      setLoading(false);
    }
  }

  const steps = [t("auth.step1"), t("auth.step2"), t("auth.step3")];

  return (
    <main className="grid min-h-dvh lg:grid-cols-[0.9fr_1.1fr]">
      <AuthAside />

      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between gap-3">
          <Link href="/login" className="inline-flex items-center gap-2 lg:hidden" aria-label="Ainyred">
            <LogoMark size={36} />
            <span className="text-sm font-bold text-ink dark:text-white">Ainyred</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <LanguageSelector />
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl flex-1 py-8 lg:py-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">
                {t("auth.register")}
              </h1>
              <p className="mt-1 text-sm text-muted dark:text-slate-400">{t("auth.registerHint")}</p>
            </div>
            <Badge tone="brand">
              {t("auth.step", { current: step, total: 3 })}
            </Badge>
          </div>

          <div className="mt-5">
            <Progress value={(step / 3) * 100} label={t("auth.register")} />
            <ol className="mt-3 flex items-center justify-between gap-1 text-[0.66rem] font-medium">
              {steps.map((label, index) => {
                const number = index + 1;
                return (
                  <li
                    key={label}
                    aria-current={number === step ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-1.5",
                      number === step
                        ? "text-brand-800 dark:text-brand-200"
                        : number < step
                          ? "text-success"
                          : "text-muted dark:text-slate-500"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full text-[0.62rem] font-bold",
                        number === step
                          ? "bg-brand-700 text-white"
                          : number < step
                            ? "bg-success text-white"
                            : "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {number < step ? <Check aria-hidden="true" className="h-3 w-3" /> : number}
                    </span>
                    <span className="hidden sm:inline">{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <form onSubmit={goNext} className="mt-6 space-y-4" noValidate>
            {step === 1 ? (
              <>
                <Field label={t("auth.name")} htmlFor="name" required error={errors.name}>
                  <Input
                    id="name"
                    autoComplete="name"
                    placeholder="María Quispe"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    required
                  />
                </Field>

                <Tabs
                  className="w-full"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: "email", label: t("auth.useEmail") },
                    { value: "phone", label: t("auth.usePhone") }
                  ]}
                />

                {mode === "email" ? (
                  <Field label={t("auth.email")} htmlFor="reg-email" required error={errors.email}>
                    <div className="relative">
                      <Mail aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        placeholder="nombre@empresa.pe"
                        className="pl-9"
                        value={form.email}
                        onChange={(event) => update("email", event.target.value)}
                        required
                      />
                    </div>
                  </Field>
                ) : (
                  <>
                    <InlineNotice tone="warning">{t("auth.phoneDemo")}</InlineNotice>
                    <Field label={t("auth.phone")} htmlFor="reg-phone" hint={t("auth.optional")}>
                      <div className="relative">
                        <Phone aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="reg-phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+51 9xx xxx xxx"
                          className="pl-9"
                          value={form.phone}
                          onChange={(event) => update("phone", event.target.value)}
                        />
                      </div>
                    </Field>
                  </>
                )}

                <Field
                  label={t("auth.password")}
                  htmlFor="reg-password"
                  required
                  error={errors.password}
                  hint={t("auth.demoPasswordHint")}
                >
                  <div className="relative">
                    <Lock aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="pl-9 pr-10"
                      value={form.password}
                      onChange={(event) => update("password", event.target.value)}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                    >
                      {showPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <Field
                  label={t("auth.company")}
                  htmlFor="company"
                  required
                  error={errors.company}
                >
                  <Input
                    id="company"
                    autoComplete="organization"
                    placeholder="Textiles Qosqo"
                    value={form.company}
                    onChange={(event) => update("company", event.target.value)}
                    required
                  />
                </Field>

                <fieldset>
                  <legend className="mb-1.5 text-xs font-semibold text-ink dark:text-slate-200">
                    {t("auth.sector")}
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(["turismo", "agroindustria", "textil"] as SectorId[]).map((sector) => {
                      const Icon = SECTOR_ICONS[sector];
                      const selected = form.sector === sector;
                      return (
                        <button
                          key={sector}
                          type="button"
                          onClick={() => update("sector", sector)}
                          aria-pressed={selected}
                          className={cn(
                            "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                            selected
                              ? "border-brand-600 bg-brand-50 text-brand-900 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-100"
                              : "border-line bg-white text-ink hover:border-brand-300 dark:border-white/10 dark:bg-navy-900 dark:text-slate-200"
                          )}
                        >
                          <Icon aria-hidden="true" className="h-5 w-5" />
                          {t("sector." + sector)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-1.5 text-xs font-semibold text-ink dark:text-slate-200">
                    {t("auth.role")}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ROLE_ORDER.filter((role) => role !== "admin").map((role) => {
                      const Icon = ROLE_ICONS[role];
                      const selected = form.role === role;
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => update("role", role)}
                          aria-pressed={selected}
                          className={cn(
                            "flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                            selected
                              ? "border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/15"
                              : "border-line bg-white hover:border-brand-300 dark:border-white/10 dark:bg-navy-900"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                              selected
                                ? "bg-brand-700 text-white"
                                : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                            )}
                          >
                            <Icon aria-hidden="true" className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold text-ink dark:text-white">
                              {t("role." + role)}
                            </span>
                            <span className="mt-0.5 block text-[0.65rem] leading-snug text-muted dark:text-slate-400">
                              {t("role." + role + ".desc")}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[0.68rem] text-muted dark:text-slate-400">{t("auth.roleHint")}</p>
                </fieldset>
              </>
            ) : null}

            {step === 3 ? (
              <>
                <fieldset>
                  <legend className="mb-1.5 text-xs font-semibold text-ink dark:text-slate-200">
                    {t("auth.language")}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {LOCALES.map((item) => {
                      const selected = locale === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLocale(item.id as Locale)}
                          aria-pressed={selected}
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                            selected
                              ? "border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/15"
                              : "border-line bg-white hover:border-brand-300 dark:border-white/10 dark:bg-navy-900"
                          )}
                        >
                          <span className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold text-ink dark:text-white">{item.label}</span>
                            <span className="text-[0.6rem] font-bold uppercase text-muted dark:text-slate-400">{item.short}</span>
                          </span>
                          {item.pending ? (
                            <span className="mt-1 flex items-center gap-1 text-[0.6rem] text-warning-ink dark:text-amber-300">
                              {t("state.quechuaNotice")}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="rounded-xl border border-line bg-slate-50 p-3.5 text-xs dark:border-white/10 dark:bg-white/5">
                  <p className="font-semibold text-ink dark:text-white">{t("auth.review")}</p>
                  <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    <div className="flex justify-between gap-2 sm:block">
                      <dt className="text-muted dark:text-slate-400">{t("auth.name")}</dt>
                      <dd className="font-medium text-ink dark:text-slate-200">{form.name || "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-2 sm:block">
                      <dt className="text-muted dark:text-slate-400">{t("auth.email")}</dt>
                      <dd className="truncate font-medium text-ink dark:text-slate-200">{form.email || "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-2 sm:block">
                      <dt className="text-muted dark:text-slate-400">{t("auth.company")}</dt>
                      <dd className="font-medium text-ink dark:text-slate-200">{form.company || "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-2 sm:block">
                      <dt className="text-muted dark:text-slate-400">{t("auth.role")}</dt>
                      <dd className="font-medium text-ink dark:text-slate-200">{t("role." + form.role)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-line p-3 dark:border-white/10">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-ink dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(event) => {
                        setAccepted(event.target.checked);
                        setErrors((prev) => ({ ...prev, terms: "" }));
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-brand-700"
                      aria-invalid={Boolean(errors.terms)}
                    />
                    <span>
                      {t("auth.terms")}{" "}
                      <button
                        type="button"
                        onClick={() => setTermsOpen(true)}
                        className="font-semibold text-brand-700 underline-offset-2 hover:underline dark:text-brand-300"
                      >
                        {t("action.learnMore")}
                      </button>
                    </span>
                  </label>
                  {errors.terms ? (
                    <p className="mt-1.5 text-[0.7rem] font-medium text-danger">{errors.terms}</p>
                  ) : (
                    <p className="mt-1.5 text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">
                      {t("auth.termsHint")}
                    </p>
                  )}
                </div>
              </>
            ) : null}

            {formError ? <InlineNotice tone="danger">{formError}</InlineNotice> : null}

            <div className="flex items-center justify-between gap-2 pt-1">
              {step > 1 ? (
                <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  {t("action.back")}
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" size="lg" loading={loading}>
                {step < 3 ? t("action.continue") : t("auth.register")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <p className="mt-5 text-center text-xs text-muted dark:text-slate-400">
            {t("auth.haveAccount")}{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
              {t("auth.login")}
            </Link>
          </p>
        </div>

        <footer className="mx-auto w-full max-w-xl border-t border-line pt-4 text-center text-[0.65rem] leading-relaxed text-muted dark:border-white/10 dark:text-slate-500">
          <p>{t("state.demoNotice")}</p>
        </footer>
      </section>

      <Modal
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        title={t("auth.termsTitle")}
        footer={
          <Button
            onClick={() => {
              setAccepted(true);
              setErrors((prev) => ({ ...prev, terms: "" }));
              setTermsOpen(false);
            }}
          >
            {t("auth.accept")}
          </Button>
        }
      >
        <div className="space-y-4 text-sm leading-relaxed text-muted dark:text-slate-300">
          <p>{t("auth.termsBody")}</p>
          <div>
            <h3 className="font-semibold text-ink dark:text-white">{t("auth.privacyTitle")}</h3>
            <p className="mt-1">{t("auth.privacyBody")}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5">
            <p className="font-semibold text-ink dark:text-white">{t("state.demoData")}</p>
            <p className="mt-1">{t("state.demoNotice")}</p>
          </div>
        </div>
      </Modal>
    </main>
  );
}
