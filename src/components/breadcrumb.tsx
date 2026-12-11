/**
 * 上下文面包屑：顶部一行细字，标明「我在哪」。
 * 带 ▾ 的段可以点开，在同级对象之间切换（工作区入口、项目、流水线、最近运行）。
 */

import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_LOGO_ICON } from "@/constants/assets";
import { listProjects } from "@/api/project";
import { listPipelines, listRuns } from "@/api/pipeline";
import type { RunStatus } from "@/api/pipeline/types";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShellProvider, useShell } from "@/components/shell/shell-provider";
import { useWorkspaceSections } from "@/components/shell/use-shell-context";
import {
  PROJECT_SECTIONS,
  SECURE_TABS,
  SETTINGS_SECTIONS,
} from "@/components/shell/route-context";
import { RunDot, runLabel, shortAgo } from "@/components/shell/run-dot";

type MenuKind =
  | { type: "workspace" }
  | { type: "projects"; currentId: string }
  | { type: "pipelines"; projectId: string; currentId: string }
  | { type: "runs"; projectId: string; pipelineId: string; currentId?: string };

interface Crumb {
  label: string;
  to?: string;
  mono?: boolean;
  menu?: MenuKind;
}

/** 扁平路由的页面名（不在上下文里单独建模的那些）。 */
const PAGE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/projects": "Projects",
  "/organizations": "Organizations",
  "/build": "Build",
  "/deploy": "Deploy",
  "/observe": "Observe",
  "/agents": "Agents",
  "/users": "Users",
  "/roles": "Roles",
  "/permissions": "Permissions",
  "/access": "Access",
  "/general-settings": "General settings",
  "/settings/notifications": "Notifications",
  "/settings/system-info": "System information",
  "/settings/storage": "Storage",
  "/identity-integration": "Identity",
  "/inbox": "Inbox",
  "/account": "Account",
};

function useCrumbs(): Crumb[] {
  const shell = useShell();
  const { pathname } = useLocation();
  const root: Crumb = {
    label: "Arcentra",
    to: "/",
    menu: { type: "workspace" },
  };
  if (!shell) return [root];
  const route = shell.route;

  switch (route.kind) {
    case "project": {
      const base = `/projects/${encodeURIComponent(route.projectId)}`;
      const crumbs: Crumb[] = [
        root,
        { label: "Projects", to: "/projects" },
        {
          label: shell.projectName ?? "Project",
          to: base,
          menu: { type: "projects", currentId: route.projectId },
        },
      ];
      const section = PROJECT_SECTIONS.find((s) => s.slug === route.section);
      if (section && section.slug) {
        crumbs.push({ label: section.label, to: `${base}/${section.slug}` });
      }
      if (route.pipelineId) {
        crumbs.push({
          label: shell.pipelineName ?? "Pipeline",
          to: `${base}/pipelines/${encodeURIComponent(route.pipelineId)}`,
          mono: true,
          menu: {
            type: "pipelines",
            projectId: route.projectId,
            currentId: route.pipelineId,
          },
        });
        if (route.runId) {
          crumbs.push({
            label: runLabel(route.runId),
            mono: true,
            menu: {
              type: "runs",
              projectId: route.projectId,
              pipelineId: route.pipelineId,
              currentId: route.runId,
            },
          });
        }
      }
      return crumbs;
    }
    case "agent":
      return [
        root,
        { label: "Agents", to: "/agents" },
        { label: shell.agentName ?? "Agent" },
      ];
    case "organization":
      return [
        root,
        { label: "Organizations", to: "/organizations" },
        { label: "Organization settings" },
      ];
    case "secure": {
      const tab = SECURE_TABS.find((t) => t.id === route.tab);
      return [
        root,
        { label: "Secure", to: "/secure" },
        ...(tab && tab.id !== "overview" ? [{ label: tab.label }] : []),
      ];
    }
    case "settings": {
      const section = SETTINGS_SECTIONS.find((s) => s.id === route.section);
      return [
        root,
        { label: "Settings", to: "/settings" },
        ...(section && section.id !== "general"
          ? [{ label: section.label }]
          : []),
      ];
    }
    case "copilot":
      return [root, { label: "Copilot" }, { label: "Read-only analysis" }];
    default: {
      const title = PAGE_TITLES[pathname];
      return title ? [root, { label: title }] : [root];
    }
  }
}

