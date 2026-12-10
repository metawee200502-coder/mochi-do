import type { Metadata } from "next";
import { JoinCodeForm } from "@/components/features/settings/JoinCodeForm";
import { TeamPanel } from "@/components/features/settings/TeamPanel";
import { PageHeader } from "@/components/layout/PageHeader";
import { FormMessage } from "@/components/ui/Field";
import { listTeams } from "@/lib/data/people";
import { requireProfile } from "@/lib/data/session";
import { siteUrl } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "ทีมและเพื่อน" };

export default async function TeamSettingsScreen({ searchParams }: { searchParams: Promise<{ joined?: string }> }) {
  const me = await requireProfile();
  const [{ joined }, teams] = await Promise.all([searchParams, listTeams(me.id)]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="ทีมและเพื่อน" subtitle="คนในทีมเดียวกันแท็กกันในงานได้" />
      {joined && <FormMessage tone="success">เข้าร่วมทีมเรียบร้อย ยินดีต้อนรับ!</FormMessage>}
      {teams.map((t) => (
        <TeamPanel key={t.id} team={t} meId={me.id} siteUrl={siteUrl} tz={me.timezone} />
      ))}
      <JoinCodeForm />
    </div>
  );
}
