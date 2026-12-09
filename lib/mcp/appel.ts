import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { now } from "@/lib/clock";
import { classStudents, type ClassStudent } from "@/lib/data/common";
import { addDays, formatDateShort, formatTimeText, isoDay } from "@/lib/format";
import type { SupabaseServer } from "@/lib/supabase/server";
import type { McpAccount } from "./account";

/**
 * Outils d'appel du connecteur MCP : voir les cours à appeler et enregistrer l'appel.
 * L'enregistrement passe par la même fonction que l'écran « Appel » (validate_attendance),
 * avec la fiche d'enseignant du compte : la base vérifie que c'est bien son cours.
 */

const text = (s: string) => ({ content: [{ type: "text" as const, text: s }] });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Status = "present" | "absent" | "late";
const STATUS_LABEL: Record<Status, string> = { present: "présent", absent: "absent", late: "en retard" };

const LESSON_FIELDS =
  "id, starts_at, ends_at, cancelled, attendance_validated_at, class_id, group_id, classes!inner(name), subjects(name), class_groups(name)";

type LessonRow = {
  id: string;
  starts_at: string;
  ends_at: string;
  cancelled: boolean;
  attendance_validated_at: string | null;
  class_id: string;
  group_id: string | null;
  classes: { name: string } | null;
  subjects: { name: string } | null;
  class_groups: { name: string } | null;
};

type Teacher = McpAccount["profiles"][number];

const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

function teachers(account: McpAccount): Teacher[] {
  return account.profiles.filter((p) => p.kind === "prof");
}

/** Élèves appelés pour ce cours : la classe, ou seulement le groupe pour un cours de groupe. */
async function lessonStudents(supabase: SupabaseServer, lesson: LessonRow): Promise<ClassStudent[]> {
  let students = await classStudents(supabase, lesson.class_id);
  if (lesson.group_id) {
    const { data } = await supabase.from("student_class_groups").select("student_id").eq("group_id", lesson.group_id);
    const ids = new Set((data ?? []).map((m) => m.student_id));
    students = students.filter((s) => ids.has(s.id));
  }
  return students;
}

async function currentStatuses(supabase: SupabaseServer, lessonId: string): Promise<Record<string, Status>> {
  const { data } = await supabase.from("attendance").select("student_id, status").eq("lesson_id", lessonId);
  return Object.fromEntries((data ?? []).map((a) => [a.student_id, a.status as Status]));
}

const lessonTitle = (l: LessonRow) =>
  `${formatTimeText(l.starts_at)} – ${formatTimeText(l.ends_at)} · ${l.classes?.name ?? "?"}${l.class_groups ? ` (${l.class_groups.name})` : ""} · ${l.subjects?.name ?? "?"}`;

/** Retrouve un élève à partir de ce que la personne a dit : nom complet, prénom ou nom, s'il n'y a pas d'ambiguïté. */
function findStudent(students: ClassStudent[], query: string): ClassStudent | ClassStudent[] {
  const q = norm(query);
  const exact = students.filter(
    (s) =>
      norm(s.name) === q ||
      norm(`${s.firstName} ${s.lastName}`) === q ||
      norm(`${s.lastName} ${s.firstName}`) === q,
  );
  if (exact.length) return exact.length === 1 ? exact[0] : exact;
  const partial = students.filter((s) => norm(s.firstName) === q || norm(s.lastName) === q);
  return partial.length === 1 ? partial[0] : partial;
}

