"use client";

interface Point {
  label: string;
  value: number;
}

export function LineChart({
  data,
  color = "#1350A6",
  ariaLabel,
  valueSuffix = ""
}: {
  data: Point[];
  color?: string;
  ariaLabel: string;
  valueSuffix?: string;
}) {
  const width = 340;
  const height = 160;
  const pad = { left: 30, right: 10, top: 14, bottom: 24 };
  const max = Math.max(...data.map((point) => point.value), 1);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;
  const points = data.map((point, index) => ({
    x: pad.left + index * step,
    y: pad.top + innerH - (point.value / max) * innerH,
    ...point
  }));
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${pad.left},${pad.top + innerH} ${line} ${pad.left + innerW},${pad.top + innerH}`;

  return (
    <figure role="img" aria-label={ariaLabel} className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + innerH * ratio}
            y2={pad.top + innerH * ratio}
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="3 4"
          />
        ))}
        <polygon points={area} fill={color} fillOpacity="0.1" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="3" fill={color} stroke="#FFFFFF" strokeWidth="1.2">
              <title>{`${point.label}: ${point.value}${valueSuffix}`}</title>
            </circle>
            <text
              x={point.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="7"
              fill="currentColor"
              opacity="0.65"
            >
              {point.label}
            </text>
          </g>
        ))}
        <text x={pad.left - 4} y={pad.top + 4} textAnchor="end" fontSize="7" fill="currentColor" opacity="0.55">
          {max}
        </text>
        <text x={pad.left - 4} y={pad.top + innerH} textAnchor="end" fontSize="7" fill="currentColor" opacity="0.55">
          0
        </text>
      </svg>
      <figcaption className="sr-only">
        {data.map((point) => `${point.label}: ${point.value}${valueSuffix}`).join(", ")}
      </figcaption>
    </figure>
  );
}

export function BarChart({
  data,
  color = "#2F80ED",
  ariaLabel,
  valueSuffix = ""
}: {
  data: Point[];
  color?: string;
  ariaLabel: string;
  valueSuffix?: string;
}) {
  const width = 340;
  const height = 160;
  const pad = { left: 30, right: 10, top: 14, bottom: 24 };
  const max = Math.max(...data.map((point) => point.value), 1);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / data.length;
  const barW = Math.min(24, slot * 0.55);

  return (
    <figure role="img" aria-label={ariaLabel} className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full">
        {[0, 0.5, 1].map((ratio) => (
          <line
            key={ratio}
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + innerH * ratio}
            y2={pad.top + innerH * ratio}
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="3 4"
          />
        ))}
        {data.map((point, index) => {
          const barH = (point.value / max) * innerH;
          const x = pad.left + slot * index + (slot - barW) / 2;
          const y = pad.top + innerH - barH;
          return (
            <g key={point.label}>
              <rect x={x} y={y} width={barW} height={Math.max(barH, 1)} rx="4" fill={color} opacity="0.85">
                <title>{`${point.label}: ${point.value}${valueSuffix}`}</title>
              </rect>
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                fontSize="7"
                fill="currentColor"
                opacity="0.65"
              >
                {point.label}
              </text>
            </g>
          );
        })}
        <text x={pad.left - 4} y={pad.top + 4} textAnchor="end" fontSize="7" fill="currentColor" opacity="0.55">
          {max}
        </text>
      </svg>
      <figcaption className="sr-only">
        {data.map((point) => `${point.label}: ${point.value}${valueSuffix}`).join(", ")}
      </figcaption>
    </figure>
  );
}

export function Sparkline({
  values,
  color = "#2F80ED",
  ariaLabel
}: {
  values: number[];
  color?: string;
  ariaLabel: string;
}) {
  const width = 120;
  const height = 34;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const points = values
    .map((value, index) => {
      const x = values.length > 1 ? (index / (values.length - 1)) * width : width / 2;
      const y = height - ((value - min) / Math.max(max - min, 1)) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-8 w-28" role="img" aria-label={ariaLabel}>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
    </svg>
  );
}

export function DonutChart({
  data,
  centerValue,
  centerLabel,
  ariaLabel
}: {
  data: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
  ariaLabel: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <figure role="img" aria-label={ariaLabel} className="flex flex-col items-center gap-3">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="14" />
          {data.map((item) => {
            const length = (item.value / total) * circumference;
            const dash = `${length} ${circumference - length}`;
            const element = (
              <circle
                key={item.label}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="14"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              >
                <title>{`${item.label}: ${item.value}`}</title>
              </circle>
            );
            offset += length;
            return element;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-ink dark:text-white">{centerValue}</span>
          <span className="max-w-24 text-center text-[0.6rem] leading-tight text-muted dark:text-slate-400">
            {centerLabel}
          </span>
        </div>
      </div>
      <figcaption className="grid w-full grid-cols-1 gap-1.5">
        {data.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-2 text-[0.68rem]">
            <span className="flex min-w-0 items-center gap-1.5 text-muted dark:text-slate-400">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="font-semibold tabular-nums text-ink dark:text-slate-200">{item.value}</span>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}

export function HorizontalBars({
  data,
  ariaLabel
}: {
  data: { label: string; value: number; color?: string }[];
  ariaLabel: string;
}) {
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <figure role="img" aria-label={ariaLabel} className="space-y-3">
      {data.map((item) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-2 text-[0.68rem]">
            <span className="text-ink dark:text-slate-200">{item.label}</span>
            <span className="font-semibold tabular-nums text-muted dark:text-slate-400">{item.value}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.round((item.value / max) * 100)}%`,
                backgroundColor: item.color ?? "#1350A6"
              }}
            />
          </div>
        </div>
      ))}
      <figcaption className="sr-only">
        {data.map((item) => `${item.label}: ${item.value}`).join(", ")}
      </figcaption>
    </figure>
  );
}
