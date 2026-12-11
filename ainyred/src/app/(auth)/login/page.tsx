"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck
} from "lucide-react";
import { AuthAside } from "@/components/auth/auth-aside";
import { LanguageSelector } from "@/components/language-selector";
import { LogoMark } from "@/components/brand/logo";
import { ROLE_ICONS, DEMO_ROLE_META } from "@/components/role-icons";
import {
  Button,
  Field,
  InlineNotice,
  Input,
  Tabs
} from "@/components/ui";
import { DemoBadge } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { DEMO_PASSWORD } from "@/lib/auth";

type LoginMode = "email" | "phone";

export default function LoginPage() {
  const { t } = useI18n();
  const { actions, state, hydrated } = useStore();
  const { toast } = useToast();
  const router = useRouter();

  const [mode, setMode] = useState<LoginMode>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hydrated && state.session) {
      router.replace("/app");
    }
  }, [hydrated, state.session, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (mode === "phone") {
      setError(t("auth.phoneUnavailable"));
      return;
    }

    setLoading(true);
    try {
      const result = await actions.login(email, password);
      if (!result.ok) {
        setError(t("auth.invalidCredentials"));
        return;
      }
      toast({
        title: t("auth.title"),
        description: t("dashboard.greeting", { name: result.user?.name ?? "" }),
        tone: "success"
      });
      router.push("/app");
    } catch {
      setError(t("state.error"));
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(account: (typeof DEMO_ROLE_META)[number]) {
    setMode("email");
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setShowPassword(false);
    setError(null);
    toast({
      title: t("auth.demoAccounts"),
      description: `${account.email} · ${DEMO_PASSWORD}`,
      tone: "info"
    });
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <AuthAside />

      <section className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between gap-3">
          <Link href="/login" className="inline-flex items-center gap-2 lg:hidden" aria-label="Ainyred">
            <LogoMark size={36} />
            <span className="text-sm font-bold text-ink dark:text-white">Ainyred</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <DemoBadge />
            <LanguageSelector />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">
              {t("auth.title")}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted dark:text-slate-400">
              {t("auth.loginHint")}
            </p>
          </div>

          <Tabs
            className="mt-6 w-full"
            value={mode}
            onChange={setMode}
            options={[
              { value: "email", label: t("auth.useEmail") },
              { value: "phone", label: t("auth.usePhone") }
            ]}
          />

          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            {mode === "email" ? (
              <Field label={t("auth.email")} htmlFor="email" required>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@empresa.pe"
                    className="pl-9"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    aria-invalid={Boolean(error)}
                  />
                </div>
              </Field>
            ) : (
              <Field label={t("auth.phone")} htmlFor="phone" hint={t("auth.phoneUnavailable")}>
                <div className="relative">
                  <Phone
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+51 9xx xxx xxx"
                    className="pl-9"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </div>
              </Field>
            )}

            <Field label={t("auth.password")} htmlFor="password" required>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-9 pr-10"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={6}
                  aria-invalid={Boolean(error)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </Field>

            {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted dark:text-slate-400">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-line text-brand-700 accent-brand-700"
                  defaultChecked
                />
                {t("auth.remember")}
              </label>
              <Link
                href="/recuperar"
                className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                {t("auth.forgot")}
              </Link>
            </div>

            <Button type="submit" size="lg" block loading={loading}>
              {t("auth.login")}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-muted dark:text-slate-400">
            {t("auth.noAccount")}{" "}
            <Link href="/registro" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
              {t("auth.register")}
            </Link>
          </p>

          <div className="mt-7 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-500/30 dark:bg-brand-500/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink dark:text-slate-100">
                {t("auth.demoAccounts")}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[0.62rem] font-medium text-brand-800 dark:bg-white/10 dark:text-brand-100">
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                PBKDF2 · sesión con token
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {DEMO_ROLE_META.map((item) => {
                const Icon = ROLE_ICONS[item.role];
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => fillDemo(item)}
                    className="group flex items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-2 text-left transition hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-white/10 dark:bg-navy-900 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/10"
                    title={`${t("auth.demoAs", { role: t("role." + item.role) })} · ${item.email}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.68rem] font-semibold leading-tight text-ink dark:text-white">
                        {t("role." + item.role)}
                      </span>
                      <span className="mt-0.5 block truncate text-[0.58rem] text-muted dark:text-slate-400">
                        {item.email}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">
              {t("auth.demoPasswordHint")} <strong>{DEMO_PASSWORD}</strong>
            </p>
          </div>
        </div>

        <footer className="mx-auto w-full max-w-md border-t border-line pt-4 text-center text-[0.65rem] leading-relaxed text-muted dark:border-white/10 dark:text-slate-500">
          <p>{t("state.demoNotice")}</p>
          <p className="mt-1">{t("state.quechuaNotice")}</p>
        </footer>
      </section>
    </main>
  );
}
