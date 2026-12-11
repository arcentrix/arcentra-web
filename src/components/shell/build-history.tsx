import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { listPipelines, listRuns } from "@/api/pipeline";
import { useApiResource } from "@/hooks/use-api-resource";
import { cn } from "@/lib/utils";
import { RunDot, runLabel, shortAgo } from "./run-dot";

const HISTORY_SIZE = 10;

/**
 * 左栏下方的构建历史（Jenkins 式）：一列小圆点加编号，
 * 一眼看出最近几次成败。范围是当前流水线；项目页没选流水线时
 * 取项目的第一条流水线。
 */
export function BuildHistory({
  projectId,
  pipelineId,
  runId,
}: {
  projectId: string;
  pipelineId?: string;
  runId?: string;
}) {
  const fallback = useApiResource(
    pipelineId ? null : `shell:first-pipeline:${projectId}`,
    (signal) => listPipelines({ projectId, page: 1, pageSize: 1 }, signal),
  );
  const firstPipeline = fallback.data?.list[0];
  const scopeId = pipelineId ?? firstPipeline?.pipelineId;
  const runs = useApiResource(
    scopeId ? `shell:history:${scopeId}` : null,
    (signal) => listRuns(scopeId!, { page: 1 }, signal),
    10000,
  );

  const list = runs.data?.list.slice(0, HISTORY_SIZE) ?? [];
  const scopeName = list[0]?.pipelineName || firstPipeline?.name || "";
  const base = `/projects/${encodeURIComponent(projectId)}/pipelines`;

  let body: ReactNode;
  if (!scopeId && !fallback.loading) {
    body = <p className="py-1 pl-3 text-xs text-fg-subtle">No pipelines yet</p>;
  } else if (runs.error && !runs.data) {
    body = (
      <p className="py-1 pl-3 text-xs text-fg-subtle">History unavailable</p>
    );
  } else if (!runs.data) {
    body = <p className="py-1 pl-3 text-xs text-fg-subtle">Loading…</p>;
  } else if (list.length === 0) {
    body = <p className="py-1 pl-3 text-xs text-fg-subtle">No runs yet</p>;
  } else {
    body = (
      <ul className="flex flex-col">
        {list.map((run) => {
          const current = run.runId === runId;
          return (
            <li key={run.runId}>
              <Link
                to={`${base}/${encodeURIComponent(run.pipelineId || scopeId!)}?run=${encodeURIComponent(run.runId)}`}
                aria-current={current ? "page" : undefined}
                title={`${run.status} · ${run.branch || ""}`}
                className={cn(
                  "flex h-7 items-center gap-2 rounded-[5px] pl-3 pr-2 text-fg-muted transition-colors hover:text-foreground",
                  current && "bg-hover text-foreground",
                )}
              >
                <RunDot status={run.status} />
                <span className="sr-only">{run.status}</span>
                <span className="font-mono text-xs">{runLabel(run.runId)}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-fg-subtle">
                  {run.branch}
                </span>
                <span className="text-[11px] text-fg-subtle">
                  {shortAgo(run.startTime)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section aria-label="Build history" className="mt-6">
      <div className="mb-1.5 ml-3 flex items-baseline gap-2">
        <h2 className="text-[11px] font-normal tracking-[0.02em] text-fg-subtle">
          Build history
        </h2>
        {scopeName && (
          <span className="ml-auto truncate font-mono text-[11px] text-fg-subtle">
            {scopeName}
          </span>
        )}
      </div>
      {body}
    </section>
  );
}
