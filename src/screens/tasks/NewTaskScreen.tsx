import type { Metadata } from "next";
import { NewTaskForm } from "@/components/features/tasks/NewTaskForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Feedback";
import { listCategories } from "@/lib/data/categories";
import { listTeammates } from "@/lib/data/people";
import { requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "เพิ่มงานใหม่" };

/** Full-page form (design: Mobile Add Task). Desktop normally opens the side panel instead. */
export default async function NewTaskScreen() {
  const me = await requireProfile();
  const [categories, teammates] = await Promise.all([listCategories(me.id), listTeammates(me.id)]);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader title="เพิ่มงานใหม่" />
      <Card className="border-0 bg-transparent p-0 md:border-[1.5px] md:bg-surface md:p-6">
        <NewTaskForm categories={categories} teammates={teammates} tz={me.timezone} />
      </Card>
    </div>
  );
}
