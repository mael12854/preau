import "server-only";
import { formatCents, formatDayMonth, formatSize, formatTimeText, isoDay } from "@/lib/format";
import type { SupabaseServer } from "@/lib/supabase/server";
import type { Tone } from "@/lib/tone";
import { iconName } from "./common";
import type {
  AgendaEventView,
  BillView,
  DocumentView,
  PendingTopUpView,
  ReportPeriodView,
} from "./types";

const CATEGORY = {
  administratif: "Administratif",
  pedagogique: "Pédagogique",
  cantine: "Cantine",
} as const;

export async function getDocuments(
  supabase: SupabaseServer,
  profileId: string,
  manager = false,
): Promise<DocumentView[]> {
  const [{ data }, { data: signed }] = await Promise.all([
    supabase
      .from("documents")
      .select(
        "id, title, category, icon, size_bytes, requires_signature, created_at, storage_path, uploaded_at, created_by",
      )
      // Un envoi interrompu (fichier jamais arrivé) reste invisible.
      .or("storage_path.is.null,uploaded_at.not.is.null")
      .order("created_at", { ascending: false }),
    supabase
      .from("document_signatures")
      .select("document_id")
      .eq("profile_id", profileId),
  ]);
  const signedIds = new Set((signed ?? []).map((s) => s.document_id));
  return (data ?? []).map((d) => ({
    id: d.id,
    icon: iconName(d.icon),
    name: d.title,
    category: CATEGORY[d.category],
    date: formatDayMonth(d.created_at),
    size: formatSize(d.size_bytes),
    toSign: d.requires_signature && !signedIds.has(d.id),
    signed: d.requires_signature && signedIds.has(d.id),
    downloadable: !!d.storage_path && !!d.uploaded_at,
    canDelete: manager || d.created_by === profileId,
  }));
}

export async function getAgenda(
  supabase: SupabaseServer,
  year: number,
  month: number,
  profileId = "",
  manager = false,
): Promise<AgendaEventView[]> {
  const first = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const next =
    month === 11
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 2).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
  const [{ data }, { data: rdv }] = await Promise.all([
    supabase
      .from("agenda_events")
      .select(
        "id, title, tone, starts_on, ends_on, is_holiday, created_by, classes(name)",
      )
      .lt("starts_on", next)
      .or(`starts_on.gte.${first},ends_on.gte.${first}`)
      .order("starts_on"),
    supabase.rpc("my_meeting_appointments", { p_from: first, p_to: last }),
  ]);
  const appointments: AgendaEventView[] = ((rdv ?? []) as Appointment[]).map((a) => ({
    id: `rdv-${a.id}`,
    title: a.as_teacher ? `RDV ${a.student}` : `RDV ${a.teacher}`,
    tone: "info",
    startsOn: isoDay(a.starts_at),
    endsOn: null,
    holiday: false,
    className: null,
    canDelete: false,
    appointment: {
      time: `${formatTimeText(a.starts_at)} – ${formatTimeText(a.ends_at)}`,
      lines: [
        a.title,
        a.as_teacher ? `Avec ${a.parent}, pour ${a.student}` : `Avec ${a.teacher}, pour ${a.student}`,
        a.visio_url ? "En visio" : (a.place ?? "Lieu à préciser"),
      ],
      link: a.visio_url,
      meetingId: a.meeting_id,
    },
  }));
  const events: AgendaEventView[] = (data ?? []).map((e) => ({
    id: e.id,
    title: e.title,
    tone: e.tone,
    startsOn: e.starts_on,
    endsOn: e.ends_on,
    holiday: e.is_holiday,
    className: e.classes?.name ?? null,
    canDelete: manager || (!!profileId && e.created_by === profileId),
  }));
  return [...events, ...appointments].sort((a, b) => a.startsOn.localeCompare(b.startsOn));
}

type Appointment = {
  id: string;
  meeting_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  place: string | null;
  visio_url: string | null;
  teacher: string;
  student: string;
  parent: string;
  as_teacher: boolean;
};