function MenuRow({
  children,
  current,
  meta,
  dot,
  mono,
  onSelect,
}: {
  children: ReactNode;
  current?: boolean;
  meta?: string;
  dot?: RunStatus;
  mono?: boolean;
  onSelect: () => void;
}) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      aria-current={current ? "true" : undefined}
      className="h-8 gap-2 rounded-[5px] px-2 text-[13px]"
    >
      {dot ? (
        <RunDot status={dot} />
      ) : (
        <span aria-hidden className="size-[7px] shrink-0" />
      )}
      <span
        className={cn(
          "truncate",
          mono && "font-mono",
          current && "font-semibold",
        )}
      >
        {children}
      </span>
      {(meta || current) && (
        <span className="ml-auto pl-4 text-xs text-fg-subtle">
          {meta || "current"}
        </span>
      )}
    </DropdownMenuItem>
  );
}

function MenuStatus({ children }: { children: ReactNode }) {
  return <p className="px-2 py-2 text-xs text-fg-subtle">{children}</p>;
}

function WorkspaceMenu() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const sections = useWorkspaceSections();
  return (
    <>
      <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-normal text-fg-subtle">
        Workspace
      </DropdownMenuLabel>
      {sections.map((s) => (
        <MenuRow
          key={s.url}
          current={
            s.url === "/" ? pathname === "/" : pathname.startsWith(s.url)
          }
          onSelect={() => navigate(s.url)}
        >
          {s.title}
        </MenuRow>
      ))}
      <DropdownMenuSeparator className="bg-border" />
      <MenuRow onSelect={() => navigate("/organizations")}>
        Organizations
      </MenuRow>
      <MenuRow onSelect={() => navigate("/account")}>Account</MenuRow>
    </>
  );
}

function ProjectsMenu({ currentId }: { currentId: string }) {
  const navigate = useNavigate();
  const projects = useApiResource("shell:menu:projects", (signal) =>
    listProjects({ pageSize: 20 }, signal),
  );
  const list = projects.data?.list ?? [];
  return (
    <>
      <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-normal text-fg-subtle">
        Projects
      </DropdownMenuLabel>
      {projects.error && !projects.data ? (
        <MenuStatus>Projects unavailable</MenuStatus>
      ) : !projects.data ? (
        <MenuStatus>Loading…</MenuStatus>
      ) : list.length === 0 ? (
        <MenuStatus>No projects</MenuStatus>
      ) : (
        list.map((p) => (
          <MenuRow
            key={p.projectId}
            current={p.projectId === currentId}
            onSelect={() =>
              navigate(`/projects/${encodeURIComponent(p.projectId)}`)
            }
          >
            {p.displayName || p.name}
          </MenuRow>
        ))
      )}
      <DropdownMenuSeparator className="bg-border" />
      <MenuRow onSelect={() => navigate("/projects")}>All projects</MenuRow>
    </>
  );
}

function PipelinesMenu({
  projectId,
  currentId,
}: {
  projectId: string;
  currentId: string;
}) {
  const navigate = useNavigate();
  const pipelines = useApiResource(
    `shell:menu:pipelines:${projectId}`,
    (signal) => listPipelines({ projectId, pageSize: 20 }, signal),
  );
  const base = `/projects/${encodeURIComponent(projectId)}/pipelines`;
  const list = pipelines.data?.list ?? [];
  return (
    <>
      <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-normal text-fg-subtle">
        Pipelines
      </DropdownMenuLabel>
      {pipelines.error && !pipelines.data ? (
        <MenuStatus>Pipelines unavailable</MenuStatus>
      ) : !pipelines.data ? (
        <MenuStatus>Loading…</MenuStatus>
      ) : list.length === 0 ? (
        <MenuStatus>No pipelines</MenuStatus>
      ) : (
        list.map((p) => (
          <MenuRow
            key={p.pipelineId}
            mono
            dot={p.status}
            current={p.pipelineId === currentId}
            onSelect={() =>
              navigate(`${base}/${encodeURIComponent(p.pipelineId)}`)
            }
          >
            {p.name}
          </MenuRow>
        ))
      )}
    </>
  );
}

