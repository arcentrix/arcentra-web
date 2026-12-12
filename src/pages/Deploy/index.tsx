import { Link, useSearchParams } from "react-router-dom";
import { listProjects } from "@/api/project";
import { DeploymentConsole } from "@/components/deployment-console";
import { PageHeader } from "@/components/page-header";
import { useApiResource } from "@/hooks/use-api-resource";
import { Button } from "@/components/ui/button";
import { Notice, textLinkClass } from "@/components/blueprint";

export default function Deploy() {
  const [params, setParams] = useSearchParams();
  const projectId = params.get("projectId") ?? "";
  const projects = useApiResource("deploy:projects", (signal) =>
    listProjects({ pageSize: 100 }, signal),
  );
  const items =
    projects.error || projects.loading ? [] : (projects.data?.list ?? []);
  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-5 md:px-7 md:py-6">
      <PageHeader
        eyebrow="deploy / kubernetes"
        title="Deploy"
        sub="Prepare an image release from a successful pipeline run, then explicitly execute and observe it."
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="grid w-full max-w-sm gap-1.5 text-[12px] text-fg-muted">
          Project
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-[13px] text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 disabled:opacity-50"
            value={projectId}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              if (event.target.value) next.set("projectId", event.target.value);
              else next.delete("projectId");
              setParams(next);
            }}
            disabled={projects.loading}
          >
            <option value="">Select a project</option>
            {projectId &&
              !items.some((item) => item.projectId === projectId) && (
                <option value={projectId}>{projectId}</option>
              )}
            {items.map((item) => (
              <option key={item.projectId} value={item.projectId}>
                {item.displayName || item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-4 pb-2 text-[13px]">
          <Link className={textLinkClass} to="/build">
            Open Build
          </Link>
          <Link className={textLinkClass} to="/agents">
            View Agents
          </Link>
        </div>
      </div>
      {projects.error && (
        <Notice
          tone="fail"
          role="alert"
          action={
            <Button size="sm" variant="outline" onClick={projects.refresh}>
              Retry projects
            </Button>
          }
        >
          Projects could not be loaded.
        </Notice>
      )}
      {!projects.loading &&
        !projects.error &&
        (projects.data?.total ?? 0) > 100 && (
          <p className="text-[12.5px] text-fg-muted">
            Showing the first 100 projects. Open a project's Deployments tab for
            other projects.
          </p>
        )}
      {projectId ? (
        <DeploymentConsole key={projectId} projectId={projectId} />
      ) : (
        <p className="rounded-lg border border-dashed border-border-strong px-5 py-8 text-center text-[13px] text-fg-muted">
          Select a project to load its real environments and release history.
          Cluster access remains disabled until an operator configures an exact
          target.
        </p>
      )}
    </section>
  );
}
