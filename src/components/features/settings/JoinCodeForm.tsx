"use client";

import { useActionState } from "react";
import { joinWithCodeForm } from "@/actions/settings";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Feedback";
import { Field, Input } from "@/components/ui/Field";

/** "มีโค้ดเข้าทีม?" — paste a friend's code or whole link to open its join page. */
export function JoinCodeForm() {
  const [state, action, pending] = useActionState(joinWithCodeForm, null);
  return (
    <Card>
      <form action={action} className="flex flex-col gap-3 md:flex-row md:items-end">
        <Field
          label="มีโค้ดหรือลิงก์เข้าทีมของเพื่อน?"
          className="flex-1"
          error={state && !state.ok ? state.fieldErrors?.code : undefined}
        >
          {(p) => <Input {...p} name="code" autoComplete="off" autoCapitalize="characters" placeholder="เช่น K7MQ2XRA หรือวางลิงก์" required />}
        </Field>
        <Button type="submit" variant="secondary" loading={pending}>
          ไปต่อ
        </Button>
      </form>
    </Card>
  );
}
