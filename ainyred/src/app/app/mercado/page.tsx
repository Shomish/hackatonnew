"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarClock,
  Camera,
  CheckCircle2,
  Filter,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  X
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
  Switch,
  Tabs,
  Textarea
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { PLACES } from "@/lib/geo";
import { formatDate, formatPEN, relativeTime } from "@/lib/utils";
import { compressImage } from "@/lib/media";
import type { CommercialRequest, Product, SectorId } from "@/lib/types";

const CATEGORIES_BY_SECTOR: Record<SectorId, string[]> = {
  turismo: ["Agencias", "Operadores", "Guías", "Hospedajes", "Restaurantes", "Transporte turístico"],
  agroindustria: ["Café", "Cacao", "Productos agrícolas", "Frutas", "Insumos", "Productos procesados"],
  textil: ["Fibra de alpaca", "Materia prima", "Artesanías", "Prendas textiles", "Servicios de confección"]
};

const CATEGORY_KEYS: Record<string, string> = {
  "Café": "market.cat.cafe",
  "Cacao": "market.cat.cacao",
  "Productos agrícolas": "market.cat.agricolas",
  "Frutas": "market.cat.frutas",
  "Insumos": "market.cat.insumos",
  "Productos procesados": "market.cat.procesados",
  "Fibra de alpaca": "market.cat.fibra",
  "Materia prima": "market.cat.materia",
  "Artesanías": "market.cat.artesanias",
  "Prendas textiles": "market.cat.prendas",
  "Servicios de confección": "market.cat.confeccion",
  "Agencias": "market.cat.agencias",
  "Operadores": "market.cat.operadores",
  "Guías": "market.cat.guias",
  "Hospedajes": "market.cat.hospedajes",
  "Restaurantes": "market.cat.restaurantes",
  "Transporte turístico": "market.cat.transporte"
};

const EMOJI_BY_CATEGORY: Record<string, string> = {
  "Café": "☕",
  "Cacao": "🍫",
  "Frutas": "🥑",
  "Productos agrícolas": "🌾",
  "Productos procesados": "🍯",
  "Fibra de alpaca": "🐑",
  "Artesanías": "🏺",
  "Prendas textiles": "🧶",
  "Servicios de confección": "✂️",
  "Agencias": "🏞️",
  "Operadores": "🚌",
  "Guías": "🥾",
  "Hospedajes": "🛏️",
  "Restaurantes": "🍲",
  "Transporte turístico": "🚐",
  "Insumos": "🌱",
  "Materia prima": "🧵"
};

const STATUS_TONE = {
  abierta: "brand",
  en_negociacion: "warning",
  cerrada: "unverified"
} as const;

