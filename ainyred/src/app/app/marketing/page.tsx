"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Camera,
  CheckCircle2,
  Filter,
  Megaphone,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Target,
  Trash2,
  X
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Progress,
  Rating,
  Select,
  Switch,
  Tabs,
  Textarea
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { formatPEN, relativeTime } from "@/lib/utils";
import { compressImage } from "@/lib/media";
import type { MarketingRequest, Specialist, SpecialistCategory } from "@/lib/types";

const CATEGORIES: SpecialistCategory[] = [
  "community_manager",
  "trafficker",
  "meta_ads",
  "google_ads",
  "tiktok_ads",
  "diseno_grafico",
  "editor_video",
  "filmmaker",
  "fotografo",
  "creador_contenido",
  "desarrollo_web",
  "seo",
  "consultor",
  "ventas",
  "agencia"
];

const RECOMMENDATION: Record<string, SpecialistCategory[]> = {
  clients: ["community_manager", "meta_ads", "trafficker"],
  presence: ["seo", "desarrollo_web", "diseno_grafico"],
  emergency: ["tiktok_ads", "consultor", "creador_contenido"],
  content: ["creador_contenido", "editor_video", "fotografo"]
};

const CHANNEL_MAP: Record<string, SpecialistCategory[]> = {
  social: ["community_manager", "meta_ads"],
  google: ["google_ads", "seo"],
  tiktok: ["tiktok_ads", "editor_video"],
  referrals: ["consultor", "ventas"]
};

const STATUS_TONE = { nueva: "info", cotizada: "warning", contratada: "success", cerrada: "unverified" } as const;

