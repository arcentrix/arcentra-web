import type { RunStatus } from "@/api/pipeline/types";
import { cn } from "@/lib/utils";

/**
 * 7px 运行状态圆点：实心表示有结果，空心环表示尚未开始或被跳过，
 * 运行中用强调色并闪烁。构建历史、面包屑菜单共用。
 */
const DOT: Record<RunStatus, { fill: string; ring: string; pulse?: boolean }> =
  {
    success: { fill: "var(--accent-success)", ring: "var(--accent-success)" },
    failed: { fill: "var(--accent-danger)", ring: "var(--accent-danger)" },
    timeout: { fill: "var(--accent-danger)", ring: "var(--accent-danger)" },
    running: {
      fill: "var(--brand-signal)",
      ring: "var(--brand-signal)",
      pulse: true,
    },
    cancelled: { fill: "var(--fg-subtle)", ring: "var(--fg-subtle)" },
    queued: { fill: "transparent", ring: "var(--brand-signal)" },
    pending: { fill: "transparent", ring: "var(--brand-signal)" },
    paused: { fill: "transparent", ring: "var(--accent-warn)" },
    skipped: { fill: "transparent", ring: "var(--fg-subtle)" },
    unknown: { fill: "transparent", ring: "var(--fg-subtle)" },
  };

export function RunDot({
  status,
  size = 7,
  className,
}: {
  status: RunStatus;
  size?: number;
  className?: string;
}) {
  const def = DOT[status] ?? DOT.unknown;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 rounded-full",
        def.pulse && "pulse-dot",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: def.fill,
        boxShadow: `inset 0 0 0 1.5px ${def.ring}`,
      }}
    />
  );
}

/** 运行编号：纯数字显示成 #128，其余 ID 截短到 8 位。 */
export function runLabel(runId: string) {
  if (/^\d+$/.test(runId)) return `#${runId}`;
  return runId.length > 10 ? runId.slice(0, 8) : runId;
}

/** 构建历史里的相对时间：3m、2h、1d。 */
export function shortAgo(timestamp: number, now = Date.now()) {
  if (!timestamp) return "";
  const ms = timestamp < 1e12 ? timestamp * 1000 : timestamp;
  const minutes = Math.max(0, Math.round((now - ms) / 60000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}
