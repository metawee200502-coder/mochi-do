import type { Metadata } from "next";
import { SettingsNav } from "@/components/features/settings/SettingsNav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Feedback";
import { requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "ตั้งค่า" };

/**
 * Phone: this page is the settings menu (Mobile Profile screen).
 * Tablet/desktop: the menu is already on the left, so this shows the account card only.
 */
export default async function SettingsScreen() {
  const me = await requireProfile();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="ตั้งค่า" />
      <Card className="flex items-center gap-4">
        <Avatar person={me} size="lg" />
        <div className="min-w-0">
          <p className="text-xl font-bold">{me.nickname}</p>
          <p className="truncate text-sm text-ink-muted">{me.email}</p>
        </div>
      </Card>
      <div className="md:hidden">
        <SettingsNav variant="list" />
      </div>
      <p className="hidden text-ink-muted md:block">เลือกหัวข้อที่ต้องการตั้งค่าจากเมนูด้านซ้าย</p>
    </div>
  );
}
