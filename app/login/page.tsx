import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Anmelden · Garten-App" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const email = process.env.DEMO_LOGIN_EMAIL?.trim();
  const password = process.env.DEMO_LOGIN_PASSWORD;
  const demoLogin = email && password ? { email, password } : undefined;

  return <AuthForm mode="login" demoLogin={demoLogin} />;
}
