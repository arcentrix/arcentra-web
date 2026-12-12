import type { FC } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { RegisterForm } from "@/components/register-form";

const Register: FC = () => {
  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  );
};

export default Register;
