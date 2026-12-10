import type { Metadata } from "next";
import { SignupForm } from "@/components/features/auth/AuthForms";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default async function SignupScreen({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignupForm next={next} />;
}
