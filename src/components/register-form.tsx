import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Apis } from "@/api";
import { AuthPanel } from "@/components/auth-panel";
import {
  PasswordToggle,
  inputClass,
  labelClass,
  primaryClass,
} from "@/components/auth-form";

export function RegisterForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);
  const { register, handleSubmit } = useForm();
  const navigate = useNavigate();

  const onSubmit = handleSubmit(async (data) => {
    setIsLoading(true);

    if (data.password !== data.confirmPassword) {
      toast.error("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (data.password.length < 8) {
      toast.error("Password must be at least 8 characters long");
      setIsLoading(false);
      return;
    }

    try {
      const username = data.email.split("@")[0];

      await Apis.auth.register({
        username: username,
        email: data.email,
        password: data.password,
      });
      toast.success("Registration successful!", "Please login to continue.");
      navigate("/login");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <div className={cn("flex flex-col gap-4", className)} {...props}>
      <AuthPanel>
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          {/* ── Header ── */}
          <div>
            <h1 className="m-0 text-[20px] font-semibold leading-tight tracking-[-0.01em]">
              Create your account
            </h1>
            <p className="mt-1.5 text-fg-muted">
              Get started with Arcentra.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="name">Full Name</RequiredLabel>
              <Input
                {...register("name", { required: true })}
                id="name"
                type="text"
                placeholder="John Doe"
                disabled={isLoading}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="email">Email</RequiredLabel>
              <Input
                {...register("email", { required: true })}
                id="email"
                type="email"
                placeholder="m@example.com"
                autoComplete="email"
                disabled={isLoading}
                required
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="password">Password</RequiredLabel>
              <div className="relative">
                <Input
                  {...register("password", { required: true, minLength: 8 })}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  disabled={isLoading}
                  required
                  aria-describedby="password-hint"
                  className={cn(inputClass, "pr-9")}
                />
                <PasswordToggle
                  shown={showPassword}
                  disabled={isLoading}
                  onToggle={() => setShowPassword(!showPassword)}
                />
              </div>
              <p id="password-hint" className="text-[12px] text-fg-subtle">
                Must be at least 8 characters long.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <RequiredLabel htmlFor="confirm-password">
                Confirm Password
              </RequiredLabel>
              <div className="relative">
                <Input
                  {...register("confirmPassword", { required: true })}
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  disabled={isLoading}
                  required
                  className={cn(inputClass, "pr-9")}
                />
                <PasswordToggle
                  shown={showConfirmPassword}
                  disabled={isLoading}
                  onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                />
              </div>
            </div>
          </div>

          <Button type="submit" disabled={isLoading} className={primaryClass}>
            {isLoading ? (
              <Icons.Spinner className="h-4 w-4 animate-spin" />
            ) : null}
            Create Account
          </Button>
        </form>
      </AuthPanel>

      {/* ── Sign-in link and terms, outside the panel ── */}
      <p className="text-center text-fg-subtle">
        Already have an account?{" "}
        <Link
          to="/login"
          className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in
        </Link>
      </p>
      <p className="px-4 text-center text-[11px] leading-relaxed text-fg-subtle">
        By clicking continue, you agree to our{" "}
        <a
          href="#"
          className="underline underline-offset-4 transition-colors hover:text-foreground"
        >
          Terms of Service
        </a>{" "}
        and{" "}
        <a
          href="#"
          className="underline underline-offset-4 transition-colors hover:text-foreground"
        >
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}

function RequiredLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
      <span aria-hidden className="ml-0.5 text-destructive">
        *
      </span>
    </label>
  );
}
