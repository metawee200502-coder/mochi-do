import type { Person } from "@/lib/domain/types";
import type { CategoryColorKey } from "@/styles/tokens";
import { cn } from "./cn";
import { MochiArt, presetId } from "./Mochi";

const tone: Record<CategoryColorKey, string> = {
  study: "bg-study text-study-ink",
  work: "bg-work text-work-ink",
  personal: "bg-personal text-personal-ink",
  health: "bg-health text-health-ink",
  sky: "bg-sky text-sky-ink",
};

/** First letter to show, skipping Thai leading vowels (เมธาวี → ม). */
export function initialOf(name: string): string {
  const chars = Array.from(name.trim());
  return chars.find((c) => !"เแโใไ".includes(c)) ?? chars[0] ?? "?";
}

const sizes = { sm: "size-7 text-xs", md: "size-9 text-sm", lg: "size-14 text-xl", xl: "size-20 text-3xl" };

export function Avatar({
  person,
  size = "md",
  className,
}: {
  person: Pick<Person, "nickname" | "avatarColor" | "avatarUrl">;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const initial = initialOf(person.nickname);
  const mochi = presetId(person.avatarUrl);
  if (mochi) {
    return (
      <span
        className={cn("inline-block shrink-0 overflow-hidden rounded-full border-2 border-surface", sizes[size], className)}
        title={person.nickname}
      >
        <MochiArt id={mochi} className="size-full" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-surface font-bold",
        tone[person.avatarColor],
        sizes[size],
        className,
      )}
      title={person.nickname}
    >
      {person.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- small user avatars from Supabase Storage
        <img src={person.avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  );
}

/** Overlapping avatars with a "+N" when there are more than `max`. */
export function AvatarStack({ people, max = 3, size = "sm" }: { people: Person[]; max?: number; size?: keyof typeof sizes }) {
  if (people.length === 0) return null;
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="flex items-center -space-x-2" aria-label={`แท็ก ${people.map((p) => p.nickname).join(", ")}`}>
      {shown.map((p) => (
        <Avatar key={p.id} person={p} size={size} />
      ))}
      {extra > 0 && (
        <span className={cn("inline-grid place-items-center rounded-full border-2 border-surface bg-todo font-bold text-todo-ink", sizes[size])}>
          +{extra}
        </span>
      )}
    </span>
  );
}
