"use client";

import { useRouter } from "next/navigation";
import type { Category, Person } from "@/lib/domain/types";
import { TaskForm } from "./TaskForm";

/** /tasks/new: after saving, go to the new task; "cancel" goes back. */
export function NewTaskForm(props: { categories: Category[]; teammates: Person[]; tz: string }) {
  const router = useRouter();
  return <TaskForm {...props} onCancel={() => router.back()} onSaved={(id) => router.replace(`/tasks/${id}`)} />;
}
