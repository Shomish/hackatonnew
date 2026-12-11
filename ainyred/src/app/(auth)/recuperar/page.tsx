"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { AuthAside } from "@/components/auth/auth-aside";
import { LanguageSelector } from "@/components/language-selector";
import { LogoMark } from "@/components/brand/logo";
import { Button, Field, InlineNotice, Input } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

export default function RecoverPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("auth.emailInvalid"));
      return;
    }
    setError("");
    setSent(true);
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
          <div className="ml-auto">
            <LanguageSelector />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
            <MailCheck aria-hidden="true" className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">
            {t("auth.recover")}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted dark:text-slate-400">
            {t("auth.recoverHint")}
          </p>

          {sent ? (
            <div className="mt-6 space-y-4">
              <InlineNotice tone="success" title={t("state.success")}>
                {t("auth.recoverSent")}
              </InlineNotice>
              <InlineNotice tone="info">{t("state.comingSoonHint")}</InlineNotice>
              <Button variant="secondary" block onClick={() => setSent(false)}>
                {t("action.retry")}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Field label={t("auth.email")} htmlFor="recover-email" required error={error}>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="recover-email"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@empresa.pe"
                    className="pl-9"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    required
                  />
                </div>
              </Field>
              <Button type="submit" size="lg" block>
                {t("auth.recover")}
              </Button>
              <InlineNotice tone="info">{t("state.comingSoonHint")}</InlineNotice>
            </form>
          )}

          <Link
            href="/login"
            className="mt-6 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            {t("auth.backToLogin")}
          </Link>
        </div>

        <footer className="mx-auto w-full max-w-md border-t border-line pt-4 text-center text-[0.65rem] leading-relaxed text-muted dark:border-white/10 dark:text-slate-500">
          <p>{t("state.demoNotice")}</p>
        </footer>
      </section>
    </main>
  );
}
