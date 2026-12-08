import type { Metadata } from "next";
import { SettingsNav } from "@/components/features/settings/SettingsNav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Feedback";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { isAdmin, requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "ตั้งค่า" };

/**
 * Phone: this page is the settings menu (Mobile Profile screen).
 * Tablet/desktop: the menu is already on the left, so this shows the account card only.
 */
export default async function SettingsPage() {
  const [me, admin] = await Promise.all([requireProfile(), isAdmin()]);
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
      {admin && (
        <Link
          href="/admin"
          className="flex items-center gap-3 rounded-card border-2 border-ink bg-study p-4 font-bold text-ink no-underline hover:bg-primary-soft"
        >
          <span className="grid size-10 place-items-center rounded-full bg-surface" aria-hidden="true">
            <Icon name="users" />
          </span>
          <span className="flex flex-1 flex-col">
            แดชบอร์ดแอดมิน
            <span className="text-sm font-normal text-ink-muted">ดูผู้ใช้ทั้งหมด การใช้งาน และหมวดยอดนิยม</span>
          </span>
          <Icon name="chart" aria-hidden="true" />
        </Link>
      )}
      <div className="md:hidden">
        <SettingsNav variant="list" />
      </div>
      <p className="hidden text-ink-muted md:block">เลือกหัวข้อที่ต้องการตั้งค่าจากเมนูด้านซ้าย</p>
    </div>
  );
}
