import type { Metadata } from "next";
import { ProfileForm } from "@/components/features/settings/ProfileForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Feedback";
import { requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "โปรไฟล์" };

export default async function ProfileSettingsScreen() {
  const me = await requireProfile();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="โปรไฟล์" subtitle="ข้อมูลที่เพื่อนในทีมจะเห็น" />
      <Card>
        <ProfileForm me={me} />
      </Card>
    </div>
  );
}
