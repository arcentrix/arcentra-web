import { useCallback, useEffect, useMemo, useState, type FC } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Download, ScrollText, Search, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { Apis } from "@/api";
import { auditSeverity, type AuditLog } from "@/api/audit";

dayjs.extend(relativeTime);

interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  resource: string;
  time: string;
  createdAt?: string;
  result: string;
  severity: "info" | "warning" | "critical";
}

const PAGE_SIZE = 100;

function toEvent(log: AuditLog): AuditEvent {
  const resource = log.resourceId
    ? `${log.resourceType || "resource"}:${log.resourceId}`
    : log.resourceType || "—";
  const created = log.createdAt ? dayjs(log.createdAt) : null;
  return {
    id: log.logId,
    actor: log.actorUsername || log.actorUserId || "system",
    action: log.action,
    resource,
    time: created?.isValid() ? created.fromNow() : "—",
    createdAt: log.createdAt,
    result: log.result,
    severity: auditSeverity(log.result),
  };
}

function isPermissionChange(e: AuditEvent) {
  return /^(role|member|team|user|permission|policy)[:.]/.test(e.action);
}

function isSecretAccess(e: AuditEvent) {
  return /^secret[:.]/.test(e.action);
}

function csvCell(value: string) {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function exportCsv(events: AuditEvent[]) {
  const header = ["time", "actor", "action", "resource", "result"];
  const rows = events.map((e) =>
    [e.createdAt ?? "", e.actor, e.action, e.resource, e.result]
      .map(csvCell)
      .join(","),
  );
  const blob = new Blob([[header.join(","), ...rows].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `audit-log-${dayjs().format("YYYYMMDD-HHmmss")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function severityBadge(severity: AuditEvent["severity"]) {
  if (severity === "critical")
    return (
      <Badge variant="critical" className="gap-1">
        <ShieldAlert className="h-3 w-3" />
        Critical
      </Badge>
    );
  if (severity === "warning")
    return (
      <Badge variant="warning" className="gap-1">
        <ShieldAlert className="h-3 w-3" />
        Warning
      </Badge>
    );
  return <Badge variant="secondary">Info</Badge>;
}

interface EventsTableProps {
  events: AuditEvent[];
  loading: boolean;
  error: string | null;
  emptyText: string;
  onRetry: () => void;
}

function EventsTable({
  events,
  loading,
  error,
  emptyText,
  onRetry,
}: EventsTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Actor</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Resource</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Severity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="font-medium">{event.actor}</TableCell>
              <TableCell>
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                  {event.action}
                </code>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {event.resource}
              </TableCell>
              <TableCell
                className="text-sm text-muted-foreground"
                title={event.createdAt}
              >
                {event.time}
              </TableCell>
              <TableCell>{severityBadge(event.severity)}</TableCell>
            </TableRow>
          ))}
          {events.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={5}
                className="py-8 text-center text-sm text-muted-foreground"
              >
                {loading ? (
                  "Loading audit events…"
                ) : error ? (
                  <span className="inline-flex items-center gap-2">
                    {error}
                    <Button size="sm" variant="outline" onClick={onRetry}>
                      Retry
                    </Button>
                  </span>
                ) : (
                  emptyText
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

const SecureAudit: FC = () => {
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState<string>("all");
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await Apis.audit.listAuditLogs(
        { pageNum: 1, pageSize: PAGE_SIZE },
        { silence: true },
      );
      setEvents(res.list.map(toEvent));
      setTotal(res.total);
    } catch {
      setError("Could not load audit events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      const matchQuery =
        !q ||
        [e.actor, e.action, e.resource].some((v) =>
          v.toLowerCase().includes(q),
        );
      const matchSeverity = severity === "all" || e.severity === severity;
      return matchQuery && matchSeverity;
    });
  }, [events, query, severity]);

  const permissionEvents = useMemo(
    () => events.filter(isPermissionChange),
    [events],
  );
  const secretEvents = useMemo(() => events.filter(isSecretAccess), [events]);

  return (
    <Tabs defaultValue="events" className="w-full">
      <TabsList>
        <TabsTrigger value="events">Events</TabsTrigger>
        <TabsTrigger value="permissions">Permission Changes</TabsTrigger>
        <TabsTrigger value="secret-access">Secret Access</TabsTrigger>
        <TabsTrigger value="token-usage">Token Usage</TabsTrigger>
      </TabsList>

      <TabsContent value="events" className="mt-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter actor, action or resource…"
              className="pl-8"
            />
          </div>
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All severities</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">
            {total > events.length
              ? `Latest ${events.length} of ${total}`
              : `${events.length} events`}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto gap-1.5"
            disabled={filtered.length === 0}
            onClick={() => exportCsv(filtered)}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>

        <EventsTable
          events={filtered}
          loading={loading}
          error={error}
          emptyText="No events match your filters."
          onRetry={load}
        />
      </TabsContent>

      <TabsContent value="permissions" className="mt-4">
        <EventsTable
          events={permissionEvents}
          loading={loading}
          error={error}
          emptyText="No role, member or policy changes in the latest events."
          onRetry={load}
        />
      </TabsContent>

      <TabsContent value="secret-access" className="mt-4">
        <EventsTable
          events={secretEvents}
          loading={loading}
          error={error}
          emptyText="No secret events in the latest events."
          onRetry={load}
        />
      </TabsContent>

      <TabsContent value="token-usage" className="mt-4">
        <PlaceholderPanel
          icon={ScrollText}
          title="Token usage"
          description="Per-token usage with rate limits, scopes and last seen timestamps."
        />
      </TabsContent>
    </Tabs>
  );
};

export default SecureAudit;
