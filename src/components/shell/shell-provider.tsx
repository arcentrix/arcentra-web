import { createContext, useContext, type ReactNode } from "react";
import { useShellContext, type ShellContext } from "./use-shell-context";

const ShellCtx = createContext<ShellContext | null>(null);

/** 外壳上下文只算一次，面包屑与左栏共用（避免重复取名字）。 */
export function ShellProvider({ children }: { children: ReactNode }) {
  const value = useShellContext();
  return <ShellCtx.Provider value={value}>{children}</ShellCtx.Provider>;
}

/** 读取外壳上下文；在 ShellProvider 外调用返回 null。 */
export function useShell() {
  return useContext(ShellCtx);
}
