"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Camera,
  Check,
  CheckCheck,
  Clock,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Mic,
  Paperclip,
  Play,
  Plus,
  Radio,
  Search,
  Send,
  Share2,
  ShieldAlert,
  Users,
  WifiOff,
  XCircle
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  InlineNotice,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { PLACES } from "@/lib/geo";
import { cn, LIMA_TIMEZONE, relativeTime } from "@/lib/utils";
import { useQueryValue } from "@/lib/use-query";
import type { Conversation, Message, SectorId } from "@/lib/types";

type ConvFilter = "all" | "sector" | "route" | "order" | "direct";

const FILTER_MATCH: Record<ConvFilter, (conversation: Conversation) => boolean> = {
  all: () => true,
  sector: (conversation) => conversation.type === "group" && Boolean(conversation.sector),
  route: (conversation) => Boolean(conversation.route),
  order: (conversation) => conversation.type === "order",
  direct: (conversation) => conversation.type === "direct"
};

const CONV_ICONS = {
  group: Users,
  order: MessageSquare,
  direct: MessageSquare
};

function MessageStatus({ message }: { message: Message }) {
  if (message.status === "pendiente") return <Clock aria-hidden="true" className="h-3 w-3" />;
  if (message.status === "fallido") return <XCircle aria-hidden="true" className="h-3 w-3 text-danger" />;
  if (message.status === "entregado") return <CheckCheck aria-hidden="true" className="h-3 w-3" />;
  return <Check aria-hidden="true" className="h-3 w-3" />;
}

