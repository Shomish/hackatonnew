"use client";

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Star,
  X
} from "lucide-react";
import { cn, initials } from "@/lib/utils";

/* ---------------------------------- Button --------------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "premium" | "soft";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-700 text-white shadow-sm hover:bg-brand-800 focus-visible:ring-brand-500 disabled:bg-brand-700/50",
  secondary:
    "border border-brand-700/40 bg-white text-brand-800 hover:bg-brand-50 focus-visible:ring-brand-500 dark:bg-transparent dark:text-brand-200 dark:border-brand-500/50 dark:hover:bg-brand-500/10",
  ghost:
    "text-ink hover:bg-slate-100 focus-visible:ring-brand-500 dark:text-slate-200 dark:hover:bg-white/10",
  danger: "bg-danger text-white hover:bg-danger-ink focus-visible:ring-danger disabled:bg-danger/50",
  premium: "bg-premium text-white hover:bg-[#A16E03] focus-visible:ring-premium",
  soft: "bg-brand-100 text-brand-900 hover:bg-brand-200 focus-visible:ring-brand-500 dark:bg-brand-500/15 dark:text-brand-100"
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-xl px-3 text-xs",
  md: "h-10 gap-2 rounded-xl px-4 text-sm",
  lg: "h-12 gap-2.5 rounded-2xl px-5 text-[0.95rem]",
  icon: "h-10 w-10 rounded-xl"
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, block, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-70 dark:focus-visible:ring-offset-navy-900",
        buttonVariants[variant],
        buttonSizes[size],
        block && "w-full",
        className
      )}
      {...props}
    >
      {loading ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
});

export function buttonClass({
  variant = "primary",
  size = "md",
  block
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
} = {}) {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-70 dark:focus-visible:ring-offset-navy-900",
    buttonVariants[variant],
    buttonSizes[size],
    block && "w-full"
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  block,
  className,
  children,
  ...props
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">) {
  return (
    <Link href={href} className={cn(buttonClass({ variant, size, block }), className)} {...props}>
      {children}
    </Link>
  );
}

/* ----------------------------------- Card ---------------------------------- */

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-white shadow-soft dark:border-white/10 dark:bg-navy-850",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  hint,
  action,
  className
}: {
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h2 className="text-[0.95rem] font-semibold text-ink dark:text-white">{title}</h2>
        {hint ? <p className="mt-0.5 text-xs text-muted dark:text-slate-400">{hint}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ---------------------------------- Badge ---------------------------------- */

type BadgeTone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "premium"
  | "unverified";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200",
  brand: "bg-brand-100 text-brand-900 dark:bg-brand-500/15 dark:text-brand-200",
  success: "bg-success-soft text-success-ink dark:bg-success/15 dark:text-emerald-300",
  warning: "bg-warning-soft text-warning-ink dark:bg-warning/15 dark:text-amber-300",
  danger: "bg-danger-soft text-danger-ink dark:bg-danger/15 dark:text-red-300",
  info: "bg-blue-50 text-blue-800 dark:bg-satellite/15 dark:text-blue-300",
  premium: "bg-amber-50 text-amber-900 dark:bg-premium/15 dark:text-amber-300",
  unverified: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
};

const badgeDots: Record<BadgeTone, string> = {
  neutral: "bg-slate-500",
  brand: "bg-brand-700",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-satellite",
  premium: "bg-premium",
  unverified: "bg-unverified"
};

export function Badge({
  tone = "neutral",
  dot,
  className,
  children
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold leading-5",
        badgeTones[tone],
        className
      )}
    >
      {dot ? (
        <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", badgeDots[tone])} />
      ) : null}
      {children}
    </span>
  );
}

export function LevelBadge({ level, label }: { level: number; label: string }) {
  const tone: BadgeTone[] = ["unverified", "brand", "warning", "neutral", "premium", "brand"];
  return (
    <Badge tone={tone[Math.min(Math.max(level, 0), 5)]} dot>
      {`N${level} · ${label}`}
    </Badge>
  );
}

/* ---------------------------------- Fields --------------------------------- */

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className
}: {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink dark:text-slate-200">
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-[0.7rem] font-medium text-danger" role="alert">
          <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="text-[0.7rem] leading-relaxed text-muted dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  "w-full rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-slate-400 transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-white/15 dark:bg-navy-900 dark:text-white dark:placeholder:text-slate-500 dark:disabled:bg-white/5";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(controlBase, "h-10", className)} {...props} />;
  }
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(controlBase, "min-h-[88px] py-2.5", className)} {...props} />;
  }
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(controlBase, "h-10 pr-8", className)} {...props}>
        {children}
      </select>
    );
  }
);

