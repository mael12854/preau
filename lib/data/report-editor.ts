import "server-only";
import type { EvalLevel } from "@/lib/evaluation";
import type { Viewer } from "@/lib/session";
import type { SupabaseServer } from "@/lib/supabase/server";
import { classStudents } from "./common";
import { getPublishTargets } from "./targets";

/** Compétence d'une matière dans un bulletin : NE = non évaluée. */
export type ReportSkill = { name: string; level: EvalLevel | "NE" };

export type ReportEditorView = {
  classes: { id: string; name: string }[];
  classId: string | null;
  term: number;
  /** Bulletin du trimestre affiché (1 : bulletin habituel). */
  seq: number;
  /** Bulletins déjà préparés pour cette classe et ce trimestre. */
  sets: { seq: number; label: string | null }[];
  /** Direction, secrétariat et professeurs de la classe préparent les bulletins (sans conseil pour ces derniers). */
  canPrepare: boolean;
  /** Direction ou secrétariat (suppression d'un bulletin à l'unité). */
  admin: boolean;
  /** Bulletin rattaché à un conseil de classe (sinon : « appréciation générale » du professeur principal). */
  hasCouncil: boolean;
  /** La direction rédige l'avis du conseil de classe. */
  canCouncil: boolean;
  subjects: { id: string; name: string }[];
  students: {
    id: string;
    name: string;
    reportCardId: string | null;
    publishOn: string | null;
    lines: Record<string, { level: EvalLevel | null; comment: string; score: number | null; skills: ReportSkill[] }>;
    council: { mention: string; text: string };
  }[];
};

/** Saisie des bulletins d'une classe pour un trimestre : élèves, matières modifiables, lignes déjà écrites. */
export async function getReportEditor(
  supabase: SupabaseServer,
  profile: Viewer,
  classParam: string | undefined,
  term: number,
  seq = 1,
): Promise<ReportEditorView | null> {
  const targets = await getPublishTargets(supabase, profile);
  if (!targets) return null;
  const teacher = profile.id === "prof" || profile.id === "enseignant-primaire";
  const canPrepare = profile.id === "direction" || profile.id === "secretariat" || teacher;
  let canCouncil = profile.id === "direction";
  const classId =
    targets.classes.find((c) => c.id === classParam)?.id ??
    targets.classes[0]?.id ??
    null;
  const base = {
    classes: targets.classes,
    classId,
    term,
    seq,
    sets: [] as { seq: number; label: string | null }[],
    canPrepare,
    canCouncil,
    admin: profile.id === "direction" || profile.id === "secretariat",
    hasCouncil: false,
    subjects: [],
    students: [],
  };
  if (!classId) return base;

  const year = profile.school.year.replace(/^\D*/, "");
  const [students, { data: teachings }, { data: klass }] = await Promise.all([
    classStudents(supabase, classId),
    supabase
      .from("teachings")
      .select("subject_id, teacher_id, is_head_teacher, subjects(name)")
      .eq("class_id", classId),
    supabase
      .from("classes")
      .select("teacher_id")
      .eq("id", classId)
      .maybeSingle(),
  ]);
  // Le professeur ne remplit que ses matières (toutes, s'il est titulaire de la classe) ; la direction, toutes.
  const titular = klass?.teacher_id === profile.profileId;
  const subjects = [
    ...new Map(
      (teachings ?? [])
        .filter(
          (t) => canCouncil || titular || t.teacher_id === profile.profileId,
        )
        .map((t) => [
          t.subject_id,
          { id: t.subject_id, name: t.subjects?.name ?? t.subject_id },
        ]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const ids = students.map((s) => s.id);
  const { data: cards } = ids.length
    ? await supabase
        .from("report_cards")
        .select(
          "id, student_id, seq, label, publish_on, council_id, council_mention, council_text, report_card_lines(subject_id, level, comment, score, skills)",
        )
        .in("student_id", ids)
        .eq("school_year", year)
        .eq("term", term)
    : { data: [] };
  // Bulletins du trimestre (n° 1, 2…), et celui qu'on affiche.
  const sets = [
    ...new Map((cards ?? []).map((c) => [c.seq, { seq: c.seq, label: c.label }])).values(),
  ].sort((a, b) => a.seq - b.seq);
  const byStudent = new Map((cards ?? []).filter((c) => c.seq === seq).map((c) => [c.student_id, c]));
  // Sans conseil, le professeur principal de la classe rédige l'appréciation générale.
  const hasCouncil = [...byStudent.values()].some((c) => !!c.council_id);
  // Professeur principal : titulaire, ou désigné dans les enseignements ; sans professeur principal, chaque professeur de la classe.
  const anyHead = !!klass?.teacher_id || (teachings ?? []).some((t) => t.is_head_teacher);
  const mine = (teachings ?? []).some((t) => t.teacher_id === profile.profileId);
  const head = titular || (teachings ?? []).some((t) => t.teacher_id === profile.profileId && t.is_head_teacher) || (!anyHead && mine);
  if (teacher && head && !hasCouncil) canCouncil = true;

  return {
    ...base,
    canCouncil,
    hasCouncil,
    sets,
    subjects,
    // Déjà triés par nom (classStudents).
    students: students.map((s) => {
      const card = byStudent.get(s.id);
      return {
        id: s.id,
        name: s.name,
        reportCardId: card?.id ?? null,
        publishOn: card?.publish_on ?? null,
        lines: Object.fromEntries(
          (card?.report_card_lines ?? []).map((l) => [
            l.subject_id,
            {
              level:
                l.level === "MI" ||
                l.level === "MF" ||
                l.level === "MS" ||
                l.level === "TB"
                  ? l.level
                  : null,
              comment: l.comment,
              score: l.score === null ? null : Number(l.score),
              skills: (Array.isArray(l.skills) ? (l.skills as ReportSkill[]) : []).filter((k) => k && k.name),
            },
          ]),
        ),
        council: {
          mention: card?.council_mention ?? "",
          text: card?.council_text ?? "",
        },
      };
    }),
  };
}
