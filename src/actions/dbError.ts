/** Turns a Supabase / Postgres error into a reason a user can act on (Thai). */
export function describeDbError(error: { code?: string; message?: string } | null | undefined): string {
  const code = error?.code ?? "";
  const message = (error?.message ?? "").toLowerCase();

  if (message.includes("fetch failed") || message.includes("network") || message.includes("timeout")) {
    return "เชื่อมต่อฐานข้อมูลไม่ได้ ลองเช็กอินเทอร์เน็ตแล้วกดบันทึกอีกครั้งนะ";
  }
  if (code === "PGRST301" || code === "PGRST303" || message.includes("jwt")) {
    return "หมดเวลาเข้าสู่ระบบแล้ว ออกจากระบบแล้วเข้าใหม่อีกครั้งนะ";
  }
  if (code === "42501") return "ไม่มีสิทธิ์บันทึกข้อมูลนี้ ลองออกจากระบบแล้วเข้าใหม่อีกครั้งนะ";
  if (code === "23503") return "หมวดหมู่หรือเพื่อนที่เลือกไม่มีอยู่แล้ว (อาจถูกลบไป) ลองรีเฟรชหน้าแล้วเลือกใหม่นะ";
  if (code === "23514" || code === "22001") return "ข้อมูลบางช่องยาวเกินหรือไม่ถูกรูปแบบ ลองตรวจอีกครั้งนะ";
  if (code === "23505") return "มีข้อมูลนี้อยู่แล้ว ลองรีเฟรชหน้าดูนะ";
  if (code.startsWith("5") || code === "57014") return "เซิร์ฟเวอร์ขัดข้องชั่วคราว รอสักครู่แล้วลองใหม่นะ";
  return code ? `ระบบบันทึกไม่สำเร็จ (รหัส ${code}) ลองใหม่อีกครั้งนะ` : "ระบบบันทึกไม่สำเร็จ ลองใหม่อีกครั้งนะ";
}
