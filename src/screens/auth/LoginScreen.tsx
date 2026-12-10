import type { Metadata } from "next";
import { LoginForm } from "@/components/features/auth/AuthForms";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function LoginScreen({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return <LoginForm next={next} error={error} />;
}