export function registerAppelTools(server: McpServer, getAccount: () => Promise<McpAccount>) {
  server.registerTool(
    "cours_a_appeler",
    {
      title: "Cours à appeler",
      description:
        "Les cours d'une journée donnés par la personne (fiches enseignant), avec pour chacun son identifiant, si l'appel est fait, et la liste des élèves appelés avec leur statut actuel. À appeler avant « faire_appel » pour connaître l'identifiant du cours et le nom exact des élèves.",
      inputSchema: z.object({
        jour: z
          .string()
          .regex(DAY)
          .optional()
          .describe("Le jour, au format AAAA-MM-JJ. Par défaut : aujourd'hui."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ jour }) => {
      const a = await getAccount();
      const profs = teachers(a);
      if (!profs.length) return text("Ce compte n'a aucune fiche d'enseignant : il ne fait l'appel d'aucun cours.");
      const day = jour ?? isoDay(now());
      const from = new Date(new Date(`${day}T00:00:00Z`).getTime() - 3 * 3600_000).toISOString();
      const to = `${addDays(day, 1)}T03:00:00Z`;

      const blocks: string[] = [];
      for (const p of profs) {
        const { data } = await p.supabase
          .from("lessons")
          .select(LESSON_FIELDS)
          .eq("teacher_id", p.id)
          .gte("starts_at", from)
          .lt("starts_at", to)
          .order("starts_at");
        const lessons = ((data ?? []) as unknown as LessonRow[]).filter((l) => isoDay(l.starts_at) === day);
        if (!lessons.length) continue;
        const out = [`${p.label} :`];
        for (const l of lessons) {
          if (l.cancelled) {
            out.push(`- ${lessonTitle(l)} — ANNULÉ`);
            continue;
          }
          const [students, statuses] = await Promise.all([lessonStudents(p.supabase, l), currentStatuses(p.supabase, l.id)]);
          out.push(
            `- ${lessonTitle(l)} · ${l.attendance_validated_at ? "appel fait" : "appel à faire"} · identifiant : ${l.id}`,
            ...(students.length
              ? students.map((s) => `    · ${s.name} : ${l.attendance_validated_at ? STATUS_LABEL[statuses[s.id] ?? "present"] : "—"}`)
              : ["    (aucun élève dans ce cours)"]),
          );
        }
        blocks.push(out.join("\n"));
      }
      if (!blocks.length) return text(`Aucun cours à appeler le ${formatDateShort(day)}.`);
      return text([`Cours du ${formatDateShort(day)} :`, "", ...blocks].join("\n"));
    },
  );

  server.registerTool(
    "faire_appel",
    {
      title: "Faire l'appel",
      description:
        "Enregistre l'appel d'un cours donné par la personne : les élèves cités dans « absents » ou « retards » sont marqués comme tels, tous les autres présents, et le cours passe en « appel fait ». Refaire l'appel d'un cours remplace le précédent. Utiliser l'identifiant donné par « cours_a_appeler ». Les familles voient les absences et retards : ne l'appeler que sur demande explicite de la personne, avec les noms qu'elle a donnés.",
      inputSchema: z.object({
        cours: z.string().regex(UUID).describe("Identifiant du cours, donné par « cours_a_appeler »."),
        absents: z.array(z.string()).optional().describe("Noms des élèves absents (nom complet, ou prénom s'il est unique dans le cours)."),
        retards: z.array(z.string()).optional().describe("Noms des élèves en retard."),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async ({ cours, absents = [], retards = [] }) => {
      const a = await getAccount();
      const profs = teachers(a);
      if (!profs.length) return text("Ce compte n'a aucune fiche d'enseignant : il ne peut pas faire l'appel.");

      // La fiche d'enseignant à qui appartient ce cours.
      let found: { prof: Teacher; lesson: LessonRow } | null = null;
      for (const p of profs) {
        const { data } = await p.supabase.from("lessons").select(LESSON_FIELDS).eq("id", cours).eq("teacher_id", p.id).maybeSingle();
        if (data) {
          found = { prof: p, lesson: data as unknown as LessonRow };
          break;
        }
      }
      if (!found) return text("Ce cours est introuvable parmi les cours donnés par ce compte. Vérifier l'identifiant avec « cours_a_appeler ».");
      const { prof, lesson } = found;
      if (lesson.cancelled) return text(`Le cours ${lessonTitle(lesson)} est annulé : pas d'appel.`);

      const students = await lessonStudents(prof.supabase, lesson);
      if (!students.length) return text("Aucun élève n'est inscrit à ce cours.");

      // Tous les noms doivent être reconnus, sinon rien n'est enregistré.
      const statuses: Record<string, Status> = Object.fromEntries(students.map((s) => [s.id, "present" as Status]));
      const problems: string[] = [];
      const mark = (names: string[], status: Status) => {
        for (const n of names) {
          const r = findStudent(students, n);
          if (Array.isArray(r)) {
            problems.push(
              r.length
                ? `« ${n} » correspond à plusieurs élèves : ${r.map((s) => s.name).join(", ")}.`
                : `« ${n} » ne correspond à aucun élève de ce cours.`,
            );
          } else if (statuses[r.id] !== "present") {
            problems.push(`${r.name} est cité deux fois.`);
          } else {
            statuses[r.id] = status;
          }
        }
      };
      mark(absents, "absent");
      mark(retards, "late");
      if (problems.length) {
        return text(
          [
            "Appel non enregistré :",
            ...problems.map((p) => `- ${p}`),
            "",
            `Élèves du cours : ${students.map((s) => s.name).join(", ")}.`,
          ].join("\n"),
        );
      }

      const { error } = await prof.supabase.rpc("validate_attendance", { p_lesson: lesson.id, p_statuses: statuses });
      if (error) return text(`L'appel n'a pas pu être enregistré : ${error.message}`);

      const list = (st: Status) => students.filter((s) => statuses[s.id] === st).map((s) => s.name);
      const abs = list("absent");
      const late = list("late");
      return text(
        [
          `Appel enregistré : ${formatDateShort(lesson.starts_at)} ${lessonTitle(lesson)}.`,
          `Présents : ${list("present").length} sur ${students.length}.`,
          `Absents : ${abs.length ? abs.join(", ") : "aucun"}.`,
          `Retards : ${late.length ? late.join(", ") : "aucun"}.`,
        ].join("\n"),
      );
    },
  );
}