/** Solde, menu du jour et factures d'un élève (famille), ou de tout l'établissement (secrétariat). */
export async function getPayments(
  supabase: SupabaseServer,
  studentId: string | null,
  reference: Date,
) {
  const today = isoDay(reference);
  let invoices = supabase
    .from("invoices")
    .select(
      "id, label, amount_cents, status, due_on, paid_on, method, created_at, students(profiles!students_profile_id_fkey(display_name))",
    )
    .order("created_at", { ascending: false });
  if (studentId) invoices = invoices.eq("student_id", studentId);
  let payments = supabase
    .from("payments")
    .select("id, kind, invoice_id, amount_cents, created_at")
    .eq("status", "en_attente");
  if (studentId) payments = payments.eq("student_id", studentId);
  const [{ data: bills }, account, { data: menu }, { data: pending }] =
    await Promise.all([
      invoices,
      studentId
        ? supabase
            .from("canteen_accounts")
            .select("balance_cents, meal_price_cents")
            .eq("student_id", studentId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("menus")
        .select("items")
        .eq("served_on", today)
        .maybeSingle(),
      payments,
    ]);
  const pendingByInvoice = new Map(
    (pending ?? [])
      .filter((p) => p.invoice_id)
      .map((p) => [p.invoice_id!, p.id]),
  );

  const view: BillView[] = (bills ?? []).map((b) => {
    const s: { status: string; tone: Tone; date: string } =
      b.status === "a_payer"
        ? {
            status: "À payer",
            tone: "danger",
            date: b.due_on
              ? `à régler avant le ${formatDayMonth(b.due_on)}`
              : "à régler",
          }
        : b.status === "creditee"
          ? {
              status: "Crédité",
              tone: "info",
              date: [b.paid_on && formatDayMonth(b.paid_on), b.method]
                .filter(Boolean)
                .join(" · "),
            }
          : {
              status: "Payée",
              tone: "ok",
              date: b.paid_on
                ? `payée le ${formatDayMonth(b.paid_on)}`
                : "payée",
            };
    const pendingPaymentId =
      b.status === "a_payer" ? pendingByInvoice.get(b.id) : undefined;
    return {
      id: b.id,
      label: b.label,
      amount: formatCents(b.amount_cents),
      ...s,
      payable: b.status === "a_payer" && !pendingPaymentId,
      ...(pendingPaymentId
        ? {
            status: "Paiement en cours",
            tone: "info" as const,
            pendingPaymentId,
          }
        : {}),
      student: studentId ? undefined : b.students?.profiles?.display_name,
    };
  });
  const a = account.data;
  const pendingTopUps: PendingTopUpView[] = (pending ?? [])
    .filter((p) => p.kind === "recharge_cantine")
    .map((p) => ({
      id: p.id,
      amount: formatCents(p.amount_cents),
      date: formatDayMonth(p.created_at),
    }));
  return {
    bills: view,
    pendingTopUps,
    balance: a
      ? {
          cents: a.balance_cents,
          meals: Math.floor(a.balance_cents / a.meal_price_cents),
        }
      : null,
    menu: menu?.items ?? null,
  };
}

const TERM = ["1er", "2e", "3e"];

/** Bulletins : périodes visibles, contenu seulement après publication (RLS). */
export async function getReportCards(
  supabase: SupabaseServer,
  reference: Date,
  grading: "competences" | "note20" = "competences",
  /** Aperçu (personnel) : un seul bulletin, même pas encore publié. */
  onlyId?: string,
): Promise<ReportPeriodView[]> {
  const today = isoDay(reference);
  let query = supabase
    .from("report_cards")
    .select(
      "id, school_year, term, seq, label, class_name, head_teacher, publish_on, published_at, council_id, council_mention, council_text, students(profiles!students_profile_id_fkey(display_name)), report_card_lines(level, comment, score, skills, position, subjects(id, name, hue))",
    )
    .order("publish_on", { ascending: false })
    .order("seq", { ascending: false });
  if (onlyId) query = query.eq("id", onlyId);
  const { data } = await query;
  return (data ?? []).map((rc) => {
    // Bulletin d'un conseil : publié à la clôture (la base ne le montre aux familles qu'à ce moment-là).
    const available = rc.council_id ? !!rc.published_at : rc.publish_on <= today;
    const publishedOn = rc.published_at ? isoDay(rc.published_at) : rc.publish_on;
    return {
      id: rc.id,
      title: `Trimestre ${rc.term}${rc.label ? ` · ${rc.label}` : rc.seq > 1 ? ` · Bulletin n° ${rc.seq}` : ""} · ${rc.school_year}`,
      detail: available
        ? `${rc.class_name} · publié le ${formatDayMonth(publishedOn)}`
        : `Publication le ${formatDayMonth(rc.publish_on)}`,
      available,
      reportTitle: `Bulletin du ${TERM[rc.term - 1]} trimestre`,
      student: rc.students?.profiles?.display_name ?? "",
      className: rc.class_name,
      headTeacher: rc.head_teacher,
      lines: [...rc.report_card_lines]
        .sort((x, y) => x.position - y.position)
        // Une matière compte dès qu'elle est positionnée (« Non positionné » = NE : elle n'apparaît pas).
        // Établissements notés sur 20, sans positionnement : une note ou une appréciation la fait apparaître.
        .filter((l) =>
          evaluatedSkills(l.skills).length > 0 ||
          (grading === "note20"
            ? l.comment.trim() !== "" || l.score !== null
            : l.level === "MI" ||
              l.level === "MF" ||
              l.level === "MS" ||
              l.level === "TB"),
        )
        .map((l) => ({
          subject: {
            id: l.subjects!.id,
            name: l.subjects!.name,
            hue: l.subjects!.hue,
          },
          level:
            l.level === "NE" ? null : (l.level as "MI" | "MF" | "MS" | "TB"),
          comment: l.comment,
          score: l.score === null ? null : Number(l.score),
          skills: evaluatedSkills(l.skills),
        })),
      council: rc.council_mention
        ? { title: rc.council_mention, text: rc.council_text ?? "" }
        : null,
    };
  });
}

/** Compétences positionnées d'une ligne de bulletin (les « non évaluées » restent cachées aux familles). */
function evaluatedSkills(raw: unknown): { name: string; level: "MI" | "MF" | "MS" | "TB" }[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (k): k is { name: string; level: "MI" | "MF" | "MS" | "TB" } =>
      !!k && typeof k.name === "string" && ["MI", "MF", "MS", "TB"].includes(k.level),
  );
}
