"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { Category, Person } from "@/lib/domain/types";
import { TaskForm } from "./TaskForm";

/**
 * Desktop/tablet "New task" button: opens the task form in a right-hand panel
 * without leaving the page. (Phones use the floating button → /tasks/new.)
 */
export function AddTaskButton({ categories, teammates, tz }: { categories: Category[]; teammates: Person[]; tz: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button icon="plus" onClick={() => setOpen(true)} className="hidden md:inline-flex">
        งานใหม่
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="เพิ่มงานใหม่" desktop="side">
        {open && (
          <TaskForm
            categories={categories}
            teammates={teammates}
            tz={tz}
            onCancel={() => setOpen(false)}
            onSaved={() => {
              setOpen(false);
              router.refresh();
            }}
            onView={(id) => {
              setOpen(false);
              router.push(`/tasks/${id}`);
            }}
          />
        )}
      </Sheet>
    </>
  );
}
