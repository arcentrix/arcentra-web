import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoLockup } from "@/components/logo-lockup";
import { useTheme } from "@/hooks/use-theme";

/**
 * 登录流程（登录页、OAuth 回调页）共用的外壳。
 *
 * 与应用外壳一致：灰底 canvas，顶部 48px 一行放品牌标识与主题切换，
 * 内容是居中的白色（深色下深灰）面板，1px 边框分层，不用阴影。
 */
export function AuthLayout({
  children,
  footer,
  className,
}: {
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="flex min-h-svh flex-col bg-canvas text-foreground">
      <header className="flex h-12 shrink-0 items-center justify-between px-4 sm:px-5">
        <Link
          to="/"
          aria-label="Arcentra"
          className="flex items-center rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LogoLockup size={18} />
        </Link>
        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          className="flex size-[30px] cursor-pointer items-center justify-center rounded-[7px] text-fg-muted transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isDark ? (
            <Sun className="size-[15px]" />
          ) : (
            <Moon className="size-[15px]" />
          )}
        </button>
      </header>

      <main
        className={cn(
          "flex flex-1 justify-center px-4 pb-10 pt-6 sm:items-center sm:pt-0",
          className,
        )}
      >
        <div className="w-full max-w-[380px] sm:-mt-12">{children}</div>
      </main>

      {footer ? (
        <footer className="shrink-0 pb-6 text-center text-[11px] text-fg-subtle">
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
