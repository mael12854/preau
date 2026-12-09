import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseServer } from "@/lib/supabase/server";

/**
 * Connecteur MCP (Claude…) : client Supabase qui agit avec le jeton OAuth de la personne.
 * Le jeton est un JWT Supabase ordinaire : la RLS s'applique exactement comme dans l'application.
 * `asProfile` : agir au nom d'une fiche précise du compte (la base vérifie qu'elle lui appartient).
 */
export function tokenClient(token: string, asProfile?: string): SupabaseServer {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(asProfile ? { "x-preau-profile": asProfile } : {}),
        },
      },
    },
  ) as unknown as SupabaseServer;
}

/** Élève suivi par le compte : lui-même (fiche élève) ou un enfant (fiche responsable). */
export type McpStudent = {
  id: string;
  firstName: string;
  className: string;
  classIds: string[];
  /** Fiche du compte par laquelle on le suit, et son client. */
  supabase: SupabaseServer;
};

export type McpAccount = {
  userId: string;
  /** Toutes les fiches du compte (élève, parent, enseignant…). */
  profiles: { id: string; kind: string; label: string; supabase: SupabaseServer }[];
  students: McpStudent[];
};

const KIND: Record<string, string> = {
  eleve: "Élève",
  parent: "Parent",
  prof: "Enseignant",
  cpe: "Vie scolaire",
  direction: "Direction",
  secretariat: "Secrétariat",
};

/** Le compte vu par le connecteur : ses fiches et les élèves qu'il suit. */
export async function loadAccount(token: string, userId: string): Promise<McpAccount> {
  const { data: mine } = await tokenClient(token).rpc("my_profiles");
  const profiles = (mine ?? []).map((p) => ({
    id: p.id,
    kind: p.kind,
    label: [KIND[p.kind] ?? p.kind, p.detail, p.school].filter(Boolean).join(" · "),
    supabase: tokenClient(token, p.id),
  }));

  const students: McpStudent[] = [];
  const seen = new Set<string>();
  for (const p of profiles) {
    if (p.kind !== "eleve" && p.kind !== "parent") continue;
    const sb = p.supabase;
    const ids =
      p.kind === "eleve"
        ? [p.id]
        : ((await sb.from("guardians").select("student_id").eq("guardian_id", p.id)).data ?? []).map(
            (g) => g.student_id,
          );
    if (!ids.length) continue;
    const [{ data: rows }, { data: extra }] = await Promise.all([
      sb
        .from("students")
        .select(
          "profile_id, class_id, classes!students_class_id_fkey(name), profiles!students_profile_id_fkey(first_name, display_name)",
        )
        .in("profile_id", ids),
      sb.from("class_members").select("student_id, class_id").in("student_id", ids),
    ]);
    for (const s of rows ?? []) {
      if (seen.has(s.profile_id) || !s.classes || !s.profiles) continue;
      seen.add(s.profile_id);
      students.push({
        id: s.profile_id,
        firstName: s.profiles.first_name ?? s.profiles.display_name,
        className: s.classes.name,
        classIds: [
          s.class_id,
          ...(extra ?? []).filter((m) => m.student_id === s.profile_id).map((m) => m.class_id),
        ],
        supabase: sb,
      });
    }
  }
  return { userId, profiles, students };
}

/** Choisit l'élève demandé (prénom, sans tenir compte des accents ni de la casse). */
export function pickStudents(account: McpAccount, name?: string): McpStudent[] {
  if (!name) return account.students;
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  return account.students.filter((s) => norm(s.firstName) === norm(name));
}
