import type { Metadata } from "next";
import { NewPasswordForm, ResetRequestForm } from "@/components/features/auth/AuthForms";

export const metadata: Metadata = { title: "ตั้งรหัสผ่านใหม่" };

/** Step 1: ask for the email. Step 2 (?step=new, reached from the email link): choose a new password. */
export default async function ResetPasswordScreen({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const { step } = await searchParams;
  return step === "new" ? <NewPasswordForm /> : <ResetRequestForm />;
}