/* ---------------------------------- Switch --------------------------------- */

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-ink dark:text-slate-100">
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 text-xs text-muted dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:opacity-50 dark:focus-visible:ring-offset-navy-900",
          checked ? "border-brand-700 bg-brand-700" : "border-slate-300 bg-slate-200 dark:border-white/20 dark:bg-white/10"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "left-[22px]" : "left-0.5"
          )}
        />
      </button>
    </div>
  );
}

/* ---------------------------------- Modal ---------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  side
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  side?: "right";
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex" role="presentation">
      <button
        type="button"
        aria-label="Cerrar"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={cn(
          "relative z-10 flex h-full max-h-full w-full flex-col border-line bg-white shadow-lift dark:border-white/10 dark:bg-navy-850",
          side === "right"
            ? "ml-auto max-w-xl animate-fade-in border-l"
            : cn(
                "m-auto max-h-[92vh] rounded-2xl border",
                sizes[size],
                "animate-fade-in"
              )
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 dark:border-white/10">
          <div className="min-w-0">
            <h2 id="modal-title" className="text-base font-semibold text-ink dark:text-white">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted dark:text-slate-400">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            autoFocus
            className="rounded-lg p-1.5 text-muted transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:bg-white/10"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5 dark:border-white/10">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}

/* ---------------------------------- Tabs ----------------------------------- */

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  className
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 no-scrollbar dark:bg-white/5",
        className
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          role="tab"
          type="button"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
            value === option.value
              ? "bg-white text-brand-800 shadow-sm dark:bg-navy-800 dark:text-brand-200"
              : "text-muted hover:text-ink dark:text-slate-400 dark:hover:text-white"
          )}
        >
          {option.label}
          {option.count !== undefined ? (
            <span className="ml-1.5 rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[0.62rem] text-slate-600 dark:bg-white/10 dark:text-slate-300">
              {option.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------- Progress -------------------------------- */

export function Progress({
  value,
  tone = "brand",
  label
}: {
  value: number;
  tone?: "brand" | "warning" | "danger" | "success";
  label?: string;
}) {
  const tones = {
    brand: "bg-brand-500",
    warning: "bg-warning",
    danger: "bg-danger",
    success: "bg-success"
  };
  return (
    <div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className={cn("h-full rounded-full transition-all", tones[tone])}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

/* -------------------------------- Feedback --------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-xl bg-slate-200/80 dark:bg-white/10",
        className
      )}
    />
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  action,
  className
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-10 text-center dark:border-white/15",
        className
      )}
    >
      {icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-muted dark:bg-white/10 dark:text-slate-300">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-semibold text-ink dark:text-white">{title}</p>
      {hint ? <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted dark:text-slate-400">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function InlineNotice({
  tone = "info",
  title,
  children,
  action
}: {
  tone?: "info" | "warning" | "danger" | "success" | "brand";
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const styles = {
    info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-satellite/30 dark:bg-satellite/10 dark:text-blue-200",
    warning:
      "border-amber-200 bg-amber-50 text-amber-900 dark:border-warning/30 dark:bg-warning/10 dark:text-amber-200",
    danger:
      "border-red-200 bg-red-50 text-red-900 dark:border-danger/30 dark:bg-danger/10 dark:text-red-200",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-success/30 dark:bg-success/10 dark:text-emerald-200",
    brand:
      "border-brand-200 bg-brand-50 text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200"
  };
  const icons = { info: Info, warning: AlertCircle, danger: AlertCircle, success: CheckCircle2, brand: Info };
  const Icon = icons[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border p-3 text-xs", styles[tone])}>
      <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1 leading-relaxed">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? "mt-0.5" : undefined}>{children}</div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ---------------------------------- Avatar --------------------------------- */

const avatarTones = [
  "bg-brand-700 text-white",
  "bg-satellite text-white",
  "bg-amber-700 text-white",
  "bg-slate-600 text-white",
  "bg-emerald-700 text-white",
  "bg-cyan-700 text-white"
];

export function Avatar({
  name,
  tone = 0,
  size = "md",
  src
}: {
  name: string;
  tone?: number;
  size?: "sm" | "md" | "lg";
  src?: string;
}) {
  const [failed, setFailed] = useState(false);
  const sizes = { sm: "h-7 w-7 text-[0.6rem]", md: "h-9 w-9 text-xs", lg: "h-12 w-12 text-sm" };
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("inline-block shrink-0 rounded-full object-cover ring-2 ring-white/70 dark:ring-white/10", sizes[size])}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold",
        avatarTones[tone % avatarTones.length],
        sizes[size]
      )}
    >
      {initials(name)}
    </span>
  );
}

/* ---------------------------------- Rating --------------------------------- */

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink dark:text-slate-100">
      <Star aria-hidden="true" className="h-3.5 w-3.5 fill-premium text-premium" />
      {value.toFixed(1)}
      {count !== undefined ? (
        <span className="font-normal text-muted dark:text-slate-400">({count})</span>
      ) : null}
    </span>
  );
}

