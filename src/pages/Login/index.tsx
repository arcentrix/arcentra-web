import type { FC } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { LoginForm } from "@/components/login-form";

const Login: FC = () => {
  return (
    <AuthLayout
      footer={
        <>
          <a
            href="#"
            className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Terms of Service
          </a>
          <span aria-hidden className="mx-2 text-border-strong">
            ·
          </span>
          <a
            href="#"
            className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Privacy Policy
          </a>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
};

export default Login;
