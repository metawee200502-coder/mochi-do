import type { Metadata } from "next";
import { CategoryManager } from "@/components/features/settings/CategoryManager";
import { PageHeader } from "@/components/layout/PageHeader";
import { listCategories } from "@/lib/data/categories";
import { requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "หมวดหมู่" };

export default async function CategorySettingsScreen() {
  const me = await requireProfile();
  const categories = await listCategories(me.id);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="หมวดหมู่" subtitle="จัดกลุ่มงานด้วยสี จะได้หาง่าย" />
      <CategoryManager categories={categories} />
    </div>
  );
}
