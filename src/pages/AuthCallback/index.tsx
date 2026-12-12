import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { toast } from "@/lib/toast";
import { AlertCircle } from "lucide-react";
import { Apis } from "@/api";
import userStore from "@/store/user";
import authStore from "@/store/auth";
import { Icons } from "@/components/ui/icons";
import { AuthLayout } from "@/components/auth-layout";
import { AuthPanel } from "@/components/auth-panel";

export function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { type } = useParams<{ type: "oauth2" | "oidc" }>();
  const [error, setError] = useState<string>("");
  const hasHandledRef = useRef(false);

  useEffect(() => {
    const handleCallback = async () => {
      const params = new URLSearchParams(location.search);
      if (hasHandledRef.current) {
        return;
      }
      hasHandledRef.current = true;
      try {
        // 从 URL 获取授权码
        const code = params.get("code");
        const errorParam = params.get("error");
        const errorDescription = params.get("error_description");
        if (errorParam) {
          throw new Error(errorDescription || errorParam);
        }

        if (!code) {
          throw new Error("Authorization code not found");
        }

        // 调用统一的回调处理 API
        if (!type) {
          throw new Error("Provider type not specified");
        }

        const state = params.get("state") || "no-state";
        const backendRedirectKey = `OAUTH_BACKEND_REDIRECTED:${state}`;
        if (!sessionStorage.getItem(backendRedirectKey)) {
          sessionStorage.setItem(backendRedirectKey, `${Date.now()}`);
          const redirectUrl = `/api/v1/identity/callback/${type}?${params.toString()}`;
          window.location.href = redirectUrl;
          return;
        }

        const userInfo = await Apis.user.getUserInfo();
        userStore.updateState((state) => {
          state.userinfo = userInfo;
          state.role = (userInfo as any).role || "user";
        });
        authStore.updateState((state) => {
          state.initialized = true;
        });
        toast.success("Login successful!", "Welcome back to Arcentra.");
        navigate("/");
      } catch (error) {
        const errorMessage = (error as Error).message;
        setError(errorMessage);
        toast.error(errorMessage);

        // 3 秒后跳转回登录页
        setTimeout(() => {
          navigate("/login");
        }, 3000);
      }
    };

    handleCallback();
  }, [location, navigate, type]);

  if (error) {
    return (
      <AuthLayout>
        <AuthPanel>
          <div role="alert" className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-destructive" />
              <h1 className="m-0 text-[15px] font-semibold">
                Authentication Failed
              </h1>
            </div>
            <p className="break-words text-fg-muted">{error}</p>
            <p className="mt-2 text-[12px] text-fg-subtle">
              Redirecting to login page...
            </p>
          </div>
        </AuthPanel>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthPanel>
        <div role="status" className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Icons.Spinner className="size-4 shrink-0 animate-spin text-brand-signal" />
            <h1 className="m-0 text-[15px] font-semibold">Authenticating...</h1>
          </div>
          <p className="text-fg-muted">
            Please wait while we complete your login.
          </p>
        </div>
      </AuthPanel>
    </AuthLayout>
  );
}