export default function MarketPage() {
  const { t, locale } = useI18n();
  const { state, actions } = useStore();
  const { toast } = useToast();
  const router = useRouter();
  const session = state.session;

  const [tab, setTab] = useState<"products" | "requests">("products");
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState<"all" | SectorId>("all");
  const [category, setCategory] = useState("all");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState<"recent" | "price">("recent");
  const [productOpen, setProductOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<CommercialRequest | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [myOnly, setMyOnly] = useState(false);
  const [imagePreview, setImagePreview] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [productForm, setProductForm] = useState({
    title: "",
    sector: "agroindustria" as SectorId,
    category: "Café",
    price: 20,
    unit: "kg",
    quantity: 100,
    location: "Cusco"
  });

  const [requestForm, setRequestForm] = useState({
    title: "",
    sector: "agroindustria" as SectorId,
    quantity: "",
    budget: 1000,
    deadline: "",
    description: ""
  });

  const categories = useMemo(
    () =>
      sector === "all"
        ? Array.from(new Set(Object.values(CATEGORIES_BY_SECTOR).flat()))
        : CATEGORIES_BY_SECTOR[sector],
    [sector]
  );

  function categoryLabel(value: string) {
    const key = CATEGORY_KEYS[value];
    return key ? t(key) : value;
  }

  const products = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products
      .filter((product) => (myOnly ? product.producer === session?.company : true))
      .filter((product) => (sector === "all" ? true : product.sector === sector))
      .filter((product) => (category === "all" ? true : product.category === category))
      .filter((product) => (availableOnly ? product.available : true))
      .filter(
        (product) =>
          !q ||
          product.title.toLowerCase().includes(q) ||
          product.producer.toLowerCase().includes(q) ||
          product.location.toLowerCase().includes(q) ||
          categoryLabel(product.category).toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sort === "price" ? a.price - b.price : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.products, search, sector, category, availableOnly, sort, locale, myOnly, session?.company]);

  const requests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.commercialRequests
      .filter((request) => (sector === "all" ? true : request.sector === sector))
      .filter(
        (request) =>
          !q ||
          request.title.toLowerCase().includes(q) ||
          request.buyer.toLowerCase().includes(q) ||
          request.description.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.commercialRequests, search, sector]);

  function contact(name: string, subtitle: string) {
    const existing = state.conversations.find(
      (conversation) => conversation.type === "direct" && conversation.title === name
    );
    const conversation = existing ?? actions.addConversation({ title: name, subtitle, type: "direct" });
    toast({ title: t("market.contactStarted"), description: name, tone: "info" });
    router.push(`/app/comunicacion?c=${conversation.id}`);
  }

  function openProduct(product?: Product | null) {
    setErrors({});
    setEditingId(product?.id ?? null);
    setImagePreview(product?.imageUrl ?? "");
    setProductForm(
      product
        ? {
            title: product.title,
            sector: product.sector,
            category: product.category,
            price: product.price,
            unit: product.unit,
            quantity: product.quantity,
            location: product.location
          }
        : {
            title: "",
            sector: "agroindustria",
            category: "Café",
            price: 20,
            unit: "kg",
            quantity: 100,
            location: "Cusco"
          }
    );
    setProductOpen(true);
  }

  async function processProductImage(file: File) {
    setImageBusy(true);
    try {
      const compressed = await compressImage(file, "estandar");
      setImagePreview(compressed.dataUrl);
    } catch {
      toast({ title: t("state.error"), tone: "error" });
    } finally {
      setImageBusy(false);
    }
  }

  function submitProduct(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (productForm.title.trim().length < 3) next.title = t("state.required");
    if (!Number.isFinite(productForm.price) || productForm.price <= 0) next.price = t("state.required");
    if (!Number.isFinite(productForm.quantity) || productForm.quantity <= 0) next.quantity = t("state.required");
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = {
      title: productForm.title.trim(),
      category: productForm.category,
      sector: productForm.sector,
      location: productForm.location,
      price: productForm.price,
      unit: productForm.unit,
      quantity: productForm.quantity,
      emoji: EMOJI_BY_CATEGORY[productForm.category] ?? "📦",
      imageUrl: imagePreview || undefined
    };

    if (editingId) {
      actions.updateProduct(editingId, payload);
      toast({ title: t("market.updated"), description: productForm.title });
    } else {
      actions.addProduct(payload);
      toast({ title: t("state.success"), description: t("market.published") });
    }
    setProductOpen(false);
    setEditingId(null);
    setImagePreview("");
    setProductForm((prev) => ({ ...prev, title: "" }));
  }

  function submitRequest(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (requestForm.title.trim().length < 3) next.title = t("state.required");
    if (!requestForm.quantity.trim()) next.quantity = t("state.required");
    if (!Number.isFinite(requestForm.budget) || requestForm.budget <= 0) next.budget = t("state.required");
    setErrors(next);
    if (Object.keys(next).length) return;

    actions.addCommercialRequest({
      title: requestForm.title.trim(),
      sector: requestForm.sector,
      quantity: requestForm.quantity,
      budget: requestForm.budget,
      deadline: requestForm.deadline || new Date(Date.now() + 86400000 * 30).toISOString(),
      description: requestForm.description
    });
    setRequestOpen(false);
    setRequestForm((prev) => ({ ...prev, title: "", quantity: "", description: "" }));
    setTab("requests");
    toast({ title: t("state.success"), description: t("market.requestPublished") });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("market.title")}
        subtitle={t("market.subtitle")}
        actions={
          <>
            <Button variant="secondary" onClick={() => { setErrors({}); setRequestOpen(true); }}>
              {t("market.publishRequest")}
            </Button>
            <Button onClick={() => openProduct()}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              {t("market.publish")}
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            { value: "products", label: t("market.products"), count: state.products.length },
            { value: "requests", label: t("market.requests"), count: state.commercialRequests.length }
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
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
            value={sector}
            onChange={(event) => {
              const value = event.target.value as "all" | SectorId;
              setSector(value);
              setCategory("all");
            }}
            aria-label={t("market.sectorFilter")}
            className="w-auto min-w-36"
          >
            <option value="all">{t("sector.all")}</option>
            <option value="turismo">{t("sector.turismo")}</option>
            <option value="agroindustria">{t("sector.agroindustria")}</option>
            <option value="textil">{t("sector.textil")}</option>
          </Select>
          {tab === "products" ? (
            <>
              <Select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label={t("market.categoryFilter")}
                className="w-auto min-w-40"
              >
                <option value="all">{t("market.allCategories")}</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {categoryLabel(item)}
                  </option>
                ))}
              </Select>
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value as "recent" | "price")}
                aria-label={t("market.sort")}
                className="w-auto min-w-36"
              >
                <option value="recent">{t("market.sortRecent")}</option>
                <option value="price">{t("market.sortPrice")}</option>
              </Select>
            </>
          ) : null}
        </div>
      </div>

      {tab === "products" ? (
        <>
          <Card className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <Filter aria-hidden="true" className="hidden h-4 w-4 text-muted sm:block" />
              <Switch checked={availableOnly} onChange={setAvailableOnly} label={t("market.filterAvailable")} />
              <Switch checked={myOnly} onChange={setMyOnly} label={t("market.myPublications")} />
            </div>
            <span className="text-[0.68rem] text-muted dark:text-slate-400">
              {t("common.results", { count: products.length })} · {t("state.demoData")}
            </span>
          </Card>

          {products.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag aria-hidden="true" className="h-5 w-5" />}
              title={t("market.noProducts")}
              hint={t("state.emptyHint")}
              action={<Button variant="secondary" size="sm" onClick={() => { setSearch(""); setSector("all"); setCategory("all"); }}>{t("action.clearFilters")}</Button>}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <Card key={product.id} className="flex flex-col overflow-hidden">
                  <div className="relative flex h-40 items-center justify-center overflow-hidden bg-brand-50 dark:bg-brand-500/10">
                    <span aria-hidden="true" className="text-4xl">{product.emoji}</span>
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                    <div className="absolute left-2.5 top-2.5 z-10 flex gap-1.5">
                      <Badge tone="brand">{t("sector." + product.sector)}</Badge>
                      {product.sponsored ? <Badge tone="premium">{t("providers.sponsored")}</Badge> : null}
                    </div>
                    <div className="absolute right-2.5 top-2.5 z-10">
                      <Badge tone={product.available ? "success" : "unverified"} dot>
                        {product.available ? t("market.available") : t("market.unavailable")}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[0.62rem] font-medium uppercase tracking-wide text-muted dark:text-slate-400">
                      {categoryLabel(product.category)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="mt-0.5 text-left text-sm font-semibold text-ink hover:text-brand-700 focus-visible:outline-none dark:text-white dark:hover:text-brand-300"
                    >
                      {product.title}
                    </button>
                    <p className="mt-1 flex flex-wrap items-center gap-1 text-[0.65rem] text-muted dark:text-slate-400">
                      <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
                      <button
                        type="button"
                        onClick={() => setCompanyName(product.producer)}
                        className="font-medium text-brand-700 hover:underline dark:text-brand-300"
                      >
                        {product.producer}
                      </button>
                      <span>· {product.location}</span>
                    </p>

                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-lg font-bold tabular-nums text-ink dark:text-white">
                          {formatPEN(product.price)}
                          <span className="ml-1 text-[0.62rem] font-normal text-muted dark:text-slate-400">
                            / {product.unit}
                          </span>
                        </p>
                        <p className="text-[0.62rem] text-muted dark:text-slate-400">
                          {t("market.quantityAvailable")}: {product.quantity.toLocaleString("es-PE")} {product.unit}
                        </p>
                      </div>
                      <span className="text-[0.6rem] text-muted dark:text-slate-400">
                        {relativeTime(product.createdAt, locale)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3 dark:border-white/10">
                      <Button variant="secondary" size="sm" block onClick={() => setSelectedProduct(product)}>
                        {t("action.seeDetails")}
                      </Button>
                      {product.producer === session?.company ? (
                        <>
                          <Button variant="soft" size="sm" onClick={() => openProduct(product)}>
                            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                            {t("action.edit")}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteId(product.id)}>
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5 text-danger" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          block
                          onClick={() => contact(product.producer, `${categoryLabel(product.category)} · ${product.location}`)}
                        >
                          <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                          {t("market.contactSeller")}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {requests.length === 0 ? (
            <EmptyState
              className="md:col-span-2"
              icon={<Store aria-hidden="true" className="h-5 w-5" />}
              title={t("state.noResults")}
              hint={t("state.emptyHint")}
              action={<Button variant="secondary" size="sm" onClick={() => setRequestOpen(true)}>{t("market.publishRequest")}</Button>}
            />
          ) : (
            requests.map((request) => (
              <Card key={request.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="brand">{t("sector." + request.sector)}</Badge>
                    <Badge tone={STATUS_TONE[request.status]} dot>
                      {request.status === "abierta"
                        ? t("market.status.open")
                        : request.status === "en_negociacion"
                          ? t("market.status.negotiation")
                          : t("market.status.closed")}
                    </Badge>
                    <Badge tone="info">
                      <Sparkles aria-hidden="true" className="h-3 w-3" />
                      {t("market.opportunities")}
                    </Badge>
                  </div>
                  <span className="text-[0.6rem] text-muted dark:text-slate-400">
                    {relativeTime(request.createdAt, locale)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedRequest(request)}
                  className="mt-2 text-left text-sm font-semibold text-ink hover:text-brand-700 focus-visible:outline-none dark:text-white dark:hover:text-brand-300"
                >
                  {request.title}
                </button>
                <p className="mt-1 line-clamp-2 text-xs text-muted dark:text-slate-400">{request.description}</p>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[0.68rem] dark:bg-white/5">
                  <div>
                    <p className="text-muted dark:text-slate-400">{t("market.buyer")}</p>
                    <p className="font-semibold text-ink dark:text-slate-100">{request.buyer}</p>
                  </div>
                  <div>
                    <p className="text-muted dark:text-slate-400">{t("market.budget")}</p>
                    <p className="font-semibold text-ink dark:text-slate-100">{formatPEN(request.budget)}</p>
                  </div>
                  <div>
                    <p className="text-muted dark:text-slate-400">{t("market.quantity")}</p>
                    <p className="font-semibold text-ink dark:text-slate-100">{request.quantity}</p>
                  </div>
                  <div>
                    <p className="text-muted dark:text-slate-400">{t("market.deadlineShort")}</p>
                    <p className="flex items-center gap-1 font-semibold text-ink dark:text-slate-100">
                      <CalendarClock aria-hidden="true" className="h-3 w-3" />
                      {formatDate(request.deadline, locale)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex gap-1.5 border-t border-line pt-3 dark:border-white/10">
                  <Button variant="secondary" size="sm" block onClick={() => setSelectedRequest(request)}>
                    {t("action.seeDetails")}
                  </Button>
                  <Button
                    size="sm"
                    block
                    onClick={() => contact(request.buyer, `${t("market.buyer")} · ${request.quantity}`)}
                  >
                    <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                    {t("market.contactBuyer")}
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      <Modal
        open={productOpen}
        onClose={() => setProductOpen(false)}
        title={editingId ? t("market.editProduct") : t("market.productFormTitle")}
        description={t("market.photosHint")}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setProductOpen(false)}>{t("action.cancel")}</Button>
            <Button type="submit" form="product-form">{t("market.publish")}</Button>
          </>
        }
      >
        <form id="product-form" onSubmit={submitProduct} className="space-y-3">
          <Field label={t("market.productTitle")} htmlFor="product-title" required error={errors.title}>
            <Input
              id="product-title"
              value={productForm.title}
              onChange={(event) => setProductForm((prev) => ({ ...prev, title: event.target.value }))}
              required
            />
          </Field>

          <Field label={t("market.productImage")} htmlFor="product-image" hint={t("market.photosHint")}>
            <div className="space-y-2">
              {imagePreview ? (
                <div className="relative overflow-hidden rounded-xl border border-line dark:border-white/10">
                  <img src={imagePreview} alt={t("market.productImage")} className="h-36 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImagePreview("")}
                    aria-label={t("market.removeImage")}
                    className="absolute right-2 top-2 rounded-lg bg-slate-950/70 p-1.5 text-white hover:bg-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1.5 text-[0.68rem] font-semibold text-ink transition hover:border-brand-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                  <Camera aria-hidden="true" className="h-3.5 w-3.5" />
                  {imageBusy ? t("incidents.photoProcessing") : t("market.uploadImage")}
                  <input
                    id="product-image"
                    type="file"
                    accept="image/*"
                    disabled={imageBusy}
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) processProductImage(file);
                    }}
                  />
                </label>
                <span className="text-[0.62rem] text-muted dark:text-slate-400">{t("incidents.photoOptional")}</span>
              </div>
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("auth.sector")} htmlFor="product-sector">
              <Select
                id="product-sector"
                value={productForm.sector}
                onChange={(event) => {
                  const value = event.target.value as SectorId;
                  setProductForm((prev) => ({
                    ...prev,
                    sector: value,
                    category: CATEGORIES_BY_SECTOR[value][0]
                  }));
                }}
              >
                <option value="turismo">{t("sector.turismo")}</option>
                <option value="agroindustria">{t("sector.agroindustria")}</option>
                <option value="textil">{t("sector.textil")}</option>
              </Select>
            </Field>
            <Field label={t("market.category")} htmlFor="product-category">
              <Select
                id="product-category"
                value={productForm.category}
                onChange={(event) => setProductForm((prev) => ({ ...prev, category: event.target.value }))}
              >
                {CATEGORIES_BY_SECTOR[productForm.sector].map((item) => (
                  <option key={item} value={item}>{categoryLabel(item)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("market.price")} htmlFor="product-price" required error={errors.price}>
              <Input
                id="product-price"
                type="number"
                min={0.5}
                step={0.5}
                value={productForm.price}
                onChange={(event) => setProductForm((prev) => ({ ...prev, price: Number(event.target.value) }))}
              />
            </Field>
            <Field label={t("market.unit")} htmlFor="product-unit">
              <Input
                id="product-unit"
                value={productForm.unit}
                onChange={(event) => setProductForm((prev) => ({ ...prev, unit: event.target.value }))}
              />
            </Field>
            <Field label={t("market.quantity")} htmlFor="product-qty" required error={errors.quantity}>
              <Input
                id="product-qty"
                type="number"
                min={1}
                value={productForm.quantity}
                onChange={(event) => setProductForm((prev) => ({ ...prev, quantity: Number(event.target.value) }))}
              />
            </Field>
            <Field label={t("market.location")} htmlFor="product-location">
              <Select
                id="product-location"
                value={productForm.location}
                onChange={(event) => setProductForm((prev) => ({ ...prev, location: event.target.value }))}
              >
                {PLACES.map((place) => (
                  <option key={place.name} value={place.name}>{place.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="text-[0.65rem] text-muted dark:text-slate-400">{t("market.budgetHint")}</p>
        </form>
      </Modal>

      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title={t("market.requestFormTitle")}
        description={t("market.subtitle")}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRequestOpen(false)}>{t("action.cancel")}</Button>
            <Button type="submit" form="request-form">{t("market.publishRequest")}</Button>
          </>
        }
      >
        <form id="request-form" onSubmit={submitRequest} className="space-y-3">
          <Field label={t("market.requestTitle")} htmlFor="request-title" required error={errors.title}>
            <Input
              id="request-title"
              value={requestForm.title}
              onChange={(event) => setRequestForm((prev) => ({ ...prev, title: event.target.value }))}
              required
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("auth.sector")} htmlFor="request-sector">
              <Select
                id="request-sector"
                value={requestForm.sector}
                onChange={(event) => setRequestForm((prev) => ({ ...prev, sector: event.target.value as SectorId }))}
              >
                <option value="turismo">{t("sector.turismo")}</option>
                <option value="agroindustria">{t("sector.agroindustria")}</option>
                <option value="textil">{t("sector.textil")}</option>
              </Select>
            </Field>
            <Field label={t("market.quantity")} htmlFor="request-qty" required error={errors.quantity}>
              <Input
                id="request-qty"
                value={requestForm.quantity}
                onChange={(event) => setRequestForm((prev) => ({ ...prev, quantity: event.target.value }))}
                placeholder="150 kg mensuales"
                required
              />
            </Field>
            <Field label={t("market.budget")} htmlFor="request-budget" required error={errors.budget}>
              <Input
                id="request-budget"
                type="number"
                min={1}
                value={requestForm.budget}
                onChange={(event) => setRequestForm((prev) => ({ ...prev, budget: Number(event.target.value) }))}
              />
            </Field>
            <Field label={t("market.deadline")} htmlFor="request-deadline">
              <Input
                id="request-deadline"
                type="date"
                value={requestForm.deadline}
                onChange={(event) => setRequestForm((prev) => ({ ...prev, deadline: event.target.value }))}
              />
            </Field>
          </div>
          <Field label={t("transport.description")} htmlFor="request-description">
            <Textarea
              id="request-description"
              value={requestForm.description}
              onChange={(event) => setRequestForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </Field>
          <p className="text-[0.65rem] text-muted dark:text-slate-400">{t("market.budgetHint")}</p>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.title ?? ""}
        description={selectedProduct ? `${selectedProduct.producer} · ${selectedProduct.location}` : undefined}
        size="md"
        footer={
          selectedProduct ? (
            <Button
              size="sm"
              onClick={() =>
                contact(selectedProduct.producer, `${categoryLabel(selectedProduct.category)} · ${selectedProduct.location}`)
              }
            >
              <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
              {t("market.contactSeller")}
            </Button>
          ) : null
        }
      >
        {selectedProduct ? (
          <div className="space-y-4">
            {selectedProduct.imageUrl ? (
              <img
                src={selectedProduct.imageUrl}
                alt={selectedProduct.title}
                className="h-56 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-32 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-500/10">
                <span aria-hidden="true" className="text-5xl">{selectedProduct.emoji}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{t("sector." + selectedProduct.sector)}</Badge>
              <Badge tone="neutral">{categoryLabel(selectedProduct.category)}</Badge>
              <Badge tone={selectedProduct.available ? "success" : "unverified"} dot>
                {selectedProduct.available ? t("market.available") : t("market.unavailable")}
              </Badge>
              {selectedProduct.sponsored ? <Badge tone="premium">{t("providers.sponsored")}</Badge> : null}
            </div>
            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.price")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">
                  {formatPEN(selectedProduct.price)} / {selectedProduct.unit}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.quantityAvailable")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">
                  {selectedProduct.quantity.toLocaleString("es-PE")} {selectedProduct.unit}
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.producer")}</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => {
                      setCompanyName(selectedProduct.producer);
                      setSelectedProduct(null);
                    }}
                    className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
                  >
                    {selectedProduct.producer}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.location")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">{selectedProduct.location}</dd>
              </div>
            </dl>
            <InlineNotice tone="info">{t("market.contactHint")}</InlineNotice>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={selectedRequest?.title ?? ""}
        description={selectedRequest?.buyer}
        size="md"
        footer={
          selectedRequest ? (
            <Button
              size="sm"
              onClick={() =>
                contact(selectedRequest.buyer, `${t("market.buyer")} · ${selectedRequest.quantity}`)
              }
            >
              <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
              {t("market.contactBuyer")}
            </Button>
          ) : null
        }
      >
        {selectedRequest ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{t("sector." + selectedRequest.sector)}</Badge>
              <Badge tone={STATUS_TONE[selectedRequest.status]} dot>
                {selectedRequest.status === "abierta"
                  ? t("market.status.open")
                  : selectedRequest.status === "en_negociacion"
                    ? t("market.status.negotiation")
                    : t("market.status.closed")}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-muted dark:text-slate-300">{selectedRequest.description}</p>
            <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.quantity")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">{selectedRequest.quantity}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.budget")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">{formatPEN(selectedRequest.budget)}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.deadlineShort")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">{formatDate(selectedRequest.deadline, locale)}</dd>
              </div>
              <div>
                <dt className="text-muted dark:text-slate-400">{t("market.buyer")}</dt>
                <dd className="font-semibold text-ink dark:text-slate-100">{selectedRequest.buyer}</dd>
              </div>
            </dl>
            <InlineNotice tone="info">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                {t("market.budgetHint")}
              </span>
            </InlineNotice>
          </div>
        ) : null}
      </Modal>

      {companyName ? (
        (() => {
          const company = state.users.find((user) => user.company === companyName);
          const companyProducts = state.products.filter((product) => product.producer === companyName);
          const provider = state.providers.find((item) => item.name === companyName);
          return (
            <Modal
              open
              onClose={() => setCompanyName(null)}
              title={companyName}
              description={provider?.specialty ?? t("market.companyProfile")}
              size="md"
              footer={
                <Button
                  size="sm"
                  onClick={() =>
                    contact(companyName, company ? t("sector." + company.sector) : t("market.companyProfile"))
                  }
                >
                  <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                  {t("market.companyContact")}
                </Button>
              }
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar
                    name={companyName}
                    tone={3}
                    size="lg"
                    src={company?.avatarUrl ?? provider?.photoUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink dark:text-white">{companyName}</p>
                    <p className="truncate text-xs text-muted dark:text-slate-400">
                      {company?.name ?? t("market.companyProfile")}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {company ? <Badge tone="brand">{t("sector." + company.sector)}</Badge> : null}
                      {provider ? (
                        <Badge tone={provider.verified ? "success" : "warning"}>
                          {provider.verified ? t("providers.verifiedOnly") : t("providers.docPending")}
                        </Badge>
                      ) : null}
                      <Badge tone="neutral">
                        {t("market.companyProducts")}: {companyProducts.length}
                      </Badge>
                    </div>
                  </div>
                </div>

                <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-white/5 sm:grid-cols-2">
                  <div>
                    <dt className="text-muted dark:text-slate-400">{t("market.location")}</dt>
                    <dd className="font-medium text-ink dark:text-slate-100">
                      {provider?.location ?? companyProducts[0]?.location ?? "Cusco"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted dark:text-slate-400">{t("providers.experience")}</dt>
                    <dd className="font-medium text-ink dark:text-slate-100">
                      {provider ? t("providers.years", { count: provider.years }) : t("state.demoData")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted dark:text-slate-400">{t("providers.rating")}</dt>
                    <dd className="font-medium text-ink dark:text-slate-100">
                      {provider ? `${provider.rating.toFixed(1)} ★ (${provider.reviews})` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted dark:text-slate-400">{t("providers.completed")}</dt>
                    <dd className="font-medium text-ink dark:text-slate-100">
                      {provider?.servicesCompleted ?? companyProducts.length}
                    </dd>
                  </div>
                </dl>

                <div>
                  <p className="mb-1.5 text-xs font-bold text-ink dark:text-white">{t("market.companyProducts")}</p>
                  {companyProducts.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-line p-3 text-center text-xs text-muted dark:border-white/15 dark:text-slate-400">
                      {t("state.empty")}
                    </p>
                  ) : (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {companyProducts.slice(0, 4).map((product) => (
                        <li key={product.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProduct(product);
                              setCompanyName(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl border border-line p-2 text-left transition hover:border-brand-300 dark:border-white/10"
                          >
                            {product.imageUrl ? (
                              <img src={product.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
                            ) : (
                              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-lg dark:bg-brand-500/10">
                                {product.emoji}
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-[0.68rem] font-semibold text-ink dark:text-slate-100">
                                {product.title}
                              </span>
                              <span className="text-[0.6rem] text-muted dark:text-slate-400">
                                {formatPEN(product.price)} / {product.unit}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <InlineNotice tone="info">{t("market.contactHint")}</InlineNotice>
              </div>
            </Modal>
          );
        })()
      ) : null}

      <Modal
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title={t("market.deleteProduct")}
        description={t("market.deleteConfirm")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteId(null)}>{t("action.cancel")}</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!deleteId) return;
                actions.deleteProduct(deleteId);
                setDeleteId(null);
                toast({ title: t("market.deleteSuccess"), tone: "warning" });
              }}
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              {t("market.deleteProduct")}
            </Button>
          </>
        }
      >
        <InlineNotice tone="danger">{t("market.crudHint")}</InlineNotice>
      </Modal>
    </div>
  );
}
