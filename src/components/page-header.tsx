import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** 旧的位置小标；新外壳里由面包屑表达位置，这里不再显示。 */
  eyebrow?: string;
  /** 页面主标题。 */
  title: string;
  /** 可选副标题。 */
  sub?: string;
  /** 右侧操作区（按钮、状态片等）。 */
  action?: ReactNode;
  className?: string;
}

/**
 * 全站统一的页面标题：一行 20px 标题、一行浅色说明，右侧放操作。
 * 位置信息已由顶部面包屑给出，eyebrow 保留参数但不再显示。
 */
export function PageHeader({ title, sub, action, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-[-0.01em]">{title}</h2>
        {sub && (
          <p className="mt-1 max-w-[640px] text-[13px] text-fg-muted">{sub}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
