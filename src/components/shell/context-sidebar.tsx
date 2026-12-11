import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { BuildHistory } from "./build-history";
import { useShell } from "./shell-provider";

/**
 * 左侧上下文操作栏：不是全局菜单，只列当前对象能做的事。
 * 纯文字、无背景；当前项前面一个强调色小点。项目内下方接构建历史。
 * 窄屏时操作横向排成一行，构建历史隐藏。
 */
export function ContextSidebar({ className }: { className?: string }) {
  const shell = useShell();
  if (!shell) return null;

  return (
    <aside
      aria-label={`${shell.kind} actions`}
      className={cn(
        "min-w-0 px-3 pt-1 pb-2 md:px-0 md:pt-3 md:pr-3 md:pb-5 md:pl-5",
        // 安全中心和设置在窄屏用页内标签行，避免两排重复。
        (shell.route.kind === "secure" || shell.route.kind === "settings") &&
          "max-md:hidden",
        className,
      )}
    >
      <div className="hidden md:block">
        <div className="text-[11px] tracking-[0.02em] text-fg-subtle">
          {shell.kind}
        </div>
        <div
          className={cn(
            "mt-0.5 mb-3.5 truncate text-sm font-semibold",
            shell.mono && "font-mono",
          )}
          title={shell.title}
        >
          {shell.title}
        </div>
      </div>

      <nav aria-label="Context">
        <ul className="-mx-1 flex gap-1 overflow-x-auto md:mx-0 md:flex-col md:gap-0 md:overflow-visible">
          {shell.actions.map((action, index) =>
            action.type === "sep" ? (
              <li
                key={`sep-${index}`}
                aria-hidden
                className="hidden md:mx-0 md:my-2 md:ml-3 md:block md:h-px md:bg-border"
              />
            ) : (
              <li key={`${action.label}-${action.to}`} className="shrink-0">
                <Link
                  to={action.to}
                  aria-current={action.current ? "page" : undefined}
                  className={cn(
                    "flex h-[30px] items-center gap-2 rounded-md px-2 whitespace-nowrap transition-colors md:px-0",
                    "text-fg-muted hover:text-foreground",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    action.current &&
                      "bg-hover font-medium text-foreground md:bg-transparent",
                  )}
                >
                  <span
                    aria-hidden
                    className="hidden size-1 shrink-0 rounded-full md:inline-block"
                    style={{
                      background: action.current
                        ? "var(--brand-signal)"
                        : "transparent",
                    }}
                  />
                  <span>{action.label}</span>
                  {action.meta && (
                    <span className="ml-auto text-xs text-fg-subtle">
                      {action.meta}
                    </span>
                  )}
                </Link>
              </li>
            ),
          )}
        </ul>
      </nav>

      {shell.history && (
        <div className="hidden md:block">
          <BuildHistory {...shell.history} />
        </div>
      )}
    </aside>
  );
}