export default function CommunicationPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const cParam = useQueryValue("c");

  const [filter, setFilter] = useState<ConvFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(state.conversations[0]?.id ?? null);
  const [chatSearch, setChatSearch] = useState("");
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [emergency, setEmergency] = useState(false);
  const [mobileChat, setMobileChat] = useState(false);
  const [locating, setLocating] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupForm, setGroupForm] = useState({
    title: "",
    kind: "sector" as "sector" | "route",
    sector: "agroindustria",
    route: PLACES[0].name + " → " + PLACES[3].name
  });
  const endRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cParam) {
      setSelectedId(cParam);
      setMobileChat(true);
      actions.markConversationRead(cParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cParam]);

  const selected = state.conversations.find((conversation) => conversation.id === selectedId) ?? null;
  const pending = state.messages.filter((message) => message.status === "pendiente").length;

  const conversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.conversations
      .filter(FILTER_MATCH[filter])
      .filter((conversation) => {
        if (!q) return true;
        if (
          conversation.title.toLowerCase().includes(q) ||
          conversation.subtitle.toLowerCase().includes(q)
        ) {
          return true;
        }
        return state.messages.some(
          (message) =>
            message.conversationId === conversation.id && message.text.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
  }, [state.conversations, state.messages, filter, search]);

  const messages = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    return state.messages
      .filter((message) => message.conversationId === selectedId)
      .filter((message) => (q ? message.text.toLowerCase().includes(q) : true))
      .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  }, [state.messages, selectedId, chatSearch]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, selectedId]);

  useEffect(() => {
    if (selectedId) actions.markConversationRead(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  function selectConversation(id: string) {
    setSelectedId(id);
    setMobileChat(true);
    setChatSearchOpen(false);
    setChatSearch("");
    actions.markConversationRead(id);
  }

  function send(kind: Message["kind"] = "text", text?: string) {
    if (!selectedId) return;
    const body = (text ?? draft).trim();
    if (!body) return;
    actions.sendMessage(selectedId, {
      text: body,
      kind: emergency ? "emergency" : kind,
      emergency: emergency && kind === "text"
    });
    setDraft("");
    setEmergency(false);
  }

  function sendLocation() {
    if (!selectedId) return;
    const sendWith = (lat: number, lng: number) => {
      actions.sendMessage(selectedId, {
        text: t("comms.locationMessage"),
        kind: "location",
        lat,
        lng
      });
      setLocating(false);
      toast({ title: t("comms.sendLocation"), description: t("state.success"), tone: "info" });
    };
    if (!("geolocation" in navigator)) {
      sendWith(PLACES[0].lat, PLACES[0].lng);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) =>
        sendWith(
          Number(position.coords.latitude.toFixed(5)),
          Number(position.coords.longitude.toFixed(5))
        ),
      () => {
        sendWith(PLACES[0].lat, PLACES[0].lng);
      },
      { timeout: 8000 }
    );
  }

  function sendImage(file: File | null) {
    if (!file) return;
    send("image", `${t("comms.imageMessage")}: ${file.name}`);
    if (imageRef.current) imageRef.current.value = "";
  }

  function createGroup(event: FormEvent) {
    event.preventDefault();
    if (!groupForm.title.trim()) return;
    const subtitle =
      groupForm.kind === "sector"
        ? `${t("comms.groupSector")} · ${t("sector." + groupForm.sector)}`
        : `${t("comms.groupRoute")} · ${groupForm.route}`;
    const conversation = actions.addConversation({
      title: groupForm.title.trim(),
      subtitle,
      sector: groupForm.kind === "sector" ? (groupForm.sector as SectorId) : undefined,
      route: groupForm.kind === "route" ? groupForm.route : undefined
    });
    setGroupOpen(false);
    setGroupForm((prev) => ({ ...prev, title: "" }));
    selectConversation(conversation.id);
    toast({ title: t("comms.newGroup"), description: t("comms.groupCreated") });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("comms.title")}
        subtitle={t("comms.subtitle")}
        actions={
          <>
            <Badge tone={state.connectivity === "offline" ? "danger" : "success"} dot>
              {t("connectivity." + state.connectivity)}
            </Badge>
            <Button onClick={() => setGroupOpen(true)}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              {t("comms.newGroup")}
            </Button>
          </>
        }
      />

      <InlineNotice tone="info">
        {t("comms.emergencyPrioritized")} {t("comms.whatsappHint")}
      </InlineNotice>

      <Card className="overflow-hidden">
        <div className="grid md:grid-cols-[320px_minmax(0,1fr)]">
          <div
            className={cn(
              "flex min-h-[520px] flex-col border-line md:border-r dark:border-white/10",
              mobileChat ? "hidden md:flex" : "flex"
            )}
          >
            <div className="space-y-2 border-b border-line p-3 dark:border-white/10">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("comms.searchPlaceholder")}
                  aria-label={t("action.search")}
                  className="pl-9"
                />
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <Tabs
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: "all", label: t("comms.filterAll") },
                    { value: "sector", label: t("comms.filterSector") },
                    { value: "route", label: t("comms.filterRoute") },
                    { value: "order", label: t("comms.filterOrder") },
                    { value: "direct", label: t("comms.filterDirect") }
                  ]}
                />
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto">
              {conversations.length === 0 ? (
                <li className="p-6 text-center text-xs text-muted dark:text-slate-400">
                  {t("comms.noConversations")}
                </li>
              ) : (
                conversations.map((conversation) => {
                  const Icon = CONV_ICONS[conversation.type];
                  const active = conversation.id === selectedId;
                  const last = [...state.messages]
                    .filter((message) => message.conversationId === conversation.id)
                    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())[0];
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        onClick={() => selectConversation(conversation.id)}
                        aria-current={active ? "true" : undefined}
                        className={cn(
                          "flex w-full items-start gap-3 border-l-2 px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500",
                          active
                            ? "border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-500/10"
                            : "border-transparent hover:bg-slate-50 dark:hover:bg-white/5"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                            active
                              ? "bg-brand-700 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                          )}
                        >
                          <Icon aria-hidden="true" className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-ink dark:text-white">
                              {conversation.title}
                            </span>
                            <span className="shrink-0 text-[0.58rem] text-muted dark:text-slate-400">
                              {relativeTime(conversation.lastAt, locale)}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="truncate text-[0.65rem] text-muted dark:text-slate-400">
                              {last?.text ?? conversation.subtitle}
                            </span>
                            {conversation.unread > 0 ? (
                              <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-brand-600 px-1 text-[0.55rem] font-bold text-white">
                                {conversation.unread}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="border-t border-line p-3 dark:border-white/10">
              <div className="rounded-xl border border-dashed border-line p-2.5 text-[0.62rem] leading-relaxed text-muted dark:border-white/15 dark:text-slate-400">
                <p className="flex items-center gap-1.5 font-semibold text-ink dark:text-slate-200">
                  <Radio aria-hidden="true" className="h-3.5 w-3.5" />
                  WhatsApp Business
                  <Badge tone="unverified">{t("comms.whatsappPending")}</Badge>
                </p>
                <p className="mt-1">{t("comms.whatsappHint")}</p>
              </div>
            </div>
          </div>

          <div className={cn("flex min-h-[560px] flex-col", mobileChat ? "flex" : "hidden md:flex")}>
            {!selected ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  icon={<MessageSquare aria-hidden="true" className="h-5 w-5" />}
                  title={t("comms.noConversation")}
                  hint={t("comms.noConversationHint")}
                />
              </div>
            ) : (
              <>
                <div className="flex items-start gap-2 border-b border-line px-3 py-3 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setMobileChat(false)}
                    aria-label={t("action.back")}
                    className="rounded-lg p-1.5 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 md:hidden dark:hover:bg-white/10"
                  >
                    <ArrowLeft aria-hidden="true" className="h-5 w-5" />
                  </button>
                  <Avatar name={selected.title} tone={2} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink dark:text-white">{selected.title}</p>
                    <p className="truncate text-[0.65rem] text-muted dark:text-slate-400">
                      {selected.subtitle} · {t("comms.members", { count: selected.members })}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setChatSearchOpen((value) => !value);
                        setChatSearch("");
                      }}
                      aria-label={t("comms.searchInChat")}
                      aria-expanded={chatSearchOpen}
                      className="rounded-lg p-2 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                    >
                      <Search aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const last = messages[messages.length - 1];
                        const text = `${selected.title}\n\n${draft.trim() || last?.text || selected.subtitle}\n\n— Ainyred`;
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(text)}`,
                          "_blank",
                          "noopener,noreferrer"
                        );
                      }}
                      aria-label={t("comms.shareWhatsapp")}
                      className="rounded-lg p-2 text-muted transition hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-emerald-500/10"
                    >
                      <Share2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        actions.addDispute({
                          kind: "denuncia_usuario",
                          target: selected.title,
                          reason: t("comms.report")
                        });
                        toast({ title: t("comms.report"), description: t("comms.reportSent"), tone: "warning" });
                      }}
                      aria-label={t("comms.report")}
                      className="rounded-lg p-2 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                    >
                      <ShieldAlert aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toast({ title: t("comms.block"), description: t("comms.blockPending"), tone: "warning" })}
                      aria-label={t("comms.block")}
                      className="rounded-lg p-2 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                    >
                      <Ban aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {chatSearchOpen ? (
                  <div className="border-b border-line p-2 dark:border-white/10">
                    <Input
                      autoFocus
                      value={chatSearch}
                      onChange={(event) => setChatSearch(event.target.value)}
                      placeholder={t("comms.searchChatPlaceholder")}
                      aria-label={t("comms.searchInChat")}
                    />
                  </div>
                ) : null}

                {state.connectivity === "offline" ? (
                  <div className="border-b border-amber-200 bg-amber-50 px-3 py-2 text-[0.65rem] text-amber-900 dark:border-warning/20 dark:bg-warning/10 dark:text-amber-200">
                    <span className="flex items-center gap-1.5">
                      <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
                      {t("comms.offlineHint")}
                      {pending > 0 ? <strong className="ml-auto">{t("comms.offlineQueue", { count: pending })}</strong> : null}
                    </span>
                  </div>
                ) : pending > 0 ? (
                  <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-1.5 text-[0.65rem] dark:border-white/10">
                    <span className="text-warning-ink dark:text-amber-300">
                      {t("comms.offlineQueue", { count: pending })}
                    </span>
                    <Button size="sm" variant="secondary" onClick={() => actions.syncPending()}>
                      {t("comms.syncNow")}
                    </Button>
                  </div>
                ) : null}

                <div
                  role="log"
                  aria-live="polite"
                  className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-3 py-4 dark:bg-navy-900/40"
                >
                  {messages.length === 0 ? (
                    <p className="py-8 text-center text-xs text-muted dark:text-slate-400">
                      {chatSearch ? t("comms.emptySearch") : t("comms.emptyChat")}
                    </p>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={cn("flex", message.mine ? "justify-end" : "justify-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow-sm sm:max-w-[75%]",
                            message.mine
                              ? "rounded-br-md bg-brand-700 text-white"
                              : "rounded-bl-md border border-line bg-white text-ink dark:border-white/10 dark:bg-navy-850 dark:text-slate-100",
                            message.kind === "emergency" &&
                              "border-2 border-danger bg-danger-soft text-danger-ink dark:bg-danger/15 dark:text-red-200"
                          )}
                        >
                          {!message.mine && selected.type !== "direct" ? (
                            <p className="mb-0.5 text-[0.6rem] font-semibold opacity-70">{message.author}</p>
                          ) : null}

                          {message.kind === "emergency" ? (
                            <p className="mb-1 flex items-center gap-1 text-[0.6rem] font-bold uppercase tracking-wide">
                              <AlertTriangle aria-hidden="true" className="h-3 w-3" />
                              {t("comms.emergency")}
                            </p>
                          ) : null}

                          {message.kind === "image" ? (
                            <div className="mb-1 flex h-24 w-40 items-center justify-center rounded-lg bg-black/10">
                              <ImageIcon aria-hidden="true" className="h-6 w-6 opacity-70" />
                            </div>
                          ) : null}

                          {message.kind === "audio" ? (
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10">
                                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                              </span>
                              <span className="flex items-end gap-0.5">
                                {[3, 6, 4, 8, 5, 7, 3, 6, 4, 5].map((height, index) => (
                                  <span
                                    key={index}
                                    className="w-0.5 rounded-full bg-current opacity-60"
                                    style={{ height }}
                                  />
                                ))}
                              </span>
                              <span className="text-[0.6rem] opacity-70">0:12</span>
                            </div>
                          ) : null}

                          {message.kind === "location" ? (
                            <div className="mb-1 flex items-center gap-2 rounded-lg bg-black/10 px-2 py-1.5">
                              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
                              <span className="text-[0.65rem]">
                                {message.lat?.toFixed(4)}, {message.lng?.toFixed(4)}
                              </span>
                            </div>
                          ) : null}

                          <p className="whitespace-pre-wrap break-words leading-relaxed">{message.text}</p>

                          <div
                            className={cn(
                              "mt-1 flex items-center justify-end gap-1 text-[0.55rem]",
                              message.mine ? "text-white/70" : "text-muted dark:text-slate-400"
                            )}
                          >
                            <span>
                              {new Date(message.at).toLocaleTimeString(locale === "en" ? "en-PE" : "es-PE", {
                                hour: "2-digit",
                                minute: "2-digit",
                                timeZone: LIMA_TIMEZONE
                              })}
                            </span>
                            {message.mine ? <MessageStatus message={message} /> : null}
                            {message.mine && message.status === "pendiente" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  actions.setConnectivity("online");
                                  actions.syncPending();
                                }}
                                className="ml-1 underline underline-offset-2"
                              >
                                {t("comms.retry")}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={endRef} />
                </div>

                <form
                  className="border-t border-line p-2.5 dark:border-white/10"
                  onSubmit={(event) => {
                    event.preventDefault();
                    send();
                  }}
                >
                  <div className="flex items-end gap-1.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => imageRef.current?.click()}
                        aria-label={t("comms.attachImage")}
                        className="rounded-lg p-2 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                      >
                        <Paperclip aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          send("audio", `${t("comms.audio")} · 0:12 (demo)`);
                          toast({ title: t("comms.audioDemo"), tone: "info" });
                        }}
                        aria-label={t("comms.audio")}
                        className="rounded-lg p-2 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
                      >
                        <Mic aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={sendLocation}
                        disabled={locating}
                        aria-label={t("comms.sendLocation")}
                        className="rounded-lg p-2 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 dark:hover:bg-white/10"
                      >
                        <MapPin aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmergency((value) => !value)}
                        aria-label={t("comms.sendEmergency")}
                        aria-pressed={emergency}
                        className={cn(
                          "rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                          emergency
                            ? "bg-danger text-white"
                            : "text-muted hover:bg-slate-100 dark:hover:bg-white/10"
                        )}
                      >
                        <AlertTriangle aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>

                    <input
                      ref={imageRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => sendImage(event.target.files?.[0] ?? null)}
                      aria-label={t("comms.attachImage")}
                    />

                    <Input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder={t("comms.messagePlaceholder")}
                      aria-label={t("comms.messages")}
                      className={cn("flex-1", emergency && "border-danger focus:border-danger focus:ring-danger/25")}
                    />

                    <Button type="submit" size="icon" aria-label={t("action.send")} disabled={!draft.trim()}>
                      <Send aria-hidden="true" className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1 px-1 text-[0.6rem] text-muted dark:text-slate-500">
                    {emergency ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-danger">
                        <AlertTriangle aria-hidden="true" className="h-3 w-3" />
                        {t("comms.sendEmergency")}
                      </span>
                    ) : (
                      <>
                        <Camera aria-hidden="true" className="h-3 w-3" />
                        {t("comms.emergencyPrioritized")}
                      </>
                    )}
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </Card>

      <Modal
        open={groupOpen}
        onClose={() => setGroupOpen(false)}
        title={t("comms.newGroup")}
        description={t("comms.subtitle")}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setGroupOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button type="submit" form="group-form">
              {t("comms.create")}
            </Button>
          </>
        }
      >
        <form id="group-form" onSubmit={createGroup} className="space-y-3">
          <Field label={t("comms.groupName")} htmlFor="group-title" required>
            <Input
              id="group-title"
              value={groupForm.title}
              onChange={(event) => setGroupForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder={t("comms.groupName")}
              required
            />
          </Field>
          <Field label={t("comms.groupType")} htmlFor="group-kind">
            <Select
              id="group-kind"
              value={groupForm.kind}
              onChange={(event) =>
                setGroupForm((prev) => ({ ...prev, kind: event.target.value as "sector" | "route" }))
              }
            >
              <option value="sector">{t("comms.groupSector")}</option>
              <option value="route">{t("comms.groupRoute")}</option>
            </Select>
          </Field>
          {groupForm.kind === "sector" ? (
            <Field label={t("auth.sector")} htmlFor="group-sector">
              <Select
                id="group-sector"
                value={groupForm.sector}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, sector: event.target.value }))}
              >
                <option value="turismo">{t("sector.turismo")}</option>
                <option value="agroindustria">{t("sector.agroindustria")}</option>
                <option value="textil">{t("sector.textil")}</option>
              </Select>
            </Field>
          ) : (
            <Field label={t("transport.route")} htmlFor="group-route">
              <Input
                id="group-route"
                value={groupForm.route}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, route: event.target.value }))}
              />
            </Field>
          )}
          <InlineNotice tone="info">{t("comms.encrypted")}</InlineNotice>
        </form>
      </Modal>

      <p className="text-center text-[0.62rem] leading-relaxed text-muted dark:text-slate-500">
        {t("comms.encrypted")} · {t("state.demoNotice")}
      </p>
    </div>
  );
}