function RunsMenu({
  projectId,
  pipelineId,
  currentId,
}: {
  projectId: string;
  pipelineId: string;
  currentId?: string;
}) {
  const navigate = useNavigate();
  const runs = useApiResource(`shell:menu:runs:${pipelineId}`, (signal) =>
    listRuns(pipelineId, { page: 1 }, signal),
  );
  const base = `/projects/${encodeURIComponent(projectId)}/pipelines/${encodeURIComponent(pipelineId)}`;
  const list = runs.data?.list.slice(0, 6) ?? [];
  return (
    <>
      <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-normal text-fg-subtle">
        Recent runs
      </DropdownMenuLabel>
      {runs.error && !runs.data ? (
        <MenuStatus>Runs unavailable</MenuStatus>
      ) : !runs.data ? (
        <MenuStatus>Loading…</MenuStatus>
      ) : list.length === 0 ? (
        <MenuStatus>No runs</MenuStatus>
      ) : (
        list.map((r) => (
          <MenuRow
            key={r.runId}
            mono
            dot={r.status}
            current={r.runId === currentId}
            meta={shortAgo(r.startTime)}
            onSelect={() =>
              navigate(`${base}?run=${encodeURIComponent(r.runId)}`)
            }
          >
            {runLabel(r.runId)}
          </MenuRow>
        ))
      )}
    </>
  );
}

function CrumbMenu({ crumb, isLast }: { crumb: Crumb; isLast: boolean }) {
  const [open, setOpen] = useState(false);
  const menu = crumb.menu!;
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${crumb.label}: switch`}
          className={cn(
            "flex h-7 min-w-0 items-center gap-1 rounded-md px-2 transition-colors hover:bg-hover data-[state=open]:bg-hover",
            isLast ? "font-medium text-foreground" : "text-fg-muted",
          )}
        >
          {menu.type === "workspace" && (
            <img
              src={APP_LOGO_ICON}
              alt=""
              className="mr-1 size-[18px] shrink-0"
            />
          )}
          <span
            className={cn(
              "truncate",
              crumb.mono && "font-mono",
              menu.type === "workspace" && "max-sm:hidden",
            )}
          >
            {crumb.label}
          </span>
          <ChevronDown aria-hidden className="size-3 shrink-0 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="max-h-[60vh] min-w-[240px] overflow-y-auto rounded-lg p-1 shadow-[var(--shadow-pop)]"
      >
        {menu.type === "workspace" && <WorkspaceMenu />}
        {menu.type === "projects" && (
          <ProjectsMenu currentId={menu.currentId} />
        )}
        {menu.type === "pipelines" && (
          <PipelinesMenu
            projectId={menu.projectId}
            currentId={menu.currentId}
          />
        )}
        {menu.type === "runs" && (
          <RunsMenu
            projectId={menu.projectId}
            pipelineId={menu.pipelineId}
            currentId={menu.currentId}
          />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BreadcrumbTrail({ className }: { className?: string }) {
  const crumbs = useCrumbs();
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("min-w-0 text-[13px]", className)}
    >
      <ol className="flex min-w-0 flex-nowrap items-center">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li
              key={`${index}-${crumb.label}`}
              className={cn(
                "flex items-center",
                index === 0 ? "shrink-0" : "min-w-0",
                // 窄屏只留首段和当前段，中间各段收起，避免挤在一起。
                index > 0 && !isLast && "max-sm:hidden",
              )}
            >
              {index > 0 && (
                <span aria-hidden className="px-0.5 text-border-strong">
                  /
                </span>
              )}
              {crumb.menu ? (
                <CrumbMenu crumb={crumb} isLast={isLast} />
              ) : isLast || !crumb.to ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={cn(
                    "min-w-0 truncate px-2",
                    isLast ? "font-medium text-foreground" : "text-fg-muted",
                    crumb.mono && "font-mono",
                  )}
                >
                  {crumb.label}
                </span>
              ) : (
                <Link
                  to={crumb.to}
                  className={cn(
                    "flex h-7 min-w-0 items-center rounded-md px-2 text-fg-muted transition-colors hover:bg-hover hover:text-foreground",
                    crumb.mono && "font-mono",
                  )}
                >
                  <span className="truncate">{crumb.label}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Breadcrumb({ className }: { className?: string }) {
  const shell = useShell();
  // 外壳之外单独渲染（测试、独立页）时自带上下文。
  if (!shell) {
    return (
      <ShellProvider>
        <BreadcrumbTrail className={className} />
      </ShellProvider>
    );
  }
  return <BreadcrumbTrail className={className} />;
}
