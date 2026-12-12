import { Eye, EyeOff } from "lucide-react";

// 与新界面一致的表单样式：12px 灰色标签，34px 输入框，聚焦时靛蓝边框加柔和光圈。
export const labelClass = "text-[12px] font-medium leading-none text-fg-muted";
export const inputClass =
  "h-[34px] rounded-md border-border-strong bg-background px-2.5 text-[13px] shadow-none placeholder:text-fg-subtle focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-brand-signal/20";
export const primaryClass =
  "h-[34px] w-full text-[13px] font-medium shadow-none hover:bg-primary/90";
export const secondaryClass =
  "h-[34px] w-full border-border-strong bg-background text-[13px] font-normal text-fg-muted shadow-none hover:bg-hover hover:text-foreground";

/** 输入框右侧的显示 / 隐藏密码按钮，放在 relative 容器里。 */
export function PasswordToggle({
  shown,
  disabled,
  onToggle,
}: {
  shown: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-label={shown ? "Hide password" : "Show password"}
      className="absolute right-1.5 top-1/2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[5px] text-fg-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
    >
      {shown ? (
        <EyeOff className="size-[15px]" />
      ) : (
        <Eye className="size-[15px]" />
      )}
    </button>
  );
}
