import "server-only";
import { cache } from "react";
import type { Person } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";
import { PERSON_COLUMNS, toPerson, type PersonRow } from "./mappers";

/** Everyone the user shares a team with (RLS only returns those), excluding the user. Cached per request. */
export const listTeammates = cache(async (userId: string): Promise<Person[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select(PERSON_COLUMNS).neq("id", userId).order("nickname");
  if (error) throw new Error(`โหลดรายชื่อเพื่อนไม่สำเร็จ: ${error.message}`);
  return (data as PersonRow[]).map(toPerson);
});

export interface TeamView {
  id: string;
  name: string;
  isOwner: boolean;
  members: (Person & { role: "owner" | "member" })[];
  invitations: { id: string; email: string; token: string; expiresAt: string }[];
  /** Join link settings (owner only; null when the link is off or the user is not the owner). */
  joinLink: { code: string; requiresApproval: boolean } | null;
  /** People waiting for approval (owner only). */
  joinRequests: (Person & { requestedAt: string })[];
}

/** Teams the user belongs to, with members and pending invitations. */
export async function listTeams(userId: string): Promise<TeamView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teams")
    .select(
      `id, name, owner_id,
       team_members(role, profile:profiles(${PERSON_COLUMNS})),
       team_invitations(id, email, token, expires_at, accepted_at)`,
    )
    .order("created_at");
  if (error) throw new Error(`โหลดทีมไม่สำเร็จ: ${error.message}`);

  // RLS only returns join links and requests of teams the user owns (plus the user's own requests).
  const [{ data: links }, { data: requests }] = await Promise.all([
    supabase.from("team_join_links").select("team_id, code, requires_approval"),
    supabase
      .from("team_join_requests")
      .select(`team_id, created_at, profile:profiles!team_join_requests_user_id_fkey(${PERSON_COLUMNS})`)
      .order("created_at"),
  ]);
  const linkByTeam = new Map(
    (links ?? []).map((l) => [l.team_id, { code: l.code, requiresApproval: l.requires_approval }]),
  );
  type RequestRow = { team_id: string; created_at: string; profile: PersonRow | null };
  const requestRows = (requests ?? []) as unknown as RequestRow[];

  type Row = {
    id: string;
    name: string;
    owner_id: string;
    team_members: { role: "owner" | "member"; profile: PersonRow | null }[];
    team_invitations: { id: string; email: string; token: string; expires_at: string; accepted_at: string | null }[];
  };

  const now = Date.now();
  return (data as unknown as Row[]).map((t) => ({
    id: t.id,
    name: t.name,
    isOwner: t.owner_id === userId,
    members: t.team_members
      .flatMap((m) => (m.profile ? [{ ...toPerson(m.profile), role: m.role }] : []))
      .sort((a, b) => (a.role === b.role ? a.nickname.localeCompare(b.nickname, "th") : a.role === "owner" ? -1 : 1)),
    invitations: t.team_invitations
      .filter((i) => !i.accepted_at && Date.parse(i.expires_at) > now)
      .map((i) => ({ id: i.id, email: i.email, token: i.token, expiresAt: i.expires_at })),
    joinLink: t.owner_id === userId ? (linkByTeam.get(t.id) ?? null) : null,
    joinRequests:
      t.owner_id === userId
        ? requestRows.flatMap((r) =>
            r.team_id === t.id && r.profile ? [{ ...toPerson(r.profile), requestedAt: r.created_at }] : [],
          )
        : [],
  }));
}

export interface JoinPreview {
  teamId: string;
  teamName: string;
  ownerNickname: string;
  memberCount: number;
  requiresApproval: boolean;
  alreadyMember: boolean;
  alreadyRequested: boolean;
}

/** Which team a join code opens, or null if the code is wrong or switched off. */
export async function getTeamByJoinCode(code: string): Promise<JoinPreview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("team_by_join_code", { p_code: code });
  if (error) throw new Error(`ตรวจสอบลิงก์เข้าทีมไม่สำเร็จ: ${error.message}`);
  const row = data?.[0];
  return row
    ? {
        teamId: row.team_id,
        teamName: row.team_name,
        ownerNickname: row.owner_nickname,
        memberCount: row.member_count,
        requiresApproval: row.requires_approval,
        alreadyMember: row.already_member,
        alreadyRequested: row.already_requested,
      }
    : null;
}
