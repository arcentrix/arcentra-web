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
        {/* 手机上整屏固定高度，只让主面板滚动，Copilot 那一行留在滚动区外面。 */}
        <div className="flex min-h-dvh flex-col bg-canvas max-sm:h-dvh max-sm:min-h-0">
          <TopCommandBar />
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <ContextSidebar className="shrink-0 md:sticky md:top-12 md:max-h-[calc(100dvh-3rem)] md:w-[236px] md:overflow-y-auto" />
            <main className="mx-2 mb-2 min-w-0 flex-1 rounded-[10px] border border-border bg-background max-sm:min-h-0 max-sm:overflow-y-auto sm:flex sm:min-h-[calc(100dvh-6rem)] sm:flex-col sm:overflow-clip sm:pb-24 md:mr-3 md:mb-3 md:ml-0 md:min-h-[calc(100dvh-3.75rem)]">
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
