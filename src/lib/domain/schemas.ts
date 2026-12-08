import { z } from "zod";
import { THEMES } from "@/styles/tokens";
import { CATEGORY_COLORS, TASK_PRIORITIES, TASK_STATUSES } from "./types";

/** Validation shared by forms (client) and Server Actions (server). Messages are shown to users. */

const trimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `กรุณากรอก${label}`)
    .max(max, `${label}ยาวได้ไม่เกิน ${max} ตัวอักษร`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `ยาวได้ไม่เกิน ${max} ตัวอักษร`)
    .optional()
    .transform((v) => (v ? v : null));

export const emailSchema = z.string().trim().toLowerCase().email("รูปแบบอีเมลไม่ถูกต้อง");
export const passwordSchema = z.string().min(8, "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร").max(72, "รหัสผ่านยาวเกินไป");

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "กรุณากรอกรหัสผ่าน") });

export const signupSchema = z.object({
  nickname: trimmed(40, "ชื่อเล่น"),
  email: emailSchema,
  password: passwordSchema,
});

export const resetRequestSchema = z.object({ email: emailSchema });
export const newPasswordSchema = z.object({ password: passwordSchema });

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "รูปแบบวันที่ไม่ถูกต้อง")
  .optional()
  .or(z.literal("").transform(() => undefined));
const timeString = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "รูปแบบเวลาไม่ถูกต้อง")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const taskInputSchema = z.object({
  title: trimmed(120, "ชื่องาน"),
  note: optionalText(2000),
  categoryId: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  status: z.enum(TASK_STATUSES as [string, ...string[]]).default("todo"),
  priority: z.enum(TASK_PRIORITIES as [string, ...string[]]).default("mid"),
  dueDate: dateString,
  dueTime: timeString,
  remindBeforeMin: z.coerce
    .number()
    .refine((n) => [0, 15, 60, 1440].includes(n))
    .optional()
    .or(z.literal("").transform(() => undefined)),
  assigneeIds: z.array(z.string().uuid()).max(10, "แท็กได้ไม่เกิน 10 คน").default([]),
  subtasks: z.array(trimmed(120, "งานย่อย")).max(20).default([]),
});
export type TaskInput = z.infer<typeof taskInputSchema>;

export const categoryInputSchema = z.object({
  name: trimmed(30, "ชื่อหมวด"),
  colorKey: z.enum(CATEGORY_COLORS as [string, ...string[]]),
});

export const commentInputSchema = z.object({ body: trimmed(1000, "ความเห็น") });
export const subtaskInputSchema = z.object({ title: trimmed(120, "งานย่อย") });

export const profileInputSchema = z.object({
  nickname: trimmed(40, "ชื่อเล่น"),
  avatarColor: z.enum(CATEGORY_COLORS as [string, ...string[]]),
  theme: z.enum(THEMES),
  avatarUrl: z.string().max(500).optional().default(""),
  timezone: z.string().min(1).max(64),
});

export const teamNameSchema = z.object({ name: trimmed(60, "ชื่อทีม") });
export const inviteSchema = z.object({ email: emailSchema });

/** Turns zod issues into { field: message } for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
