"use client";

import { useRouter } from "next/navigation";
import type { Category, Person } from "@/lib/domain/types";
import { TaskForm } from "./TaskForm";

/**
 * /tasks/new: after saving, the popup's "OK" goes back to where the user came from
 * (the task list if they opened this page directly); "See details" opens the new task.
 */
export function NewTaskForm(props: { categories: Category[]; teammates: Person[]; tz: string }) {
  const router = useRouter();
  const leave = () => {
    if (window.history.length > 1) router.back();
    else router.replace("/tasks");
  };
  return (
    <TaskForm
      {...props}
      onCancel={leave}
      onSaved={() => {
        router.refresh();
        leave();
      }}
      onView={(id) => router.replace(`/tasks/${id}`)}
    />
  );
}
