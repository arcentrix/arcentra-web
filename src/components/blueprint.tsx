/**
 * 页面共享基元（灰调上下文外壳版）。
 *
 * 约定：
 * - 面板圆角 8px，靠 1px 边框分层，不加阴影。
 * - 等宽（Geist Mono）只用于 ID、哈希、分支名、时长和指标值。
 * - 状态一律「小圆点 + 文字」，不用药丸底色；强调色只给运行中和当前项。
 */

import type { CSSProperties, ReactNode } from "react";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────────────────────── StatusDot ─────────────────────────
   6×6 状态圆点。`running` 取品牌信号色，其余取语义强调色。 */
export type DotTone = "ok" | "info" | "warn" | "fail" | "running" | "muted";

const DOT_COLOR: Record<DotTone, string> = {
  ok: "var(--accent-success)",
  info: "var(--accent-info)",
  warn: "var(--accent-warn)",
  fail: "var(--accent-danger)",
  running: "var(--brand-signal)",
  muted: "var(--fg-subtle)",
};

export function StatusDot({
  tone = "ok",
  pulse,
  size = 6,
  className,
}: {
  tone?: DotTone;
  pulse?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-block shrink-0 rounded-full", pulse && "pulse-dot", className)}
      style={{ width: size, height: size, background: DOT_COLOR[tone] }}
    />
  );
}

/* ──────────────────────── StatusBadge ────────────────────────
   小圆点加文字的状态标记，和构建历史的圆点同一套语义。 */
export type BadgeTone = "ok" | "fail" | "running" | "warn" | "info" | "muted";

const BADGE_DEF: Record<BadgeTone, { fg: string; label: string }> = {
  ok: { fg: "var(--accent-success)", label: "Passed" },
  fail: { fg: "var(--accent-danger)", label: "Failed" },
  running: { fg: "var(--brand-signal)", label: "Running" },
  warn: { fg: "var(--accent-warn)", label: "Queued" },
  info: { fg: "var(--accent-info)", label: "Info" },
  muted: { fg: "var(--fg-subtle)", label: "—" },
};

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: BadgeTone;
  /** 覆盖默认文案。 */
  children?: ReactNode;
  /** 旧接口保留：新样式只用圆点，不再画图标。 */
  icon?: LucideIcon | null;
  className?: string;
}) {
  const def = BADGE_DEF[tone];
  const hollow = tone === "warn" || tone === "muted";
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 text-[12.5px] font-medium text-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "inline-block size-[7px] shrink-0 rounded-full",
          tone === "running" && "pulse-dot",
        )}
        style={
          hollow
            ? { boxShadow: `inset 0 0 0 1.5px ${def.fg}` }
            : { background: def.fg }
        }
      />
      <span style={tone === "fail" ? { color: def.fg } : undefined}>
        {children ?? def.label}
      </span>
    </span>
  );
}

/* ─────────────────────────── Panel ───────────────────────────
   通用面板：8px 圆角，1px 边框，无阴影。 */
export function Panel({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn("overflow-hidden rounded-lg border border-border bg-background", className)}
      style={style}
    >
      {children}
    </div>
  );
}

/* ──────────────────────── PanelHeader ────────────────────────
   面板顶部条：标题 + 可选等宽副标题 + 右侧操作。 */
export function PanelHeader({
  title,
  sub,
  action,
  className,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 border-b border-border px-4 py-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold leading-tight tracking-[-0.01em]">
          {title}
        </h2>
        {sub && (
          <div className="mt-0.5 truncate font-mono text-[12px] text-fg-muted">
            {sub}
          </div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ──────────────────────────  MetaRow ─────────────────────────
   标签 / 值行。用于 Deploy 环境卡、Account、ProjectDetail 等。
   标签为等宽大写小字，值右对齐（默认等宽）。 */
export function MetaRow({
  label,
  value,
  mono = true,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <span className="text-[12px] text-fg-subtle">
        {label}
      </span>
      <span
        className={cn(
          "min-w-0 truncate text-right text-[13px] text-foreground",
          mono && "font-mono",
        )}
      >
        {value}
      </span>
    </div>
  );
}

/* ─────────────────────── SectionEyebrow ──────────────────────
   面板内 / 区块内的小标，带 ▸ 前缀。页面级标题请用 <PageHeader>。 */
export function SectionEyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("eyebrow eyebrow-arrow", className)}>{children}</div>;
}

/* ───────────────────────── FilterPill ────────────────────────
   筛选按钮：28px 高，未选中无边框，选中时浅底 + 1px 内描边（同预览）。 */
export function FilterPill({
  active,
  label,
  count,
  dotTone,
  onClick,
  className,
}: {
  active?: boolean;
  label: ReactNode;
  count?: number | string;
  dotTone?: DotTone;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors",
        active
          ? "bg-hover text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]"
          : "text-fg-muted hover:bg-hover hover:text-foreground",
        className,
      )}
    >
      {dotTone && <StatusDot tone={dotTone} />}
      {label}
      {count != null && (
        <span className="tabular-nums text-fg-subtle">{count}</span>
      )}
    </button>
  );
}

/* ───────────────────────── TabButtons ────────────────────────
   页内分组切换，外观同 FilterPill。用 role=tablist 语义。 */
