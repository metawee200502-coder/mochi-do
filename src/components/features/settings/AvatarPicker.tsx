"use client";

import { useRef, useState } from "react";
import { Avatar, initialOf } from "@/components/ui/Avatar";
import { cn } from "@/components/ui/cn";
import { Icon } from "@/components/ui/Icon";
import { MochiArt, MOCHI_AVATARS, presetId, presetValue } from "@/components/ui/Mochi";
import { getBrowserClient } from "@/lib/supabase/client";
import type { CategoryColorKey } from "@/styles/tokens";

const SIZE = 256;

/** Center-crops an image to a square and shrinks it to 256×256 so uploads stay tiny. */
async function squareThumbnail(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.85));
    // Older Safari can't write WebP and silently returns PNG; fall back to JPEG then.
    const webp = await encode("image/webp");
    if (webp && webp.type === "image/webp") return webp;
    const jpeg = await encode("image/jpeg");
    if (!jpeg) throw new Error("encode");
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Pick a profile picture: one of ten mochi, a photo from the gallery, or just the initial.
 * The choice goes into a hidden "avatarUrl" field and is saved with the rest of the profile form.
 */
export function AvatarPicker({
  userId,
  nickname,
  avatarColor,
  initialUrl,
}: {
  userId: string;
  nickname: string;
  avatarColor: CategoryColorKey;
  initialUrl: string | null;
}) {
  const [value, setValue] = useState(initialUrl ?? "");
  const [photoUrl, setPhotoUrl] = useState(initialUrl && !presetId(initialUrl) ? initialUrl : "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const selectedMochi = presetId(value);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError("เลือกไฟล์รูปภาพนะ");
    if (file.size > 15 * 1024 * 1024) return setError("รูปใหญ่เกิน 15 MB ลองเลือกรูปอื่นนะ");
    setUploading(true);
    try {
      const blob = await squareThumbnail(file);
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/avatar.${ext}`;
      const storage = getBrowserClient().storage.from("avatars");
      const { error: upErr } = await storage.upload(path, blob, { upsert: true, contentType: blob.type, cacheControl: "3600" });
      if (upErr) throw upErr;
      // Same file name every time, so add a version to skip stale caches.
      const url = `${storage.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
      setPhotoUrl(url);
      setValue(url);
    } catch {
      setError("อัปโหลดรูปไม่สำเร็จ ลองใหม่อีกครั้ง หรือเลือกรูปอื่นนะ");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const tile =
    "relative grid aspect-square place-items-center overflow-hidden rounded-full border-2 transition focus-visible:outline-3 focus-visible:outline-focus";
  const on = "border-ink ring-2 ring-primary ring-offset-2 ring-offset-surface";
  const off = "border-line hover:border-line-strong";

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-sm font-bold">รูปโปรไฟล์</legend>
      <input type="hidden" name="avatarUrl" value={value} />

      <div className="flex items-center gap-4">
        <Avatar person={{ nickname: nickname || "?", avatarColor, avatarUrl: value || null }} size="xl" />
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-10 items-center gap-2 self-start rounded-chip border-[1.5px] border-ink bg-primary px-4 text-sm font-bold shadow-sticker active:translate-y-0.5 active:shadow-sticker-pressed disabled:opacity-60"
          >
            <Icon name={uploading ? "clock" : "plus"} size={16} />
            {uploading ? "กำลังอัปโหลด…" : "เลือกรูปจากเครื่อง"}
          </button>
          <p className="text-xs text-ink-muted">รูปจะถูกครอปเป็นสี่เหลี่ยมจัตุรัสอัตโนมัติ</p>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => upload(e.target.files?.[0])} />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="grid grid-cols-4 gap-3 min-[420px]:grid-cols-6">
        {MOCHI_AVATARS.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={selectedMochi === m.id}
            aria-label={`โมจิ${m.name}`}
            title={`โมจิ${m.name}`}
            onClick={() => setValue(presetValue(m.id))}
            className={cn(tile, selectedMochi === m.id ? on : off)}
          >
            <MochiArt id={m.id} className="size-full" />
          </button>
        ))}
        {photoUrl && (
          <button
            type="button"
            aria-pressed={value === photoUrl}
            aria-label="รูปที่อัปโหลด"
            onClick={() => setValue(photoUrl)}
            className={cn(tile, value === photoUrl ? on : off)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- user photo from Supabase Storage */}
            <img src={photoUrl} alt="" className="size-full object-cover" />
          </button>
        )}
        <button
          type="button"
          aria-pressed={value === ""}
          aria-label="ใช้ตัวอักษรแรกของชื่อ"
          title="ใช้ตัวอักษรแรกของชื่อ"
          onClick={() => setValue("")}
          className={cn(tile, "bg-surface-soft font-heading text-lg font-bold", value === "" ? on : off)}
        >
          {initialOf(nickname)}
        </button>
      </div>
    </fieldset>
  );
}