/* -------------------------------- StatCard --------------------------------- */

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  hint,
  footer
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: "brand" | "danger" | "warning" | "info" | "success" | "neutral";
  hint?: string;
  footer?: ReactNode;
}) {
  const styles = {
    brand: "bg-brand-50 text-brand-800 dark:bg-brand-500/10 dark:text-brand-200",
    danger: "bg-danger-soft text-danger-ink dark:bg-danger/10 dark:text-red-300",
    warning: "bg-warning-soft text-warning-ink dark:bg-warning/10 dark:text-amber-300",
    info: "bg-blue-50 text-blue-800 dark:bg-satellite/10 dark:text-blue-300",
    success: "bg-success-soft text-success-ink dark:bg-success/10 dark:text-emerald-300",
    neutral: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200"
  };
  return (
    <Card className="flex h-full flex-col justify-between p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[0.7rem] font-medium uppercase tracking-wide text-muted dark:text-slate-400">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-ink dark:text-white">
            {value}
          </p>
        </div>
        {icon ? (
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", styles[tone])}>
            {icon}
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-2 text-[0.7rem] text-muted dark:text-slate-400">{hint}</p> : null}
      {footer}
    </Card>
  );
}

/* ------------------------------- Page header ------------------------------- */

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {eyebrow}
        <h1 className="text-xl font-bold tracking-tight text-ink dark:text-white sm:text-2xl">{title}</h1>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm text-muted dark:text-slate-400">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/* -------------------------------- Utilities -------------------------------- */

export function Pagination({
  page,
  pages,
  onChange,
  label
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-2">
      <p className="text-xs text-muted dark:text-slate-400">{label}</p>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="icon"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="h-8 w-8"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </Button>
        <span className="min-w-16 text-center text-xs font-semibold text-ink dark:text-slate-200">
          {page} / {Math.max(pages, 1)}
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Página siguiente"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          className="h-8 w-8"
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export const Table = {
  Wrap: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={cn("overflow-x-auto", className)}>{children}</div>
  ),
  Table: ({ children, className }: { children: ReactNode; className?: string }) => (
    <table className={cn("w-full min-w-[640px] text-left text-sm", className)}>{children}</table>
  ),
  Head: ({ children }: { children: ReactNode }) => (
    <thead className="border-b border-line bg-slate-50/70 text-[0.68rem] uppercase tracking-wide text-muted dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
      {children}
    </thead>
  ),
  Body: ({ children }: { children: ReactNode }) => <tbody className="divide-y divide-line dark:divide-white/10">{children}</tbody>,
  Row: ({ children, className }: { children: ReactNode; className?: string }) => (
    <tr className={cn("transition hover:bg-slate-50/70 dark:hover:bg-white/5", className)}>{children}</tr>
  ),
  Cell: ({ children, className }: { children: ReactNode; className?: string }) => (
    <td className={cn("px-4 py-3 align-middle text-ink dark:text-slate-200", className)}>{children}</td>
  ),
  Th: ({ children, className }: { children: ReactNode; className?: string }) => (
    <th scope="col" className={cn("px-4 py-2.5 font-semibold", className)}>
      {children}
    </th>
  )
};

export function DemoBadge({ label = "DEMO" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-amber-400/70 bg-amber-50 px-1.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-amber-800 dark:border-warning/40 dark:bg-warning/10 dark:text-amber-300">
      {label}
    </span>
  );
}

export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-2">
      <h2 className="text-sm font-bold text-ink dark:text-white">{children}</h2>
      {hint ? <p className="mt-0.5 text-xs text-muted dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}