export function TabButtons<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { id: T; label: ReactNode; count?: number | string }[];
  value: T;
  onChange: (next: T) => void;
  /** 无障碍名称。 */
  label: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex flex-wrap gap-1", className)}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors",
              active
                ? "bg-hover text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]"
                : "text-fg-muted hover:bg-hover hover:text-foreground",
            )}
          >
            {item.label}
            {item.count != null && (
              <span className="tabular-nums text-fg-subtle">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────────────── StatStrip ─────────────────────────
   指标条：一个带边框的格子，格与格之间 1px 分隔线（同预览项目概览）。
   标签 12px 浅灰，数值 22px 常规字重；只有版本号这类值才用等宽。 */
export interface StatItem {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  /** 值用等宽字体（版本号、哈希等）。 */
  mono?: boolean;
}

export function StatStrip({
  items,
  loading,
  label,
  className,
}: {
  items: StatItem[];
  loading?: boolean;
  /** 无障碍名称。 */
  label?: string;
  className?: string;
}) {
  return (
    <dl
      aria-label={label}
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:[grid-template-columns:repeat(var(--stat-cols),minmax(0,1fr))]",
        className,
      )}
      style={{ "--stat-cols": items.length } as CSSProperties}
    >
      {items.map((item, index) => (
        <div key={index} className="min-w-0 bg-background px-4 py-3.5">
          <dt className="text-[12px] text-fg-subtle">{item.label}</dt>
          <dd
            className={cn(
              "mt-0.5 truncate text-[22px] font-medium leading-tight tabular-nums text-foreground",
              item.mono && "font-mono text-[18px] leading-[1.5]",
            )}
          >
            {loading ? (
              <span className="inline-block h-[22px] w-16 animate-pulse rounded bg-hover align-middle" />
            ) : (
              item.value
            )}
          </dd>
          {item.hint != null && !loading && (
            <dd className="mt-0.5 truncate text-[12px] text-fg-muted">{item.hint}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/* ─────────────────────────── Notice ──────────────────────────
   页内提示条：细边框 + 极浅底色 + 圆点，文字保持正文色，不整块染色。 */
const NOTICE_COLOR: Record<"info" | "warn" | "fail" | "ok", string> = {
  info: "var(--accent-info)",
  warn: "var(--accent-warn)",
  fail: "var(--accent-danger)",
  ok: "var(--accent-success)",
};

export function Notice({
  tone = "info",
  children,
  action,
  role,
  className,
}: {
  tone?: "info" | "warn" | "fail" | "ok";
  children: ReactNode;
  action?: ReactNode;
  role?: "alert" | "status";
  className?: string;
}) {
  const color = NOTICE_COLOR[tone];
  return (
    <div
      role={role}
      className={cn(
        "flex flex-wrap items-start gap-x-2.5 gap-y-2 rounded-lg border px-4 py-3 text-[13px] text-foreground",
        className,
      )}
      style={{
        borderColor: `color-mix(in oklab, ${color} 35%, var(--border))`,
        background: `color-mix(in oklab, ${color} 6%, var(--background))`,
      }}
    >
      <span
        aria-hidden
        className="mt-[6px] inline-block size-[7px] shrink-0 rounded-full"
        style={{ background: color }}
      />
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* 原生 <select> 与文字链接的统一样式。 */
export const nativeSelectClass =
  "h-7 rounded-md border border-border-strong bg-background px-2 text-[12.5px] text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 disabled:opacity-50";

export const textLinkClass =
  "text-fg-muted underline-offset-4 transition-colors hover:text-foreground hover:underline";

/* ───────────────────────── ColumnHead ────────────────────────
   表格列头文字样式：等宽 10.5px 大写、0.06em 字距。
   用法：<TableHead><ColumnHead>Pipeline</ColumnHead></TableHead> 或
   直接给 TableHead 加 className="font-mono text-[10.5px] ..." */
export function ColumnHead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-[12px] font-medium text-fg-subtle",
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ──────────────────────── SettingsCard ───────────────────────
   设置页区块卡：Panel + 标题头（16px display 标题 + 副标题）+ 主体。
   对应交付包 prototypes/dashboard/Settings.jsx 的 SettingsCard。 */
export function SettingsCard({
  title,
  sub,
  action,
  children,
  className,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Panel className={className}>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-[18px]">
        <div className="min-w-0">
          <h3 className="display text-[16px] font-semibold leading-tight tracking-[-0.01em]">
            {title}
          </h3>
          {sub && <p className="mt-1 text-[12.5px] text-fg-muted">{sub}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-5">{children}</div>
    </Panel>
  );
}

/* ───────────────────────────  FormRow ────────────────────────
   设置页标签/控件成对行：左 200px 标签 + 提示，右控件，行间细分隔线。
   对应交付包 Settings.jsx 的 FormRow。 */
export function FormRow({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid items-center gap-6 border-b py-3.5 last:border-b-0 [grid-template-columns:200px_1fr]",
        className,
      )}
    >
      <div className="min-w-0">
        <div className="text-[13px] font-medium">{label}</div>
        {hint && <div className="mt-0.5 text-[12px] text-fg-subtle">{hint}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
