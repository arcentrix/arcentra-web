import type { FC } from "react";
import { Outlet } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopCommandBar } from "@/components/top-command-bar";
import { CommandPalette } from "@/components/command-palette";
import { CopilotPanel } from "@/components/copilot-panel";
import { ShellProvider } from "@/components/shell/shell-provider";
import { ContextSidebar } from "@/components/shell/context-sidebar";

/**
 * 应用外壳：灰底画布上，顶部细面包屑，左侧窄的上下文操作栏（项目内带构建历史），
 * 右侧一块白色主面板放页面内容。没有全局导航栏。
 */
const DockLayout: FC = () => {
  return (
    <TooltipProvider delayDuration={200}>
      <ShellProvider>
        <div className="flex min-h-dvh flex-col bg-canvas">
          <TopCommandBar />
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <ContextSidebar className="shrink-0 md:sticky md:top-12 md:max-h-[calc(100dvh-3rem)] md:w-[236px] md:overflow-y-auto" />
            <main className="mx-2 mb-2 flex min-h-[calc(100dvh-6rem)] min-w-0 flex-1 flex-col overflow-clip rounded-[10px] border border-border bg-background md:mr-3 md:mb-3 md:ml-0 md:min-h-[calc(100dvh-3.75rem)]">
              <Outlet />
            </main>
          </div>
          <CopilotPanel />
        </div>
        <CommandPalette />
      </ShellProvider>
    </TooltipProvider>
  );
};

export default DockLayout;
