import { useEffect, useState, type FC } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  FileLock2,
  KeyRound,
  ShieldAlert,
  Users2,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Apis } from "@/api";
import { auditSeverity, type AuditLog } from "@/api/audit";

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: "success" | "warning" | "critical" | "info";
}

const TONE_RING: Record<NonNullable<MetricCardProps["tone"]>, string> = {
  success: "text-emerald-500",
  warning: "text-amber-500",
  critical: "text-rose-500",
  info: "text-sky-500",
};

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "info",
}: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
        <Icon className={cn("h-4 w-4", TONE_RING[tone])} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

interface EntryCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
  tone: "emerald" | "sky" | "amber" | "violet";
  meta?: string;
}

const TONE_BG: Record<EntryCardProps["tone"], string> = {
  emerald: "bg-emerald-500/10 text-emerald-500",
  sky: "bg-sky-500/10 text-sky-500",
  amber: "bg-amber-500/10 text-amber-500",
  violet: "bg-violet-500/10 text-violet-500",
};

function EntryCard({
  icon: Icon,
  title,
  description,
  onClick,
  tone,
  meta,
}: EntryCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-start gap-4 rounded-lg border bg-card p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm cursor-pointer"
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-md",
          TONE_BG[tone],
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold">{title}</h3>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
        </div>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        {meta && (
          <div className="mt-3 text-xs text-muted-foreground">{meta}</div>
        )}
      </div>
    </button>
  );
}

dayjs.extend(relativeTime);

interface RecentEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
  severity: "info" | "warning" | "critical";
}

interface OverviewData {
  users?: number;
  secrets?: number;
  auditTotal?: number;
  recent: RecentEvent[];
  flagged: RecentEvent[];
}

const RECENT_WINDOW = 100;

function toRecent(log: AuditLog): RecentEvent {
  const created = log.createdAt ? dayjs(log.createdAt) : null;
  return {
    id: log.logId,
    actor: log.actorUsername || log.actorUserId || "system",
    action: log.action,
    target: log.resourceId
      ? `${log.resourceType}:${log.resourceId}`
      : log.resourceType || "",
    time: created?.isValid() ? created.fromNow() : "—",
    severity: auditSeverity(log.result),
  };
}

function display(value?: number) {
  return value === undefined ? "—" : String(value);
}

function useOverviewData() {
  const [data, setData] = useState<OverviewData>({ recent: [], flagged: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void Promise.allSettled([
      Apis.user_management.listUsers(1, 1, undefined, { silence: true }),
      Apis.secret.listSecrets({ pageNum: 1, pageSize: 1 }, { silence: true }),
      Apis.audit.listAuditLogs(
        { pageNum: 1, pageSize: RECENT_WINDOW },
        { silence: true },
      ),
    ]).then(([users, secrets, audit]) => {
      if (cancelled) return;
      const events =
        audit.status === "fulfilled" ? audit.value.list.map(toRecent) : [];
      setData({
        users: users.status === "fulfilled" ? users.value.count : undefined,
        secrets:
          secrets.status === "fulfilled" ? secrets.value.total : undefined,
        auditTotal:
          audit.status === "fulfilled" ? audit.value.total : undefined,
        recent: events.slice(0, 5),
        flagged: events.filter((e) => e.severity !== "info").slice(0, 3),
      });
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, loading };
}

function severityBadge(severity: "info" | "warning" | "critical") {
  switch (severity) {
    case "critical":
      return (
        <Badge variant="critical" className="gap-1">
          <ShieldAlert className="h-3 w-3" />
          Critical
        </Badge>
      );
    case "warning":
      return (
        <Badge variant="warning" className="gap-1">
          <ShieldAlert className="h-3 w-3" />
          Warning
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" className="gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Info
        </Badge>
      );
  }
}

interface SecureOverviewProps {
  onNavigate: (tab: "identity" | "secrets" | "policies" | "audit") => void;
}

const SecureOverview: FC<SecureOverviewProps> = ({ onNavigate }) => {
  const { data, loading } = useOverviewData();
  const flaggedCount = data.flagged.length;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Members"
          value={display(data.users)}
          hint="Registered users"
          icon={Users2}
          tone="info"
        />
        <MetricCard
          label="Workspace Secrets"
          value={display(data.secrets)}
          hint="Stored encrypted by Arcentra"
          icon={KeyRound}
          tone="warning"
        />
        <MetricCard
          label="Audit Events"
          value={display(data.auditTotal)}
          hint="Recorded in total"
          icon={Activity}
          tone="success"
        />
        <MetricCard
          label="Denied or Failed"
          value={
            loading
              ? "—"
              : String(
                  data.recent.length === 0 && data.auditTotal === undefined
                    ? "—"
                    : flaggedCount,
                )
          }
          hint={`In the latest ${RECENT_WINDOW} events`}
          icon={ShieldAlert}
          tone="critical"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <EntryCard
          icon={Users2}
          title="Identity & Access"
          description="Manage users, teams, roles, service accounts and tokens."
          tone="sky"
          meta={data.users === undefined ? undefined : `${data.users} users`}
          onClick={() => onNavigate("identity")}
        />
        <EntryCard
          icon={KeyRound}
          title="Secrets Vault"
          description="Workspace secrets, providers, sync status and rotation schedule."
          tone="amber"
          meta={
            data.secrets === undefined ? undefined : `${data.secrets} secrets`
          }
          onClick={() => onNavigate("secrets")}
        />
        <EntryCard
          icon={FileLock2}
          title="Policy Guard"
          description="Define access rules, deployment gates and approval flows."
          tone="violet"
          onClick={() => onNavigate("policies")}
        />
        <EntryCard
          icon={Activity}
          title="Audit Trail"
          description="Permission changes, secret access and sensitive platform activity."
          tone="emerald"
          meta={
            data.auditTotal === undefined
              ? undefined
              : `${data.auditTotal} events recorded`
          }
          onClick={() => onNavigate("audit")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Recent Security Events</CardTitle>
              <CardDescription>
                The latest activity across the workspace.
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={() => onNavigate("audit")}
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {data.recent.length === 0 && (
                <li className="py-2.5 text-sm text-muted-foreground">
                  {loading ? "Loading…" : "No audit events yet."}
                </li>
              )}
              {data.recent.map((event) => (
                <li
                  key={event.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-medium">{event.actor}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      {event.action}{" "}
                    </span>
                    <span className="font-medium">{event.target}</span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {event.time}
                  </span>
                  {severityBadge(event.severity)}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk Queue</CardTitle>
            <CardDescription>
              Denied or failed actions from recent audit events.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {data.flagged.length === 0 && (
              <div className="text-sm text-muted-foreground">
                {loading ? "Loading…" : "Nothing needs your attention."}
              </div>
            )}
            {data.flagged.map((risk) => (
              <button
                key={risk.id}
                type="button"
                onClick={() => onNavigate("audit")}
                className="group flex items-start gap-3 rounded-md border p-3 text-left transition-colors hover:bg-accent/40 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="line-clamp-2 text-sm font-medium">
                      {risk.actor} · {risk.action}
                    </div>
                    {severityBadge(risk.severity)}
                  </div>
                  <div className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                    {risk.target || "—"} · {risk.time}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SecureOverview;
