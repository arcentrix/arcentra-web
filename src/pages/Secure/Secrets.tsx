import { useCallback, useEffect, useState, type FC } from "react";
import { Cloud, KeyRound, RefreshCw, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { Apis } from "@/api";
import type { SecretMeta } from "@/api/secret";

const SECRET_TYPE_LABEL: Record<string, string> = {
  password: "Password",
  token: "Token",
  ssh_key: "SSH key",
  env: "Environment variable",
};

function scopeLabel(secret: SecretMeta) {
  if (!secret.scope) return "Workspace";
  const scope = secret.scope.charAt(0).toUpperCase() + secret.scope.slice(1);
  return secret.scopeId ? `${scope} · ${secret.scopeId}` : scope;
}

function statusBadge(secret: SecretMeta) {
  return secret.isEnabled === 1 ? (
    <Badge variant="success">Enabled</Badge>
  ) : (
    <Badge variant="outline">Disabled</Badge>
  );
}

const SecureSecrets: FC = () => {
  const [secrets, setSecrets] = useState<SecretMeta[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await Apis.secret.listSecrets(
        { pageNum: 1, pageSize: 100 },
        { silence: true },
      );
      setSecrets(res.list);
      setTotal(res.total);
    } catch {
      setError("Could not load secrets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Tabs defaultValue="all" className="w-full">
      <TabsList>
        <TabsTrigger value="all">All Secrets</TabsTrigger>
        <TabsTrigger value="providers">Providers</TabsTrigger>
        <TabsTrigger value="rotation">Rotation</TabsTrigger>
        <TabsTrigger value="usage">Usage</TabsTrigger>
      </TabsList>

      <TabsContent value="all" className="mt-4">
        <div className="grid gap-3">
          {secrets.map((secret) => (
            <Card
              key={secret.secretId}
              className="transition-colors hover:bg-accent/30"
            >
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
                  <KeyRound className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{secret.name}</span>
                    {statusBadge(secret)}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">
                    {SECRET_TYPE_LABEL[secret.secretType] ??
                      (secret.secretType || "Secret")}{" "}
                    · {scopeLabel(secret)}
                    {secret.description ? ` · ${secret.description}` : ""}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {secrets.length === 0 && (
            <div className="rounded-md border py-8 text-center text-sm text-muted-foreground">
              {loading ? (
                "Loading secrets…"
              ) : error ? (
                <span className="inline-flex items-center gap-2">
                  {error}
                  <Button size="sm" variant="outline" onClick={load}>
                    Retry
                  </Button>
                </span>
              ) : (
                "No workspace secrets yet. Project secrets are managed in each project's settings."
              )}
            </div>
          )}
          {total > secrets.length && (
            <div className="text-xs text-muted-foreground">
              Showing {secrets.length} of {total} secrets.
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent value="providers" className="mt-4">
        <PlaceholderPanel
          icon={Cloud}
          title="External secret providers"
          description="Syncing from GCP, AWS, Vault or External Secrets Operator is not available yet. Secrets are stored encrypted by Arcentra."
        />
      </TabsContent>

      <TabsContent value="rotation" className="mt-4">
        <PlaceholderPanel
          icon={RefreshCw}
          title="Rotation schedule"
          description="Automated secret rotation, expiry alerts and renewal jobs are coming soon."
        />
      </TabsContent>

      <TabsContent value="usage" className="mt-4">
        <PlaceholderPanel
          icon={Wrench}
          title="Secret usage map"
          description="See which pipelines, agents and environments consume each secret."
        />
      </TabsContent>
    </Tabs>
  );
};

export default SecureSecrets;
