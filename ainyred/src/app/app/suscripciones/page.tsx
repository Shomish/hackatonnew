"use client";

import { useState } from "react";
import {
  CalendarClock,
  Check,
  CreditCard,
  Crown,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DemoBadge,
  EmptyState,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { subscriptionTone } from "@/lib/labels";
import { formatDate, formatPEN, planNameKey } from "@/lib/utils";
import type { PaymentMethod, PlanId } from "@/lib/types";

const METHOD_META: {
  id: PaymentMethod;
  short: string;
  color: string;
  kind: "wallet" | "bank" | "gateway" | "card";
}[] = [
  { id: "yape", short: "yape", color: "bg-[#6D28D9]", kind: "wallet" },
  { id: "plin", short: "plin", color: "bg-[#0EA5E9]", kind: "wallet" },
  { id: "interbank", short: "I", color: "bg-[#0F9D58]", kind: "bank" },
  { id: "bcp", short: "BCP", color: "bg-[#F97316]", kind: "bank" },
  { id: "bbva", short: "BBVA", color: "bg-[#1D4ED8]", kind: "bank" },
  { id: "scotiabank", short: "S", color: "bg-[#DC2626]", kind: "bank" },
  { id: "mercadopago", short: "MP", color: "bg-[#0EA5E9]", kind: "gateway" },
  { id: "culqi", short: "C", color: "bg-[#7C3AED]", kind: "gateway" },
  { id: "card", short: "VISA", color: "bg-slate-900", kind: "card" }
];

function PaymentLogo({ method, size = "md" }: { method: PaymentMethod; size?: "sm" | "md" }) {
  const meta = METHOD_META.find((item) => item.id === method) ?? METHOD_META[0];
  return (
    <span
      className={
        (size === "sm" ? "h-7 min-w-9 px-1 text-[0.55rem]" : "h-10 min-w-12 px-1.5 text-[0.65rem]") +
        ` inline-flex items-center justify-center rounded-lg font-extrabold tracking-tight text-white ${meta.color}`
      }
      aria-hidden="true"
    >
      {meta.short}
    </span>
  );
}

function DemoQr() {
  const matrix = [
    "11111110101",
    "10000010110",
    "10111010011",
    "10111010101",
    "10111010010",
    "10000010101",
    "11111110110",
    "00101000101",
    "11010111010",
    "01101001101",
    "10110110111"
  ];
  return (
    <svg viewBox="0 0 11 11" role="img" aria-label="QR de demostración" className="h-32 w-32 rounded-lg bg-white p-2">
      {matrix.map((row, y) =>
        row.split("").map((cell, x) =>
          cell === "1" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0A2A5E" /> : null
        )
      )}
    </svg>
  );
}

export default function SubscriptionsPage() {
  const { t, locale } = useI18n();
  const { state, actions, isPremium, isPlus } = useStore();
  const { toast } = useToast();
  const session = state.session;

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("plus");
  const [method, setMethod] = useState<PaymentMethod>("yape");
  const [phone, setPhone] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);

  if (!session) return null;

  const plans = [...state.settings.plans].sort(
    (a, b) => ["normal", "premium", "plus"].indexOf(a.id) - ["normal", "premium", "plus"].indexOf(b.id)
  );
  const selected = plans.find((plan) => plan.id === selectedPlan) ?? plans[0];
  const currentPlanName = t(planNameKey(session.plan));
  const renewDate = formatDate(new Date(Date.now() + 86400000 * 30), locale === "en" ? "en-PE" : "es-PE");
  const myPayments = state.payments.filter((payment) => payment.userId === session.id);
  const methodMeta = METHOD_META.find((item) => item.id === method) ?? METHOD_META[0];

  const featuresFor = (plan: PlanId) => {
    if (plan === "plus") {
      return [
        t("subs.plusFeature1"),
        t("subs.plusFeature2"),
        t("subs.plusFeature3"),
        t("subs.plusFeature4"),
        t("subs.plusFeature5"),
        t("subs.plusFeature6")
      ];
    }
    if (plan === "premium") {
      return [
        t("subs.premiumFeature1"),
        t("subs.premiumFeature2"),
        t("subs.premiumFeature3"),
        t("subs.premiumFeature4"),
        t("subs.premiumFeature5")
      ];
    }
    return [
      t("subs.freeFeature1"),
      t("subs.freeFeature2"),
      t("subs.freeFeature3"),
      t("subs.freeFeature4"),
      t("subs.freeFeature5")
    ];
  };

  function choosePlan(plan: PlanId) {
    if (plan === session?.plan) return;
    if (plan === "normal") {
      actions.changePlan("normal");
      toast({ title: t("subs.freeActivated"), tone: "info" });
      return;
    }
    setSelectedPlan(plan);
    setMethod(plan === "plus" ? "yape" : "card");
    setPhone("");
    setCardNumber("");
    setCardName("");
    setExpiry("");
    setCvv("");
    setError("");
    setCheckoutOpen(true);
  }

  function pay() {
    const amount = selected?.price ?? 0;
    const cleanPhone = phone.replace(/\D/g, "").slice(-9);
    const cleanCard = cardNumber.replace(/\D/g, "");
    if (methodMeta.kind === "wallet" && !/^9\d{8}$/.test(cleanPhone)) {
      setError(t("pay.invalidPhone"));
      return;
    }
    if (methodMeta.kind === "card" && (cleanCard.length < 12 || cvv.length < 3 || !cardName.trim())) {
      setError(t("pay.invalidCard"));
      return;
    }
    setError("");
    setProcessing(true);
    const reference = `${method.toUpperCase()}-${Date.now().toString().slice(-6)}`;
    window.setTimeout(() => {
      actions.recordPayment({
        plan: selectedPlan,
        method,
        amount,
        reference
      });
      setProcessing(false);
      setCheckoutOpen(false);
      toast({
        title: t("pay.success", { plan: t(planNameKey(selectedPlan)) }),
        description: `${t("pay.reference")}: ${reference} · ${t("pay.demoNote")}`,
        tone: "success"
      });
    }, 750);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("subs.title")}
        subtitle={t("subs.subtitle")}
        actions={<DemoBadge />}
      />

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white">
            {isPlus ? <Crown aria-hidden="true" className="h-6 w-6 text-premium" /> : isPremium ? <Sparkles aria-hidden="true" className="h-6 w-6" /> : <Wallet aria-hidden="true" className="h-6 w-6" />}
          </span>
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted dark:text-slate-400">
              {t("subs.currentPlan")}
            </p>
            <p className="text-lg font-bold text-ink dark:text-white">{currentPlanName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge tone={subscriptionTone(session.subscription)} dot>
                {t("subs." + session.subscription)}
              </Badge>
              <span className="text-[0.65rem] text-muted dark:text-slate-400">
                {session.plan === "normal" ? t("subs.free") : t("subs.renews", { date: renewDate })}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {session.plan !== "plus" ? (
            <Button size="sm" onClick={() => choosePlan("plus")}>
              <Crown aria-hidden="true" className="h-3.5 w-3.5" />
              {t("lic.upgrade")}
            </Button>
          ) : null}
          {isPremium ? (
            <Button variant="secondary" size="sm" onClick={() => choosePlan("normal")}>
              {t("subs.downgrade")}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              actions.updateProfile({ subscription: "cancelada" });
              toast({ title: t("subs.renewalCancelled"), tone: "info" });
            }}
          >
            {t("subs.cancelPlan")}
          </Button>
        </div>
      </Card>

      {session.subscription === "prueba" ? (
        <InlineNotice tone="info">{t("subs.trialNote")}</InlineNotice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => {
          const current = plan.id === session.plan;
          const isPlusPlan = plan.id === "plus";
          const isPremiumPlan = plan.id === "premium";
          const features = featuresFor(plan.id);
          return (
            <Card
              key={plan.id}
              className={
                "relative flex flex-col p-5 " +
                (isPlusPlan
                  ? "border-cyan-400/60 shadow-[0_18px_45px_-24px_rgba(6,182,212,.55)]"
                  : isPremiumPlan
                    ? "border-premium/30"
                    : "")
              }
            >
              {isPlusPlan ? (
                <span className="absolute right-4 top-4 flex gap-1">
                  <Badge tone="premium">{t("subs.popular")}</Badge>
                  <Badge tone="info">{t("lic.planBadge")}</Badge>
                </span>
              ) : null}
              <div className="flex items-center gap-2">
                {isPlusPlan ? (
                  <Crown aria-hidden="true" className="h-5 w-5 text-premium" />
                ) : isPremiumPlan ? (
                  <Sparkles aria-hidden="true" className="h-5 w-5 text-premium" />
                ) : (
                  <Wallet aria-hidden="true" className="h-5 w-5 text-brand-600" />
                )}
                <h2 className="text-base font-bold text-ink dark:text-white">{t(planNameKey(plan.id))}</h2>
              </div>
              <p className="mt-1 text-xs text-muted dark:text-slate-400">
                {isPlusPlan
                  ? t("subs.plus.tagline")
                  : isPremiumPlan
                    ? t("subs.premium.tagline")
                    : t("subs.normal.tagline")}
              </p>

              <p className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold tabular-nums text-ink dark:text-white">
                  {plan.price === 0 ? t("subs.free") : formatPEN(plan.price)}
                </span>
                {plan.price > 0 ? (
                  <span className="text-xs text-muted dark:text-slate-400">{t("subs.period")}</span>
                ) : null}
              </p>

              <ul className="mt-4 flex-1 space-y-2">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs text-muted dark:text-slate-300">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success dark:bg-success/15 dark:text-emerald-300">
                      <Check aria-hidden="true" className="h-2.5 w-2.5" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-5">
                {current ? (
                  <Button variant="secondary" block disabled>
                    {t("subs.current")}
                  </Button>
                ) : (
                  <Button
                    variant={isPlusPlan ? "premium" : isPremiumPlan ? "secondary" : "secondary"}
                    block
                    onClick={() => choosePlan(plan.id)}
                  >
                    {isPlusPlan ? t("lic.upgrade") : t("subs.choose")}
                  </Button>
                )}
              </div>
              {isPlusPlan ? (
                <p className="mt-2 text-center text-[0.6rem] font-medium text-cyan-700 dark:text-cyan-300">
                  {t("pay.plusIncludes")}
                </p>
              ) : (
                <p className="mt-2 text-center text-[0.6rem] text-muted dark:text-slate-500">
                  {t("subs.alertsFree")}
                </p>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-ink dark:text-white">{t("pay.method")}</p>
            <p className="text-[0.65rem] text-muted dark:text-slate-400">{t("pay.secure")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {METHOD_META.map((item) => (
              <div key={item.id} className="flex items-center gap-1" title={t(`pay.method.${item.id}`)}>
                <PaymentLogo method={item.id} size="sm" />
                <span className="sr-only">{t(`pay.method.${item.id}`)}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t("pay.history")} hint={t("pay.demoNote")} />
          {myPayments.length === 0 ? (
            <div className="p-4 pt-2">
              <EmptyState
                icon={<CreditCard aria-hidden="true" className="h-5 w-5" />}
                title={t("pay.noPayments")}
                hint={t("subs.gatewayPending")}
              />
            </div>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="border-y border-line bg-slate-50/70 text-[0.62rem] uppercase tracking-wide text-muted dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("pay.date")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("admin.plan")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("pay.methodLabel")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("pay.amount")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("pay.reference")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line dark:divide-white/10">
                  {myPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="px-4 py-2.5 text-ink dark:text-slate-200">
                        {formatDate(payment.createdAt, locale)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone="premium">{t(planNameKey(payment.plan))}</Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-1.5 text-muted dark:text-slate-400">
                          <PaymentLogo method={payment.method} size="sm" />
                          {t(`pay.method.${payment.method}`)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-ink dark:text-slate-100">
                        {formatPEN(payment.amount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="text-[0.65rem] text-muted dark:text-slate-400">{payment.reference}</span>
                        <DemoBadge label={t("pay.demoBadge")} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-line p-3 dark:border-white/10">
            <InlineNotice tone="warning">{t("pay.demoNote")}</InlineNotice>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t("subs.paymentMethod")} hint={t("subs.noCard")} />
            <div className="space-y-3 p-4 pt-2">
              <div className="flex flex-wrap gap-1.5">
                {METHOD_META.map((item) => (
                  <span key={item.id} className="flex items-center gap-1 rounded-lg border border-line px-1.5 py-1 dark:border-white/10">
                    <PaymentLogo method={item.id} size="sm" />
                    <span className="text-[0.58rem] font-medium text-muted dark:text-slate-400">
                      {t(`pay.method.${item.id}`)}
                    </span>
                  </span>
                ))}
              </div>
              <p className="text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">{t("subs.paymentHint")}</p>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("subs.addons")} hint={t("subs.addonsHint")} />
            <div className="space-y-2 p-4 pt-2 text-xs text-muted dark:text-slate-300">
              <p>{t("subs.advertising")}</p>
              <p>{t("subs.institutional")}</p>
              <p className="rounded-lg bg-slate-50 p-2 text-[0.65rem] dark:bg-white/5">
                {t("subs.commissionInfo", {
                  marketing: state.settings.commissionMarketing,
                  logistics: state.settings.commissionLogistics
                })}
              </p>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[0.65rem] text-muted dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5"><ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />{t("pay.secure")}</span>
        <span className="inline-flex items-center gap-1.5"><CalendarClock aria-hidden="true" className="h-3.5 w-3.5" />{t("subs.alertsFree")}</span>
        <span className="inline-flex items-center gap-1.5"><Lock aria-hidden="true" className="h-3.5 w-3.5" />{t("subs.noCard")}</span>
      </div>

      <Modal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={t("pay.title")}
        description={`${t(planNameKey(selectedPlan))} · ${formatPEN(selected?.price ?? 0)} ${t("subs.period")}`}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCheckoutOpen(false)}>{t("action.cancel")}</Button>
            <Button loading={processing} onClick={pay}>
              {processing ? t("pay.processing") : t("pay.confirm", { amount: formatPEN(selected?.price ?? 0) })}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 dark:border-cyan-400/20 dark:bg-cyan-400/10">
            <div className="flex items-center gap-2">
              <Crown aria-hidden="true" className="h-5 w-5 text-premium" />
              <div>
                <p className="text-sm font-bold text-ink dark:text-white">{t(planNameKey(selectedPlan))}</p>
                <p className="text-[0.65rem] text-muted dark:text-slate-400">
                  {selectedPlan === "plus" ? t("pay.plusIncludes") : t("subs.premium.tagline")}
                </p>
              </div>
            </div>
            <p className="text-lg font-bold text-ink dark:text-white">{formatPEN(selected?.price ?? 0)}</p>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-ink dark:text-slate-200">{t("pay.method")}</p>
            <div className="grid grid-cols-3 gap-2">
              {METHOD_META.map((item) => {
                const active = method === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMethod(item.id);
                      setError("");
                    }}
                    aria-pressed={active}
                    className={
                      "flex items-center gap-2 rounded-xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 " +
                      (active
                        ? "border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10"
                        : "border-line hover:border-brand-300 dark:border-white/10")
                    }
                  >
                    <PaymentLogo method={item.id} />
                    <span className="truncate text-[0.65rem] font-semibold text-ink dark:text-slate-100">
                      {t(`pay.method.${item.id}`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {methodMeta.kind === "wallet" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-center rounded-xl border border-line bg-slate-50 p-2 dark:border-white/10 dark:bg-white/5">
                <div className="text-center">
                  <DemoQr />
                  <p className="mt-1 text-[0.6rem] text-muted dark:text-slate-400">{t("pay.qr")}</p>
                </div>
              </div>
              <div className="space-y-3">
                <Field label={t("pay.phone")} htmlFor="pay-phone" required>
                  <Input
                    id="pay-phone"
                    type="tel"
                    placeholder="9xx xxx xxx"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setError("");
                    }}
                  />
                </Field>
                <InlineNotice tone="info">{t("pay.secure")}</InlineNotice>
              </div>
            </div>
          ) : null}

          {methodMeta.kind === "bank" ? (
            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <p className="text-xs font-semibold text-ink dark:text-slate-100">
                {t(`pay.method.${method}`)} · {t("pay.demoBadge")}
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">{t("pay.demoNote")}</p>
              <p className="mt-2 rounded-lg bg-slate-50 px-2 py-1 font-mono text-[0.7rem] dark:bg-white/5">
                CCI 002-193-001234567890-12
              </p>
            </div>
          ) : null}

          {methodMeta.kind === "card" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("pay.cardNumber")} htmlFor="pay-card" required className="sm:col-span-2">
                <Input
                  id="pay-card"
                  inputMode="numeric"
                  placeholder="4111 1111 1111 1111"
                  value={cardNumber}
                  onChange={(event) => {
                    setCardNumber(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              <Field label={t("pay.cardName")} htmlFor="pay-name" required className="sm:col-span-2">
                <Input
                  id="pay-name"
                  placeholder="NOMBRE APELLIDO"
                  value={cardName}
                  onChange={(event) => {
                    setCardName(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              <Field label={t("pay.expiry")} htmlFor="pay-expiry">
                <Input
                  id="pay-expiry"
                  placeholder="MM/AA"
                  value={expiry}
                  onChange={(event) => setExpiry(event.target.value)}
                />
              </Field>
              <Field label={t("pay.cvv")} htmlFor="pay-cvv">
                <Input
                  id="pay-cvv"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="123"
                  value={cvv}
                  onChange={(event) => {
                    setCvv(event.target.value);
                    setError("");
                  }}
                />
              </Field>
            </div>
          ) : null}

          {methodMeta.kind === "gateway" ? (
            <div className="rounded-xl border border-line p-3 dark:border-white/10">
              <p className="flex items-center gap-2 text-xs font-semibold text-ink dark:text-slate-100">
                <Smartphone aria-hidden="true" className="h-4 w-4" />
                {t(`pay.method.${method}`)}
                <Badge tone="info">{t("pay.demoBadge")}</Badge>
              </p>
              <p className="mt-1 text-[0.65rem] text-muted dark:text-slate-400">{t("pay.demoNote")}</p>
            </div>
          ) : null}

          {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-[0.68rem] dark:bg-white/5">
            <span className="inline-flex items-center gap-1.5 text-muted dark:text-slate-400">
              <QrCode aria-hidden="true" className="h-4 w-4" />
              {t("pay.reference")}: {method.toUpperCase()}-DEMO
            </span>
            <Badge tone="info">{t("pay.demoBadge")}</Badge>
          </div>
          <InlineNotice tone="warning">{t("pay.demoNote")}</InlineNotice>
        </div>
      </Modal>
    </div>
  );
}
