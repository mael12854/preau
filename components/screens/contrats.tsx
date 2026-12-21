"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createContract } from "@/app/(app)/contrats/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import type { ContractStatus, ContractSummary } from "@/lib/data/contracts";
import { formatDateShort } from "@/lib/format";

export const STATUS: Record<ContractStatus, { label: string; tone: "info" | "ok" | "danger" | "neutral" }> = {
  en_cours: { label: "En cours", tone: "info" },
  tenu: { label: "Contrat tenu", tone: "ok" },
  non_tenu: { label: "Non tenu", tone: "danger" },
  annule: { label: "Annulé", tone: "neutral" },
};

const DEFAULT_STUDENT = [
  "Je viens aux cours prévus. Si je ne peux pas, je préviens avant.",
  "Je règle les désaccords avec des mots, jamais avec les mains.",
  "Je participe aux questions.",
];
const DEFAULT_TEACHER = [
  "Je t'explique toujours pourquoi tu as eu une note.",
  "Je dis ce qui va bien, pas seulement ce qui ne va pas.",
];

/** Liste d'engagements modifiable (un par ligne de saisie). */
function ItemsField({ label, items, setItems }: { label: string; items: string[]; setItems: (v: string[]) => void }) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1 text-label font-bold">{label}</legend>
      {items.map((t, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            aria-label={`${label} · engagement ${i + 1}`}
            value={t}
            maxLength={300}
            onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))}
            className="h-11 min-w-0 flex-1 rounded-control border border-line-strong bg-surface px-3 text-label"
          />
          <button
            type="button"
            aria-label={`Retirer l'engagement ${i + 1}`}
            onClick={() => setItems(items.filter((_, j) => j !== i))}
            className="flex size-10 items-center justify-center rounded-control text-ink-2 hover:bg-neutral-bg"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      ))}
      {items.length < 10 && (
        <Button type="button" variant="secondary" icon="add" onClick={() => setItems([...items, ""])} className="h-10 self-start px-3 text-label">
          Ajouter un engagement
        </Button>
      )}
    </fieldset>
  );
}

function NewContract({
  students,
  teachers,
  admin,
  today,
}: {
  students: { id: string; label: string }[];
  teachers: { id: string; name: string }[];
  admin: boolean;
  today: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? "");
  const [subtitle, setSubtitle] = useState("On repart sur de bonnes bases");
  const [context, setContext] = useState("Ce contrat fixe ce que chacun s'engage à faire. Il marche dans les deux sens : l'élève s'engage, le professeur aussi.");
  const [period, setPeriod] = useState("");
  const [duration, setDuration] = useState("Tout le trimestre, avec un point d'étape à mi-parcours");
  const [startsOn, setStartsOn] = useState(today);
  const [checkpointOn, setCheckpointOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [reward, setReward] = useState("L'élève reçoit le badge « Contrat tenu ».");
  const [fallback, setFallback] = useState("On en parle au point d'étape, sans drame, et on ajuste le contrat ensemble. Une erreur se dit, puis on repart.");
  const [studentItems, setStudentItems] = useState(DEFAULT_STUDENT);
  const [teacherItems, setTeacherItems] = useState(DEFAULT_TEACHER);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!students.length) return null;
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Nouveau contrat de remédiation"
      description="Des engagements dans les deux sens, sur une période, avec un point d'étape. L'élève et sa famille le lisent et le signent dans Préau."
      className="w-[min(44rem,calc(100vw-2rem))]"
      trigger={
        <Button icon="add" className="h-10 px-4 text-label">
          Nouveau contrat
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const r = await createContract({
              studentId,
              teacherId: admin ? teacherId : null,
              title: "Contrat de remédiation",
              subtitle,
              context,
              period,
              duration,
              startsOn,
              checkpointOn: checkpointOn || null,
              endsOn: endsOn || null,
              reward,
              fallback,
              studentItems: studentItems.map((x) => x.trim()).filter(Boolean),
              teacherItems: teacherItems.map((x) => x.trim()).filter(Boolean),
            });
            if (!r.ok) return setError(r.error);
            setOpen(false);
            router.push(`/contrats/${r.id}`);
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField label="Élève" options={students.map((s) => ({ value: s.id, label: s.label }))} value={studentId} onValueChange={setStudentId} />
          {admin && teachers.length > 0 && (
            <SelectField label="Professeur du contrat" options={teachers.map((t) => ({ value: t.id, label: t.name }))} value={teacherId} onValueChange={setTeacherId} />
          )}
          <TextField label="Période (en-tête)" value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="Ex. 2e trimestre · 2027" maxLength={80} />
          <TextField label="Sous-titre" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={160} />
          <TextField label="Début" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
          <TextField label="Point d'étape (date)" type="date" value={checkpointOn} onChange={(e) => setCheckpointOn(e.target.value)} />
          <TextField label="Fin" type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
          <TextField label="Durée (texte)" value={duration} onChange={(e) => setDuration(e.target.value)} maxLength={200} />
        </div>
        <TextAreaField label="Pourquoi ce contrat" value={context} onChange={(e) => setContext(e.target.value)} rows={3} maxLength={2000} />
        <div className="grid gap-4 sm:grid-cols-2">
          <ItemsField label="L'élève s'engage à…" items={studentItems} setItems={setStudentItems} />
          <ItemsField label="Le professeur s'engage à…" items={teacherItems} setItems={setTeacherItems} />
        </div>
        <TextAreaField label="Si le contrat est tenu" value={reward} onChange={(e) => setReward(e.target.value)} rows={2} maxLength={1000} />
        <TextAreaField label="Si ça coince" value={fallback} onChange={(e) => setFallback(e.target.value)} rows={2} maxLength={1000} />
        {error && (
          <p role="alert" className="m-0 text-label text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" disabled={pending} className="h-10 px-4 text-label">
            {pending ? "Création…" : "Établir le contrat"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Contrats de remédiation : liste (avancement du suivi) et création pour le personnel. */
export function ContractsScreen({
  contracts,
  choices,
  today,
}: {
  contracts: ContractSummary[];
  choices: { students: { id: string; label: string }[]; teachers: { id: string; name: string }[]; admin: boolean } | null;
  today: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      {choices && (
        <div className="flex justify-end">
          <NewContract {...choices} today={today} />
        </div>
      )}
      {contracts.length === 0 ? (
        <p className="m-0 rounded-card border border-line bg-surface px-5 py-10 text-center text-ui text-ink-2">
          Aucun contrat de remédiation pour l&apos;instant.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {contracts.map((c) => (
            <li key={c.id}>
              <Link href={`/contrats/${c.id}`} className="flex h-full flex-col gap-1.5 rounded-card border border-line bg-surface p-4 no-underline hover:border-line-strong">
                <span className="flex items-start justify-between gap-2">
                  <b className="text-ui text-ink">{c.student}</b>
                  <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
                </span>
                <span className="text-caption text-ink-2">
                  {c.title} n° {String(c.number).padStart(3, "0")}
                  {c.period ? ` · ${c.period}` : ""}
                </span>
                <span className="text-caption text-ink-muted">
                  {c.className} · {c.teacher} · depuis le {formatDateShort(c.startsOn)}
                  {c.endsOn ? ` jusqu'au ${formatDateShort(c.endsOn)}` : ""}
                </span>
                <span className="text-caption text-ink-2">
                  Engagements tenus : <b>{c.kept}</b> / {c.total}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
