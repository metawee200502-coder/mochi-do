import type { Metadata } from "next";
import { SignupForm } from "@/components/features/auth/AuthForms";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignupForm next={next} />;
}
