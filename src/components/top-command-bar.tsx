import { useNavigate } from "react-router-dom";
import {
  Bell,
  Frame,
  Moon,
  Play,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { Breadcrumb } from "@/components/breadcrumb";
import { UserMenu } from "@/components/user-menu";
import { useTheme } from "@/hooks/use-theme";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { inboxCountLabel } from "@/api/inbox";
import { useInboxCount } from "@/hooks/use-inbox";
import { uiShellStore } from "@/store/ui-shell";

const iconButton =
  "relative inline-flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-hover hover:text-foreground data-[state=open]:bg-hover data-[state=open]:text-foreground";

/**
 * 顶部细栏：左边是上下文面包屑，右边是 ⌘K、主题、收件箱、新建和头像。
 * 没有导航菜单，导航靠面包屑每段的切换菜单和左侧上下文栏。
 */
export function TopCommandBar() {
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const unreadCount = useInboxCount();
  const unreadLabel = inboxCountLabel(unreadCount);

  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-1 bg-canvas px-3 sm:gap-2 sm:px-4">
      <Breadcrumb className="min-w-0 flex-1 overflow-hidden" />

      <button
        type="button"
        onClick={() => uiShellStore.openPalette()}
        aria-label="Open command palette"
        className="inline-flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-background text-[13px] text-fg-subtle transition-colors hover:border-border-strong hover:text-fg-muted sm:w-auto sm:min-w-[220px] sm:justify-start sm:px-2.5"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="hidden flex-1 truncate text-left sm:inline">
          Search or jump to…
        </span>
        <KbdGroup className="hidden sm:inline-flex">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </button>

      <button
        type="button"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        aria-label={
          resolvedTheme === "dark"
            ? "Switch to light theme"
            : "Switch to dark theme"
        }
        className={iconButton}
      >
        {resolvedTheme === "dark" ? (
          <Sun className="size-4" />
        ) : (
          <Moon className="size-4" />
        )}
      </button>

      <button
        type="button"
        onClick={() => navigate("/inbox")}
        aria-label="Inbox"
        aria-description={unreadLabel}
        title={unreadLabel}
        className={iconButton}
      >
        <Bell className="size-4" />
        {unreadCount && unreadCount.count > 0 && (
          <span className="absolute right-0.5 top-0.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-brand-signal px-1 font-mono text-[9px] font-semibold tabular-nums text-primary-foreground">
            {unreadCount.capped
              ? "99+"
              : unreadCount.incomplete
                ? `≥${unreadCount.count}`
                : unreadCount.count}
          </span>
        )}
      </button>

      {/* 新建入口：常用动作 */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Create new" className={iconButton}>
            <Plus className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={6}
          className="w-56 rounded-lg p-1 shadow-[var(--shadow-pop)]"
        >
          <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[11px] font-normal text-fg-subtle">
            Quick actions
          </DropdownMenuLabel>
          <DropdownMenuItem
            className="h-8 gap-2 rounded-[5px] text-[13px]"
            onClick={() => navigate("/build")}
          >
            <Play className="size-4 text-fg-subtle" />
            Trigger pipeline
          </DropdownMenuItem>
          <DropdownMenuItem
            className="h-8 gap-2 rounded-[5px] text-[13px]"
            onClick={() => navigate("/deploy")}
          >
            <Rocket className="size-4 text-fg-subtle" />
            View Deploy
          </DropdownMenuItem>
          <DropdownMenuItem
            className="h-8 gap-2 rounded-[5px] text-[13px]"
            onClick={() => navigate("/projects")}
          >
            <Frame className="size-4 text-fg-subtle" />
            New project
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-border" />
          <DropdownMenuItem
            className="h-8 gap-2 rounded-[5px] text-[13px]"
            onClick={() => uiShellStore.toggleCopilot()}
          >
            <Sparkles className="size-4 text-fg-subtle" />
            Copilot · Read-only analysis
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UserMenu />
    </header>
  );
}
