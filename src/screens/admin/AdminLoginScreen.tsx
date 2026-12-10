import type { Metadata } from "next";
import { LoginForm } from "@/components/features/auth/AuthForms";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

/** Sign-in page of the admin app. Anyone can sign in, but only admins get past the dashboard's check. */
export default async function AdminLoginScreen({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main id="main" className="safe-top flex min-h-dvh flex-col items-center justify-center bg-app px-5 py-10">
      <div className="w-full max-w-sm rounded-panel border-2 border-ink bg-surface p-6 shadow-float">
        <p className="mb-3 inline-flex rounded-chip bg-study px-3 py-1 text-xs font-bold tracking-wide text-study-ink uppercase">
          Admin
        </p>
        <LoginForm
          next="/admin"
          error={error}
          title="เข้าสู่ระบบแอดมิน"
          subtitle="สำหรับผู้ดูแล Mochi Do เท่านั้น"
          showSignup={false}
        />
      </div>
    </main>
  );
}
