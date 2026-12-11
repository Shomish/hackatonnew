import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  plate?: boolean;
  wordmark?: boolean;
  subtitle?: string;
  className?: string;
  tone?: "light" | "dark";
}

export function LogoMark({
  size = 40,
  plate = true,
  tone = "dark",
  className
}: {
  size?: number;
  plate?: boolean;
  tone?: "light" | "dark";
  className?: string;
}) {
  const fill = tone === "light" ? "#FFFFFF" : "#FFFFFF";
  const center = plate ? "#0A2A5E" : tone === "light" ? "#1350A6" : "#0A2A5E";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Ainyred"
      className={className}
    >
      {plate ? <rect width="48" height="48" rx="12" fill="#0A2A5E" /> : null}
      <g fill={fill}>
        <path d="M24 5.5 30.5 13 24 20.5 17.5 13Z" />
        <path d="M42.5 24 35 30.5 27.5 24 35 17.5Z" />
        <path d="M24 42.5 17.5 35 24 27.5 30.5 35Z" />
        <path d="M5.5 24 13 17.5 20.5 24 13 30.5Z" />
      </g>
      <path d="M24 18.4 29.6 24 24 29.6 18.4 24Z" fill={center} />
      <circle cx="24" cy="24" r="2.1" fill={fill} />
      <circle cx="24" cy="24" r="7.2" fill="none" stroke={fill} strokeOpacity="0.35" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo({
  size = 36,
  plate = true,
  wordmark = true,
  subtitle,
  className,
  tone = "light"
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} plate={plate} tone={tone} />
      {wordmark ? (
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              "truncate text-[1.05rem] font-bold tracking-tight",
              tone === "light" ? "text-white" : "text-ink dark:text-white"
            )}
          >
            Ainy<span className="font-semibold">red</span>
          </span>
          {subtitle ? (
            <span className="mt-1 truncate text-[0.62rem] font-medium uppercase tracking-[0.14em] text-white/60">
              {subtitle}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
