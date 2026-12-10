import type { Metadata } from "next";
import { NotificationPrefs } from "@/components/features/settings/NotificationPrefs";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Feedback";
import { getNotificationPrefs } from "@/lib/data/notifications";
import { requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "ตั้งค่าการแจ้งเตือน" };

export default async function NotificationSettingsScreen() {
  const me = await requireProfile();
  const prefs = await getNotificationPrefs(me.id);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="การแจ้งเตือน" subtitle="เลือกเรื่องที่อยากให้แอปเตือน (แสดงในหน้าแจ้งเตือนของแอป)" />
      <Card>
        <NotificationPrefs prefs={prefs} />
      </Card>
    </div>
  );
}