export default function MarketingPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const router = useRouter();

  const [tab, setTab] = useState<"specialists" | "diagnostic" | "requests">("specialists");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | SpecialistCategory>("all");
  const [modality, setModality] = useState<"all" | Specialist["modality"]>("all");
  const [sort, setSort] = useState<"rating" | "price">("rating");
  const [profile, setProfile] = useState<Specialist | null>(null);
  const [quoteFor, setQuoteFor] = useState<Specialist | null>(null);
  const [quoteNeed, setQuoteNeed] = useState("");
  const [quoteBudget, setQuoteBudget] = useState(800);
  const [quoteError, setQuoteError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [newPortfolio, setNewPortfolio] = useState({ title: "", metric: "" });
  const [editForm, setEditForm] = useState({
    specialty: "",
    bio: "",
    priceFrom: 0,
    modality: "remoto" as Specialist["modality"],
    available: true,
    photoUrl: ""
  });
  const [diagnostic, setDiagnostic] = useState({
    difficulty: "clients",
    budget: "low",
    channel: "social",
    modality: "remoto",
    done: false
  });

  const session = state.session;
  const ownSpecialist = state.specialists.find((specialist) => specialist.name === session?.name) ?? null;

  const specialists = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.specialists
      .filter((specialist) => (category === "all" ? true : specialist.categories.includes(category)))
      .filter((specialist) => (modality === "all" ? true : specialist.modality === modality))
      .filter(
        (specialist) =>
          !q ||
          specialist.name.toLowerCase().includes(q) ||
          specialist.specialty.toLowerCase().includes(q) ||
          specialist.categories.some((item) => t("marketing.category." + item).toLowerCase().includes(q))
      )
      .sort((a, b) => (sort === "price" ? a.priceFrom - b.priceFrom : b.rating - a.rating));
  }, [state.specialists, search, category, modality, sort, t]);

  const recommended = useMemo(() => {
    const categories = [
      ...(CHANNEL_MAP[diagnostic.channel] ?? []),
      ...(RECOMMENDATION[diagnostic.difficulty] ?? [])
    ];
    return state.specialists
      .filter((specialist) => specialist.categories.some((item) => categories.includes(item)))
      .filter((specialist) => (diagnostic.modality === "remoto" ? specialist.modality !== "presencial" : true))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3);
  }, [state.specialists, diagnostic]);

  const myRequests = useMemo(
    () =>
      [...state.marketingRequests].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [state.marketingRequests]
  );

  function specialistName(id: string) {
    return state.specialists.find((specialist) => specialist.id === id)?.name ?? "—";
  }

  function contact(name: string, subtitle: string) {
    const existing = state.conversations.find(
      (conversation) => conversation.type === "direct" && conversation.title === name
    );
    const conversation = existing ?? actions.addConversation({ title: name, subtitle, type: "direct" });
    setProfile(null);
    toast({ title: t("market.contactStarted"), description: name, tone: "info" });
    router.push(`/app/comunicacion?c=${conversation.id}`);
  }

  function openEdit() {
    if (!ownSpecialist) return;
    setEditForm({
      specialty: ownSpecialist.specialty,
      bio: ownSpecialist.bio,
      priceFrom: ownSpecialist.priceFrom,
      modality: ownSpecialist.modality,
      available: ownSpecialist.available,
      photoUrl: ownSpecialist.photoUrl ?? ""
    });
    setNewPortfolio({ title: "", metric: "" });
    setEditOpen(true);
  }

  async function processSpecialistPhoto(file: File) {
    setEditBusy(true);
    try {
      const compressed = await compressImage(file, "estandar");
      setEditForm((prev) => ({ ...prev, photoUrl: compressed.dataUrl }));
    } catch {
      toast({ title: t("state.error"), tone: "error" });
    } finally {
      setEditBusy(false);
    }
  }

  function saveSpecialist() {
    if (!ownSpecialist) return;
    if (!editForm.specialty.trim() || editForm.bio.trim().length < 10) {
      toast({ title: t("state.invalid"), tone: "warning" });
      return;
    }
    actions.updateSpecialist(ownSpecialist.id, {
      specialty: editForm.specialty.trim(),
      bio: editForm.bio.trim(),
      priceFrom: editForm.priceFrom,
      modality: editForm.modality,
      available: editForm.available,
      photoUrl: editForm.photoUrl || undefined
    });
    setEditOpen(false);
    toast({ title: t("marketing.profileSaved") });
  }

  function openQuote(specialist: Specialist) {
    setQuoteFor(specialist);
    setQuoteNeed("");
    setQuoteBudget(specialist.priceFrom);
    setQuoteError("");
    setProfile(null);
  }

  function submitQuote(event: FormEvent) {
    event.preventDefault();
    if (!quoteFor) return;
    if (quoteNeed.trim().length < 8) {
      setQuoteError(t("state.required"));
      return;
    }
    actions.addMarketingRequest({
      specialistId: quoteFor.id,
      need: quoteNeed.trim(),
      budget: quoteBudget
    });
    setQuoteFor(null);
    setTab("requests");
    toast({ title: t("marketing.sent"), description: quoteFor.name });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("marketing.title")}
        subtitle={t("marketing.subtitle")}
        actions={
          <Button onClick={() => setTab("diagnostic")}>
            <Sparkles aria-hidden="true" className="h-4 w-4" />
            {t("marketing.diagnosticStart")}
          </Button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "specialists", label: t("marketing.specialists"), count: state.specialists.length },
          { value: "diagnostic", label: t("marketing.diagnostic") },
          { value: "requests", label: t("marketing.requests"), count: myRequests.length }
        ]}
      />

      {tab === "specialists" ? (
        <>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-end">
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("action.search")}
                aria-label={t("action.search")}
                className="w-full pl-9 sm:w-64"
              />
            </div>
            <Select
              value={category}
              onChange={(event) => setCategory(event.target.value as "all" | SpecialistCategory)}
              aria-label={t("marketing.category.all")}
              className="w-auto min-w-48"
            >
              <option value="all">{t("marketing.category.all")}</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {t("marketing.category." + item)}
                </option>
              ))}
            </Select>
            <Select
              value={modality}
              onChange={(event) => setModality(event.target.value as "all" | Specialist["modality"])}
              aria-label={t("marketing.modalityFilter")}
              className="w-auto min-w-40"
            >
              <option value="all">{t("marketing.allModalities")}</option>
              <option value="remoto">{t("marketing.modality.remoto")}</option>
              <option value="presencial">{t("marketing.modality.presencial")}</option>
              <option value="mixto">{t("marketing.modality.mixto")}</option>
            </Select>
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as "rating" | "price")}
              aria-label={t("marketing.sort")}
              className="w-auto min-w-40"
            >
              <option value="rating">{t("marketing.sortRating")}</option>
              <option value="price">{t("marketing.sortPrice")}</option>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.68rem] text-muted dark:text-slate-400">
              {t("common.results", { count: specialists.length })} · {t("state.demoData")}
            </span>
            <span className="text-[0.65rem] text-muted dark:text-slate-400">{t("marketing.sponsoredHint")}</span>
          </div>

          {specialists.length === 0 ? (
            <EmptyState
              icon={<Filter aria-hidden="true" className="h-5 w-5" />}
              title={t("marketing.noResults")}
              hint={t("state.emptyHint")}
              action={
                <Button variant="secondary" size="sm" onClick={() => { setSearch(""); setCategory("all"); setModality("all"); }}>
                  {t("action.clearFilters")}
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {specialists.map((specialist) => (
                <Card key={specialist.id} className="flex flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={specialist.name} tone={specialist.id.length + 1} size="lg" src={specialist.photoUrl} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink dark:text-white">{specialist.name}</p>
                        <p className="truncate text-[0.65rem] text-muted dark:text-slate-400">{specialist.specialty}</p>
                      </div>
                    </div>
                    {specialist.sponsored ? <Badge tone="premium">{t("marketing.sponsored")}</Badge> : null}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Rating value={specialist.rating} count={specialist.reviews} />
                    <Badge tone="neutral">{t("marketing.modality." + specialist.modality)}</Badge>
                    <Badge tone={specialist.available ? "success" : "unverified"} dot>
                      {specialist.available ? t("marketing.available") : t("marketing.notAvailable")}
                    </Badge>
                  </div>

                  <p className="mt-2 line-clamp-2 text-[0.68rem] leading-relaxed text-muted dark:text-slate-400">
                    {specialist.bio}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {specialist.sectors.map((sector) => (
                      <Badge key={sector} tone="brand">
                        {t("sector." + sector)}
                      </Badge>
                    ))}
                    <Badge tone="neutral">{t("marketing.completed")}: {specialist.completed}</Badge>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 dark:border-white/10">
                    <span className="whitespace-nowrap text-xs font-semibold text-ink dark:text-white">
                      {t("marketing.from", { price: formatPEN(specialist.priceFrom) })}
                    </span>
                    <div className="flex gap-1.5">
                      <Button variant="secondary" size="sm" onClick={() => setProfile(specialist)}>
                        {t("providers.viewProfile")}
                      </Button>
                      {specialist.id === ownSpecialist?.id ? (
                        <Button variant="soft" size="sm" onClick={openEdit}>
                          <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          {t("action.edit")}
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => openQuote(specialist)}>
                          {t("marketing.requestQuote")}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : null}

      {tab === "diagnostic" ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Card>
            <CardHeader title={t("marketing.diagnostic")} hint={t("marketing.diagnosticHint")} />
            <div className="space-y-3 p-4 pt-2">
              <Field label={t("marketing.diagnostic.q1")} htmlFor="diag-difficulty">
                <Select
                  id="diag-difficulty"
                  value={diagnostic.difficulty}
                  onChange={(event) =>
                    setDiagnostic((prev) => ({ ...prev, difficulty: event.target.value, done: false }))
                  }
                >
                  <option value="clients">{t("marketing.diagnostic.a1")}</option>
                  <option value="presence">{t("marketing.diagnostic.a2")}</option>
                  <option value="emergency">{t("marketing.diagnostic.a3")}</option>
                  <option value="content">{t("marketing.diagnostic.a4")}</option>
                </Select>
              </Field>
              <Field label={t("marketing.diagnostic.budget")} htmlFor="diag-budget">
                <Select
                  id="diag-budget"
                  value={diagnostic.budget}
                  onChange={(event) => setDiagnostic((prev) => ({ ...prev, budget: event.target.value, done: false }))}
                >
                  <option value="low">{t("marketing.budgetOptions.low")}</option>
                  <option value="medium">{t("marketing.budgetOptions.medium")}</option>
                  <option value="high">{t("marketing.budgetOptions.high")}</option>
                </Select>
              </Field>
              <Field label={t("marketing.diagnostic.channel")} htmlFor="diag-channel">
                <Select
                  id="diag-channel"
                  value={diagnostic.channel}
                  onChange={(event) => setDiagnostic((prev) => ({ ...prev, channel: event.target.value, done: false }))}
                >
                  <option value="social">{t("marketing.channel.social")}</option>
                  <option value="google">{t("marketing.channel.google")}</option>
                  <option value="tiktok">{t("marketing.channel.tiktok")}</option>
                  <option value="referrals">{t("marketing.channel.referrals")}</option>
                </Select>
              </Field>
              <Field label={t("marketing.modality")} htmlFor="diag-modality">
                <Select
                  id="diag-modality"
                  value={diagnostic.modality}
                  onChange={(event) => setDiagnostic((prev) => ({ ...prev, modality: event.target.value, done: false }))}
                >
                  <option value="remoto">{t("marketing.modality.remoto")}</option>
                  <option value="presencial">{t("marketing.modality.presencial")}</option>
                  <option value="mixto">{t("marketing.modality.mixto")}</option>
                </Select>
              </Field>
              <Button block onClick={() => setDiagnostic((prev) => ({ ...prev, done: true }))}>
                {t("marketing.diagnostic.generate")}
              </Button>
              <p className="text-[0.65rem] text-muted dark:text-slate-400">{t("marketing.diagnostic.budgetHint")}</p>
            </div>
          </Card>

          <div className="space-y-3">
            {diagnostic.done ? (
              <>
                <InlineNotice tone="success" title={t("marketing.diagnosticResult")}>
                  {t("marketing.diagnostic.resultHint")}
                </InlineNotice>
                {recommended.length === 0 ? (
                  <EmptyState title={t("marketing.diagnostic.none")} />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {recommended.map((specialist) => (
                      <Card key={specialist.id} className="p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Avatar name={specialist.name} tone={2} size="sm" src={specialist.photoUrl} />
                            <div>
                              <p className="text-xs font-semibold text-ink dark:text-white">{specialist.name}</p>
                              <p className="text-[0.62rem] text-muted dark:text-slate-400">{specialist.specialty}</p>
                            </div>
                          </div>
                          <Rating value={specialist.rating} />
                        </div>
                        <p className="mt-2 text-[0.65rem] text-muted dark:text-slate-400">
                          {t("marketing.experience", { count: specialist.experienceYears })} ·{" "}
                          {t("marketing.from", { price: formatPEN(specialist.priceFrom) })}
                        </p>
                        <div className="mt-2 flex gap-1.5">
                          <Button variant="secondary" size="sm" block onClick={() => setProfile(specialist)}>
                            {t("providers.viewProfile")}
                          </Button>
                          <Button size="sm" block onClick={() => openQuote(specialist)}>
                            {t("marketing.requestQuote")}
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
                <Button variant="ghost" size="sm" onClick={() => setDiagnostic((prev) => ({ ...prev, done: false }))}>
                  {t("marketing.diagnosticAgain")}
                </Button>
              </>
            ) : (
              <Card className="flex h-full flex-col items-center justify-center p-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                  <Target aria-hidden="true" className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-semibold text-ink dark:text-white">{t("marketing.diagnosticStart")}</p>
                <p className="mt-1 max-w-sm text-xs text-muted dark:text-slate-400">{t("marketing.diagnosticHint")}</p>
                <div className="mt-4 w-full max-w-xs">
                  <Progress value={diagnostic.done ? 100 : 25} label={t("marketing.diagnostic")} />
                </div>
              </Card>
            )}
          </div>
        </div>
      ) : null}

      {tab === "requests" ? (
        myRequests.length === 0 ? (
          <EmptyState
            icon={<Briefcase aria-hidden="true" className="h-5 w-5" />}
            title={t("marketing.requestsEmpty")}
            hint={t("marketing.requestsHint")}
            action={<Button variant="secondary" size="sm" onClick={() => setTab("specialists")}>{t("marketing.specialists")}</Button>}
          />
        ) : (
          <Card className="overflow-hidden">
            <CardHeader title={t("marketing.requests")} hint={t("marketing.requestsHint")} />
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-y border-line bg-slate-50/70 text-[0.62rem] uppercase tracking-wide text-muted dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("marketing.specialty")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("marketing.need")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("marketing.budget")}</th>
                    <th scope="col" className="px-4 py-2 font-semibold">{t("incidents.status")}</th>
                    <th scope="col" className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line dark:divide-white/10">
                  {myRequests.map((request: MarketingRequest) => {
                    const specialist = state.specialists.find((item) => item.id === request.specialistId);
                    return (
                      <tr key={request.id}>
                        <td className="px-4 py-3 font-medium text-ink dark:text-slate-100">
                          {specialistName(request.specialistId)}
                        </td>
                        <td className="max-w-[280px] px-4 py-3 text-muted dark:text-slate-400">
                          <span className="line-clamp-2">{request.need}</span>
                          <span className="mt-0.5 block text-[0.6rem]">{relativeTime(request.createdAt, locale)}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink dark:text-slate-100">{formatPEN(request.budget)}</td>
                        <td className="px-4 py-3">
                          <Badge tone={STATUS_TONE[request.status]}>{t("marketing.status." + request.status)}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {specialist ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => contact(specialist.name, specialist.specialty)}
                            >
                              {t("marketing.contact")}
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : null}

      <div>
        <h2 className="mb-2 text-sm font-bold text-ink dark:text-white">{t("marketing.resources")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: MessageSquare, title: t("marketing.resource1") },
            { icon: Camera, title: t("marketing.resource2") },
            { icon: Megaphone, title: t("marketing.resource3") }
          ].map((resource) => (
            <Card key={resource.title} className="flex flex-col p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                <resource.icon aria-hidden="true" className="h-4 w-4" />
              </span>
              <p className="mt-2 text-xs font-semibold text-ink dark:text-white">{resource.title}</p>
              <p className="mt-1 text-[0.65rem] leading-relaxed text-muted dark:text-slate-400">
                {t("marketing.resourceHint")}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 self-start px-0"
                onClick={() => toast({ title: t("state.comingSoon"), description: t("state.comingSoonHint"), tone: "info" })}
              >
                {t("action.learnMore")}
              </Button>
            </Card>
          ))}
        </div>
      </div>

      <Modal
        open={Boolean(profile)}
        onClose={() => setProfile(null)}
        title={profile?.name ?? ""}
        description={profile?.specialty}
        size="lg"
        footer={
          profile ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => contact(profile.name, profile.specialty)}>
                <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                {t("marketing.contact")}
              </Button>
              {profile.id === ownSpecialist?.id ? (
                <Button size="sm" onClick={openEdit}>
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("action.edit")}
                </Button>
              ) : (
                <Button size="sm" onClick={() => openQuote(profile)}>
                  {t("marketing.requestQuote")}
                </Button>
              )}
            </>
          ) : null
        }
      >
        {profile ? (
          <div className="space-y-4">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={`${t("marketing.photo")}: ${profile.name}`}
                className="h-44 w-full rounded-xl object-cover"
              />
            ) : null}
            {profile.id === ownSpecialist?.id ? (
              <InlineNotice tone="info">{t("marketing.profileOwnerHint")}</InlineNotice>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Rating value={profile.rating} count={profile.reviews} />
              <Badge tone="neutral">{t("marketing.modality." + profile.modality)}</Badge>
              <Badge tone={profile.available ? "success" : "unverified"} dot>
                {profile.available ? t("marketing.available") : t("marketing.notAvailable")}
              </Badge>
              {profile.sponsored ? <Badge tone="premium">{t("marketing.sponsored")}</Badge> : null}
            </div>

            <p className="text-sm leading-relaxed text-muted dark:text-slate-300">{profile.bio}</p>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t("marketing.completed"), value: profile.completed },
                { label: t("providers.reviews", { count: profile.reviews }), value: profile.reviews },
                { label: t("market.price"), value: formatPEN(profile.priceFrom) }
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-2.5 text-center dark:bg-white/5">
                  <p className="text-sm font-bold text-ink dark:text-white">{item.value}</p>
                  <p className="text-[0.6rem] text-muted dark:text-slate-400">{item.label}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold text-ink dark:text-white">{t("marketing.portfolio")}</p>
              <ul className="grid gap-2 sm:grid-cols-3">
                {profile.portfolio.map((item) => (
                  <li key={item.title} className="rounded-xl border border-line p-2.5 dark:border-white/10">
                    <p className="text-[0.7rem] font-semibold text-ink dark:text-slate-100">{item.title}</p>
                    <p className="mt-0.5 text-[0.62rem] text-success">{item.metric}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-bold text-ink dark:text-white">{t("marketing.specialty")}</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.categories.map((item) => (
                  <Badge key={item} tone="brand">
                    {t("marketing.category." + item)}
                  </Badge>
                ))}
                {profile.sectors.map((sector) => (
                  <Badge key={sector} tone="neutral">
                    {t("sector." + sector)}
                  </Badge>
                ))}
              </div>
            </div>

            <ul className="space-y-1">
              {[
                t("marketing.experience", { count: profile.experienceYears }),
                t("marketing.modality." + profile.modality),
                t("marketing.from", { price: formatPEN(profile.priceFrom) })
              ].map((item) => (
                <li key={item} className="flex items-center gap-1.5 text-xs text-muted dark:text-slate-300">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-success" />
                  {item}
                </li>
              ))}
            </ul>

            <InlineNotice tone="info">{t("state.demoData")}</InlineNotice>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t("marketing.editProfile")}
        description={t("marketing.editHint")}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>{t("action.cancel")}</Button>
            <Button onClick={saveSpecialist}>{t("action.save")}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t("marketing.photo")} htmlFor="specialist-photo" hint={t("market.photosHint")}>
            <div className="space-y-2">
              {editForm.photoUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-line dark:border-white/10">
                  <img
                    src={editForm.photoUrl}
                    alt={t("marketing.photo")}
                    className="h-40 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setEditForm((prev) => ({ ...prev, photoUrl: "" }))}
                    aria-label={t("market.removeImage")}
                    className="absolute right-2 top-2 rounded-lg bg-slate-950/70 p-1.5 text-white hover:bg-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1.5 text-[0.68rem] font-semibold text-ink transition hover:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                <Camera aria-hidden="true" className="h-3.5 w-3.5" />
                {editBusy ? t("incidents.photoProcessing") : t("market.uploadImage")}
                <input
                  id="specialist-photo"
                  type="file"
                  accept="image/*"
                  disabled={editBusy}
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) processSpecialistPhoto(file);
                  }}
                />
              </label>
            </div>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("marketing.specialty")} htmlFor="edit-specialty" required>
              <Input
                id="edit-specialty"
                value={editForm.specialty}
                onChange={(event) => setEditForm((prev) => ({ ...prev, specialty: event.target.value }))}
              />
            </Field>
            <Field label={t("marketing.from", { price: "" }).trim()} htmlFor="edit-price">
              <Input
                id="edit-price"
                type="number"
                min={0}
                step={10}
                value={editForm.priceFrom}
                onChange={(event) => setEditForm((prev) => ({ ...prev, priceFrom: Number(event.target.value) }))}
              />
            </Field>
            <Field label={t("marketing.modality")} htmlFor="edit-modality">
              <Select
                id="edit-modality"
                value={editForm.modality}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, modality: event.target.value as Specialist["modality"] }))
                }
              >
                <option value="remoto">{t("marketing.modality.remoto")}</option>
                <option value="presencial">{t("marketing.modality.presencial")}</option>
                <option value="mixto">{t("marketing.modality.mixto")}</option>
              </Select>
            </Field>
            <div className="flex items-end pb-2">
              <Switch
                checked={editForm.available}
                onChange={(checked) => setEditForm((prev) => ({ ...prev, available: checked }))}
                label={t("marketing.available")}
              />
            </div>
          </div>

          <Field label={t("marketing.need")} htmlFor="edit-bio" required>
            <Textarea
              id="edit-bio"
              value={editForm.bio}
              onChange={(event) => setEditForm((prev) => ({ ...prev, bio: event.target.value }))}
            />
          </Field>

          <div className="rounded-xl border border-line p-3 dark:border-white/10">
            <p className="text-xs font-bold text-ink dark:text-white">{t("marketing.portfolio")}</p>
            {!ownSpecialist?.portfolio.length ? (
              <p className="mt-1 text-[0.68rem] text-muted dark:text-slate-400">{t("marketing.portfolioEmpty")}</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {ownSpecialist.portfolio.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[0.68rem] dark:bg-white/5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink dark:text-slate-100">{item.title}</span>
                      <span className="block truncate text-[0.62rem] text-success">{item.metric}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => actions.removePortfolioItem(ownSpecialist.id, item.id)}
                      aria-label={`${t("action.delete")}: ${item.title}`}
                      className="rounded-lg p-1 text-muted transition hover:bg-red-50 hover:text-danger dark:hover:bg-danger/10"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <Input
                value={newPortfolio.title}
                onChange={(event) => setNewPortfolio((prev) => ({ ...prev, title: event.target.value }))}
                placeholder={t("marketing.portfolioTitle")}
                aria-label={t("marketing.portfolioTitle")}
              />
              <Input
                value={newPortfolio.metric}
                onChange={(event) => setNewPortfolio((prev) => ({ ...prev, metric: event.target.value }))}
                placeholder={t("marketing.portfolioMetric")}
                aria-label={t("marketing.portfolioMetric")}
              />
            </div>
            <Button
              type="button"
              variant="soft"
              size="sm"
              className="mt-2"
              onClick={() => {
                if (!ownSpecialist || !newPortfolio.title.trim()) return;
                actions.addPortfolioItem(ownSpecialist.id, {
                  title: newPortfolio.title.trim(),
                  metric: newPortfolio.metric.trim() || "Demo"
                });
                setNewPortfolio({ title: "", metric: "" });
              }}
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              {t("marketing.addPortfolio")}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(quoteFor)}
        onClose={() => setQuoteFor(null)}
        title={t("marketing.quoteFor", { name: quoteFor?.name ?? "" })}
        description={quoteFor?.specialty}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setQuoteFor(null)}>{t("action.cancel")}</Button>
            <Button type="submit" form="quote-form">{t("marketing.sendRequest")}</Button>
          </>
        }
      >
        <form id="quote-form" onSubmit={submitQuote} className="space-y-3">
          <Field label={t("marketing.need")} htmlFor="quote-need" required error={quoteError}>
            <Textarea
              id="quote-need"
              value={quoteNeed}
              onChange={(event) => {
                setQuoteNeed(event.target.value);
                setQuoteError("");
              }}
              placeholder={t("marketing.need")}
            />
          </Field>
          <Field label={t("marketing.budget")} htmlFor="quote-budget">
            <Input
              id="quote-budget"
              type="number"
              min={1}
              value={quoteBudget}
              onChange={(event) => setQuoteBudget(Number(event.target.value))}
            />
          </Field>
          <InlineNotice tone="info">{t("marketing.sent")}</InlineNotice>
        </form>
      </Modal>

      <p className="text-center text-[0.62rem] text-muted dark:text-slate-500">
        <Star aria-hidden="true" className="mr-1 inline h-3 w-3 fill-premium text-premium" />
        {t("state.demoNotice")}
      </p>
    </div>
  );
}
