import { useLocation } from "react-router-dom";
import { getProject } from "@/api/project";
import { getPipeline } from "@/api/pipeline";
import { Apis } from "@/api";
import { useApiResource } from "@/hooks/use-api-resource";
import permissionStore from "@/store/permission";
import {
  PROJECT_SECTIONS,
  SECURE_TABS,
  SETTINGS_SECTIONS,
  isSectionActive,
  parseRouteContext,
  type RouteContext,
} from "./route-context";

export type ShellAction =
  | {
      type: "link";
      label: string;
      to: string;
      current?: boolean;
      meta?: string;
    }
  | { type: "sep" };

export interface WorkspaceSection {
  title: string;
  url: string;
}

/** 后端菜单未下发时的兜底，与后端种子菜单一致。 */
const FALLBACK_SECTIONS: WorkspaceSection[] = [
  { title: "Overview", url: "/" },
  { title: "Projects", url: "/projects" },
  { title: "Build", url: "/build" },
  { title: "Deploy", url: "/deploy" },
  { title: "Agents", url: "/agents" },
  { title: "Observe", url: "/observe" },
  { title: "Secure", url: "/secure" },
  { title: "Settings", url: "/settings" },
];

/** 工作区一级入口：后端 /me/routes 下发的可见菜单。 */
export function useWorkspaceSections(): WorkspaceSection[] {
  const permission = permissionStore.useState();
  if (permission.menus.length === 0) return FALLBACK_SECTIONS;
  return permission.menus
    .filter((menu) => menu.isVisible !== false && !!menu.path)
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((menu) => ({ title: menu.title || menu.name, url: menu.path }));
}

export interface ShellContext {
  route: RouteContext;
  /** 左栏标题上方的小字：Workspace / Project / Agent… */
  kind: string;
  title: string;
  /** 标题用等宽字体（流水线名、ID 一类）。 */
  mono?: boolean;
  actions: ShellAction[];
  /** 项目内显示构建历史。 */
  history?: { projectId: string; pipelineId?: string; runId?: string };
  projectName?: string;
  pipelineName?: string;
  agentName?: string;
}

const link = (label: string, to: string, current = false): ShellAction => ({
  type: "link",
  label,
  to,
  current,
});

export function useShellContext(): ShellContext {
  const location = useLocation();
  const route = parseRouteContext(location.pathname, location.search);
  const sections = useWorkspaceSections();

  const projectId = route.kind === "project" ? route.projectId : null;
  const pipelineId = route.kind === "project" ? route.pipelineId : undefined;
  const agentId = route.kind === "agent" ? route.agentId : null;

  // 只取名字用于标题与面包屑；与页面自身请求互不影响。
  const project = useApiResource(
    projectId ? `shell:project:${projectId}` : null,
    (signal) => getProject(projectId!, signal),
  );
  const pipeline = useApiResource(
    pipelineId ? `shell:pipeline:${pipelineId}` : null,
    (signal) => getPipeline(pipelineId!, signal),
  );
  const agent = useApiResource(agentId ? `shell:agent:${agentId}` : null, () =>
    Apis.agent.getAgentById(agentId!),
  );

  switch (route.kind) {
    case "project": {
      const base = `/projects/${encodeURIComponent(route.projectId)}`;
      const projectName =
        project.data?.projectId === route.projectId
          ? project.data.displayName || project.data.name
          : undefined;
      const pipelineName =
        route.pipelineId && pipeline.data?.pipelineId === route.pipelineId
          ? pipeline.data.name
          : undefined;
      return {
        route,
        kind: "Project",
        title: projectName ?? "Project",
        projectName,
        pipelineName,
        actions: [
          ...PROJECT_SECTIONS.map((s) =>
            link(
              s.label,
              s.slug ? `${base}/${s.slug}` : base,
              route.section === s.slug,
            ),
          ),
          { type: "sep" },
          link("All projects", "/projects"),
        ],
        history: {
          projectId: route.projectId,
          pipelineId: route.pipelineId,
          runId: route.runId,
        },
      };
    }
    case "agent": {
      const agentName = agent.data?.agentName;
      return {
        route,
        kind: "Agent",
        title: agentName ?? "Agent",
        agentName,
        actions: [
          link("Overview", location.pathname, true),
          { type: "sep" },
          link("All agents", "/agents"),
        ],
      };
    }
    case "organization":
      return {
        route,
        kind: "Organization",
        title: "Organization settings",
        actions: [
          link("Settings", location.pathname, true),
          { type: "sep" },
          link("All organizations", "/organizations"),
        ],
      };
    case "secure":
      return {
        route,
        kind: "Workspace",
        title: "Secure",
        actions: [
          ...SECURE_TABS.map((t) =>
            link(
              t.label,
              t.id === "overview" ? "/secure" : `/secure?tab=${t.id}`,
              route.tab === t.id,
            ),
          ),
          { type: "sep" },
          link("Back to workspace", "/"),
        ],
      };
    case "settings":
      return {
        route,
        kind: "Workspace",
        title: "Settings",
        actions: [
          ...SETTINGS_SECTIONS.map((s) =>
            link(
              s.label,
              s.id === "general" ? "/settings" : `/settings?section=${s.id}`,
              route.section === s.id,
            ),
          ),
          { type: "sep" },
          link("Back to workspace", "/"),
        ],
      };
    case "copilot":
    case "workspace":
    default: {
      const pathname = location.pathname;
      return {
        route,
        kind: "Workspace",
        title: "Arcentra",
        actions: [
          ...sections.map((s) =>
            link(s.title, s.url, isSectionActive(pathname, s.url)),
          ),
          { type: "sep" },
          link(
            "Organizations",
            "/organizations",
            isSectionActive(pathname, "/organizations"),
          ),
          link("Inbox", "/inbox", pathname === "/inbox"),
        ],
      };
    }
  }
}
