import "server-only";
import type { Viewer } from "@/lib/session";
import type { SupabaseServer } from "@/lib/supabase/server";
import { classStudents } from "./common";
import { getPublishTargets } from "./targets";

export type ContractStatus = "en_cours" | "tenu" | "non_tenu" | "annule";

export type ContractSummary = {
  id: string;
  number: number;
  title: string;
  student: string;
  className: string;
  teacher: string;
  period: string | null;
  status: ContractStatus;
  startsOn: string;
  endsOn: string | null;
  kept: number;
  total: number;
};

export type ContractDetail = ContractSummary & {
  subtitle: string | null;
  context: string | null;
  duration: string | null;
  checkpointOn: string | null;
  checkpointNotes: string | null;
  reward: string | null;
  fallback: string | null;
  school: string;
  commitments: { id: string; side: "eleve" | "prof"; text: string; status: "tenu" | "a_revoir" | null }[];
  signatures: { student: string | null; teacher: string | null; guardian: string | null; guardianName: string | null };
  /** Professeur du contrat, vie scolaire, direction : suivi, point d'étape, clôture. */
  canManage: boolean;
  /** Ce que la personne connectée peut signer (null : rien, ou déjà signé). */
  canSign: "eleve" | "prof" | "responsable" | null;
};

const FIELDS =
  "id, number, title, subtitle, context, period_label, duration, starts_on, checkpoint_on, ends_on, reward, fallback, checkpoint_notes, status, student_id, teacher_id, signed_student_at, signed_teacher_at, signed_guardian_at, signed_guardian_by, schools(name), teacher:profiles!remediation_contracts_teacher_id_fkey(display_name), guardian:profiles!remediation_contracts_signed_guardian_by_fkey(display_name), remediation_commitments(id, side, position, text, status)";

async function studentNames(supabase: SupabaseServer, ids: string[]) {
  const map = new Map<string, { name: string; className: string }>();
  if (!ids.length) return map;
  const { data } = await supabase
    .from("students")
    .select("profile_id, profiles!students_profile_id_fkey(display_name), classes!students_class_id_fkey(name)")
    .in("profile_id", ids);
  for (const s of data ?? []) map.set(s.profile_id, { name: s.profiles?.display_name ?? "", className: s.classes?.name ?? "" });
  return map;
}

/** Contrats visibles (la RLS filtre : élève, famille, professeur du contrat, vie scolaire, direction). */
export async function getContracts(supabase: SupabaseServer): Promise<ContractSummary[]> {
  const { data } = await supabase
    .from("remediation_contracts")
    .select("id, number, title, period_label, status, starts_on, ends_on, student_id, teacher:profiles!remediation_contracts_teacher_id_fkey(display_name), remediation_commitments(status)")
    .neq("status", "annule")
    .order("starts_on", { ascending: false });
  const names = await studentNames(supabase, [...new Set((data ?? []).map((c) => c.student_id))]);
  return (data ?? []).map((c) => ({
    id: c.id,
    number: c.number,
    title: c.title,
    student: names.get(c.student_id)?.name ?? "",
    className: names.get(c.student_id)?.className ?? "",
    teacher: c.teacher?.display_name ?? "",
    period: c.period_label,
    status: c.status,
    startsOn: c.starts_on,
    endsOn: c.ends_on,
    kept: c.remediation_commitments.filter((x) => x.status === "tenu").length,
    total: c.remediation_commitments.length,
  }));
}

export async function getContract(supabase: SupabaseServer, viewer: Viewer, id: string): Promise<ContractDetail | null> {
  const { data: c } = await supabase.from("remediation_contracts").select(FIELDS).eq("id", id).maybeSingle();
  if (!c || c.status === "annule") return null;
  const names = await studentNames(supabase, [c.student_id]);
  const isTeacher = c.teacher_id === viewer.profileId;
  const isStudent = c.student_id === viewer.profileId;
  const isGuardian = viewer.id === "parent" || viewer.id === "parent-primaire" ? viewer.children.some((k) => k.id === c.student_id) : false;
  const canSign =
    isStudent && !c.signed_student_at
      ? "eleve"
      : isTeacher && !c.signed_teacher_at
        ? "prof"
        : isGuardian && !c.signed_guardian_at
          ? "responsable"
          : null;
  const items = [...c.remediation_commitments].sort((a, b) => a.position - b.position);
  return {
    id: c.id,
    number: c.number,
    title: c.title,
    subtitle: c.subtitle,
    context: c.context,
    student: names.get(c.student_id)?.name ?? "",
    className: names.get(c.student_id)?.className ?? "",
    teacher: c.teacher?.display_name ?? "",
    period: c.period_label,
    duration: c.duration,
    status: c.status,
    startsOn: c.starts_on,
    endsOn: c.ends_on,
    checkpointOn: c.checkpoint_on,
    checkpointNotes: c.checkpoint_notes,
    reward: c.reward,
    fallback: c.fallback,
    school: c.schools?.name ?? "",
    commitments: items.map((x) => ({ id: x.id, side: x.side, text: x.text, status: x.status })),
    kept: items.filter((x) => x.status === "tenu").length,
    total: items.length,
    signatures: {
      student: c.signed_student_at,
      teacher: c.signed_teacher_at,
      guardian: c.signed_guardian_at,
      guardianName: c.guardian?.display_name ?? null,
    },
    canManage: isTeacher || viewer.id === "direction" || viewer.id === "cpe",
    canSign,
  };
}

/** Pour établir un contrat : élèves des classes de la personne (toute l'école pour la vie scolaire et la direction), professeurs. */
export async function getContractChoices(supabase: SupabaseServer, viewer: Viewer) {
  const targets = await getPublishTargets(supabase, viewer);
  const classes = targets?.classes ?? [];
  const rosters = await Promise.all(classes.map(async (c) => ({ c, students: await classStudents(supabase, c.id) })));
  const seen = new Set<string>();
  const students: { id: string; label: string }[] = [];
  for (const { c, students: list } of rosters)
    for (const s of list)
      if (!seen.has(s.id)) {
        seen.add(s.id);
        students.push({ id: s.id, label: `${s.name} · ${c.name}` });
      }
  students.sort((a, b) => a.label.localeCompare(b.label, "fr"));
  const admin = viewer.id === "direction" || viewer.id === "cpe";
  const { data: profs } = admin
    ? await supabase.from("profiles").select("id, display_name").eq("kind", "prof").order("display_name")
    : { data: [] as { id: string; display_name: string }[] };
  return { students, teachers: (profs ?? []).map((p) => ({ id: p.id, name: p.display_name })), admin };
}
