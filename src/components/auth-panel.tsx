import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 登录流程里的主面板：与应用主内容面板同色、同边框、同圆角。 */
export function AuthPanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[10px] border border-border bg-background px-5 py-6 sm:px-8 sm:py-7",
        className,
      )}
    >
      {children}
    </div>
  );
}
