/**
 * Settings —— 左侧分区导航 + 右侧分区主体的单页配置中心。
 * 各分区复用既有功能页（headless 模式），独立路由仍可单独访问。
 */

import { type FC } from "react";
import { useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import GeneralSettingsPage from "@/pages/GeneralSettings";
import NotificationsPage from "@/pages/Settings/Notifications";
import IdentityPage from "@/pages/Identity";
import StoragePage from "@/pages/Settings/Storage";
import SystemInfoPage from "@/pages/Settings/SystemInfo";

type SectionId =
  "storage" | "general" | "notifications" | "identity" | "system" | "tokens";

interface SectionDef {
  id: SectionId;
  label: string;
}

const SECTIONS: SectionDef[] = [
  { id: "general", label: "General" },
  { id: "storage", label: "Storage" },
  { id: "notifications", label: "Notifications" },
  { id: "identity", label: "Identity" },
  { id: "system", label: "System info" },
  { id: "tokens", label: "API tokens" },
];

const VALID_SECTIONS = SECTIONS.map((s) => s.id);

function isSection(value: string | null): value is SectionId {
  return !!value && (VALID_SECTIONS as string[]).includes(value);
}

const SettingsPage: FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSection = searchParams.get("section");
  const section: SectionId = isSection(rawSection) ? rawSection : "general";

  const onSelect = (next: SectionId) => {
    const params = new URLSearchParams(searchParams);
    if (next === "general") params.delete("section");
    else params.set("section", next);
    setSearchParams(params, { replace: true });
  };

  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-5 md:px-7 md:py-6">
      <PageHeader
        eyebrow="workspace / configuration"
        title="Settings"
        sub="Platform-wide preferences, integrations and runtime behavior."
      />

      <div className="flex flex-col gap-4">
        {/* 宽屏时分区切换在左侧上下文栏；窄屏用这一行。 */}
        <nav
          className="-mt-2 flex gap-1 overflow-x-auto border-b border-border md:hidden"
          aria-label="Settings sections"
        >
          {SECTIONS.map(({ id, label }) => {
            const active = id === section;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "h-8 shrink-0 cursor-pointer border-b-2 px-2 text-[13px] transition-colors",
                  active
                    ? "border-brand-signal text-foreground"
                    : "border-transparent text-fg-muted hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {section === "storage" && <StoragePage headless />}
          {section === "general" && <GeneralSettingsPage headless />}
          {section === "notifications" && <NotificationsPage headless />}
          {section === "identity" && <IdentityPage headless />}
          {section === "system" && <SystemInfoPage headless />}
          {section === "tokens" && (
            <PlaceholderPanel
              icon={KeyRound}
              title="API tokens"
              description="Issue and revoke personal and workspace API tokens, scope their permissions and review last-used activity. API not yet available."
            />
          )}
        </div>
      </div>
    </section>
  );
};

export default SettingsPage;
