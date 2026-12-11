import { useEffect, useState, type FC } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/page-header";
import SecureOverview from "./Overview";
import SecureIdentity from "./Identity";
import SecureSecrets from "./Secrets";
import SecurePolicies from "./Policies";
import SecureAudit from "./Audit";
import { UsersPanel } from "@/pages/Users";
import { RolesPanel } from "@/pages/Roles";

type SecureTab =
  | "overview"
  | "users"
  | "roles"
  | "identity"
  | "secrets"
  | "policies"
  | "audit";

const VALID_TABS: SecureTab[] = [
  "overview",
  "users",
  "roles",
  "identity",
  "secrets",
  "policies",
  "audit",
];

const TAB_LABELS: Record<SecureTab, string> = {
  overview: "Overview",
  users: "Users",
  roles: "Roles",
  identity: "Identity",
  secrets: "Secrets",
  policies: "Policies",
  audit: "Audit",
};

function isSecureTab(value: string | null): value is SecureTab {
  return !!value && (VALID_TABS as string[]).includes(value);
}

const Secure: FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: SecureTab = isSecureTab(rawTab) ? rawTab : "overview";

  // strip invalid tab params from URL
  useEffect(() => {
    if (rawTab && !isSecureTab(rawTab)) {
      const next = new URLSearchParams(searchParams);
      next.delete("tab");
      setSearchParams(next, { replace: true });
    }
  }, [rawTab, searchParams, setSearchParams]);

  const onTabChange = (next: string) => {
    const params = new URLSearchParams(searchParams);
    if (next === "overview") {
      params.delete("tab");
    } else {
      params.set("tab", next);
    }
    setSearchParams(params, { replace: true });
  };

  // SecureIdentity 仍按既有契约接收 invite 控制属性。
  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-5 md:px-7 md:py-6">
      <PageHeader
        eyebrow="workspace / security"
        title={tab === "overview" ? "Secure" : TAB_LABELS[tab]}
        sub="Control identity, users, roles, secrets, policies and audit trails across this workspace."
      />

      <Tabs value={tab} onValueChange={onTabChange} className="w-full">
        {/* 宽屏时分区切换在左侧上下文栏；窄屏用这一行标签。 */}
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0 md:hidden">
          {VALID_TABS.map((t) => (
            <TabsTrigger
              key={t}
              value={t}
              className="h-8 flex-none rounded-none border-0 border-b-2 border-transparent px-2 text-[13px] text-fg-muted shadow-none data-[state=active]:border-brand-signal data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              {TAB_LABELS[t]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-4 md:mt-0">
          <SecureOverview onNavigate={(t) => onTabChange(t)} />
        </TabsContent>
        <TabsContent value="users" className="mt-4 md:mt-0">
          <UsersPanel headless />
        </TabsContent>
        <TabsContent value="roles" className="mt-4 md:mt-0">
          <RolesPanel headless />
        </TabsContent>
        <TabsContent value="identity" className="mt-4 md:mt-0">
          <SecureIdentity
            inviteOpen={inviteOpen}
            onInviteOpenChange={setInviteOpen}
          />
        </TabsContent>
        <TabsContent value="secrets" className="mt-4 md:mt-0">
          <SecureSecrets />
        </TabsContent>
        <TabsContent value="policies" className="mt-4 md:mt-0">
          <SecurePolicies />
        </TabsContent>
        <TabsContent value="audit" className="mt-4 md:mt-0">
          <SecureAudit />
        </TabsContent>
      </Tabs>
    </section>
  );
};

export default Secure;
