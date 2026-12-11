/**
 * 从当前地址推出外壳的「上下文」：用户此刻站在哪个对象上
 * （工作区、项目、流水线、某次运行……），以及这个对象能做的事。
 *
 * 只读路由与查询参数，不发请求；名字等需要取数的部分由
 * use-shell-context.ts 补上。纯函数，便于单测。
 */

export const PROJECT_SECTIONS = [
  { slug: "", label: "Overview" },
  { slug: "pipelines", label: "Pipelines" },
  { slug: "deployments", label: "Deployments" },
  { slug: "artifacts", label: "Artifacts" },
  { slug: "environments", label: "Environments" },
  { slug: "secrets", label: "Secrets" },
  { slug: "members", label: "Members" },
  { slug: "settings", label: "Settings" },
] as const;

export const SECURE_TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "roles", label: "Roles" },
  { id: "identity", label: "Identity" },
  { id: "secrets", label: "Secrets" },
  { id: "policies", label: "Policies" },
  { id: "audit", label: "Audit" },
] as const;

export const SETTINGS_SECTIONS = [
  { id: "general", label: "General" },
  { id: "storage", label: "Storage" },
  { id: "notifications", label: "Notifications" },
  { id: "identity", label: "Identity" },
  { id: "system", label: "System info" },
  { id: "tokens", label: "API tokens" },
] as const;

export type RouteContext =
  | { kind: "workspace"; pathname: string }
  | {
      kind: "project";
      projectId: string;
      /** 子页 slug；概览为空串。 */
      section: string;
      pipelineId?: string;
      runId?: string;
    }
  | { kind: "agent"; agentId: string }
  | { kind: "organization"; orgId: string }
  | { kind: "secure"; tab: string }
  | { kind: "settings"; section: string }
  | { kind: "copilot" };

const decode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export function parseRouteContext(
  pathname: string,
  search: string,
): RouteContext {
  const params = new URLSearchParams(search);
  const project = pathname.match(
    /^\/projects\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?/,
  );
  if (project) {
    const projectId = decode(project[1]);
    const section = project[2] ?? "";
    let pipelineId: string | undefined;
    if (section === "pipelines" && project[3] && project[3] !== "runs") {
      pipelineId = decode(project[3]);
    } else if (section === "pipelines") {
      pipelineId = params.get("pipeline") ?? undefined;
    }
    return {
      kind: "project",
      projectId,
      section,
      pipelineId,
      runId:
        section === "pipelines" ? (params.get("run") ?? undefined) : undefined,
    };
  }
  const agent = pathname.match(/^\/agents\/([^/]+)$/);
  if (agent) return { kind: "agent", agentId: decode(agent[1]) };
  const org = pathname.match(/^\/organizations\/([^/]+)$/);
  if (org) return { kind: "organization", orgId: decode(org[1]) };
  if (pathname === "/secure") {
    const tab = params.get("tab");
    return {
      kind: "secure",
      tab: SECURE_TABS.some((t) => t.id === tab) ? tab! : "overview",
    };
  }
  if (pathname === "/settings") {
    const section = params.get("section");
    return {
      kind: "settings",
      section: SETTINGS_SECTIONS.some((s) => s.id === section)
        ? section!
        : "general",
    };
  }
  if (/^\/workspace\/[^/]+\/chat$/.test(pathname)) return { kind: "copilot" };
  return { kind: "workspace", pathname };
}

/** 一级菜单是否命中当前地址（"/" 只精确匹配）。 */
export function isSectionActive(pathname: string, url: string) {
  if (url === "/") return pathname === "/";
  return pathname === url || pathname.startsWith(`${url}/`);
}
