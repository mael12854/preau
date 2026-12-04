"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteReportCard,
  deleteReportCards,
  prepareReportCards,
  saveReportCouncil,
  saveReportLine,
  saveReportScore,
  saveReportSkills,
  setReportSkillNames,
} from "@/app/(app)/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { MENTIONS } from "@/lib/councils";
import type { ReportEditorView, ReportSkill } from "@/lib/data/report-editor";
import {
  EVAL_LEVELS,
  evalText,
  type EvalLevel,
  type EvalScale,
} from "@/lib/evaluation";
import { formatDateShort } from "@/lib/format";
import { formatScore, parseScore, type Grading } from "@/lib/grading";

type Student = ReportEditorView["students"][number];
const TERMS = [
  { value: "1", label: "Trimestre 1" },
  { value: "2", label: "Trimestre 2" },
  { value: "3", label: "Trimestre 3" },
];

/** Compétences d'une matière pour un élève : positionnement de chacune, ajout ou retrait pour cet élève seulement. */
function SkillsEditor({
  skills,
  scale,
  onChange,
  label,
}: {
  skills: ReportSkill[];
  scale: EvalScale;
  onChange: (skills: ReportSkill[]) => void;
  label: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const name = draft.trim();
    if (!name || skills.some((k) => k.name.toLowerCase() === name.toLowerCase()) || skills.length >= 12) return;
    onChange([...skills, { name, level: "NE" }]);
    setDraft("");
  };
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-label font-bold">Compétences</span>
      {skills.length === 0 && (
        <p className="m-0 text-caption text-ink-muted">
          Aucune compétence : ajoutez-en ici, ou pour toute la classe dans « Compétences par matière ».
        </p>
      )}
      {skills.map((k, i) => (
        <div key={k.name} className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 flex-1 basis-40 text-label">{k.name}</span>
          <SelectField
            label={`Positionnement · ${k.name}`}
            hideLabel
            options={[
              { value: "NE", label: "Non évaluée" },
              ...EVAL_LEVELS.map((l) => ({ value: l, label: evalText(l, scale).label })),
            ]}
            value={k.level}
            onValueChange={(v) => onChange(skills.map((x, j) => (j === i ? { ...x, level: v as ReportSkill["level"] } : x)))}
            className="min-w-48"
          />
          <button
            type="button"
            aria-label={`Retirer la compétence « ${k.name} » pour cet élève`}
            onClick={() => onChange(skills.filter((_, j) => j !== i))}
            className="flex size-10 items-center justify-center rounded-control text-ink-2 hover:bg-neutral-bg"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      ))}
      {skills.length < 12 && (
        <div className="flex items-center gap-2">
          <input
            aria-label="Nouvelle compétence pour cet élève"
            value={draft}
            maxLength={80}
            placeholder="Ajouter une compétence"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            className="h-10 min-w-0 flex-1 rounded-control border border-line bg-surface px-3 text-label"
          />
          <Button type="button" variant="secondary" onClick={add} className="h-10 px-3 text-label">
            Ajouter
          </Button>
        </div>
      )}
    </div>
  );
}

/** Compétences par matière, pour toute la classe : une liste par matière, appliquée à chaque bulletin (positionnements gardés). */
function SkillNamesPanel({ view }: { view: ReportEditorView }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  // Liste actuelle : celle du premier élève qui en a une dans la matière.
  const current = (subjectId: string) =>
    view.students.find((st) => (st.lines[subjectId]?.skills.length ?? 0) > 0)?.lines[subjectId]?.skills.map((k) => k.name) ?? [];
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(view.subjects.map((sub) => [sub.id, current(sub.id).join("\n")])),
  );
  if (!view.classId || view.subjects.length === 0 || !view.students.some((st) => st.reportCardId)) return null;
  return (
    <details className="rounded-card border border-line bg-surface">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 px-5 py-3">
        <b className="text-ui">Compétences par matière</b>
        <span className="text-caption text-ink-muted">Pour toute la classe, dans ce bulletin</span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-line-soft px-5 py-4">
        <p className="m-0 text-caption text-ink-2">
          Une compétence par ligne (12 au plus). Elles sont ajoutées au bulletin de chaque élève ; vous les positionnez ensuite élève par élève. Les positionnements déjà faits sont gardés.
        </p>
        {view.subjects.map((sub) => (
          <div key={sub.id} className="flex flex-col gap-2">
            <TextAreaField
              label={sub.name}
              value={texts[sub.id] ?? ""}
              rows={3}
              placeholder={"Ex. Calculer\nRaisonner\nCommuniquer"}
              onChange={(e) => setTexts((t) => ({ ...t, [sub.id]: e.target.value }))}
            />
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              className="h-10 self-end px-3 text-label"
              onClick={() =>
                start(async () => {
                  const names = (texts[sub.id] ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
                  const r = await setReportSkillNames(view.classId!, view.term, view.seq, sub.id, names);
                  toast({ title: r.ok ? `Compétences de ${sub.name} appliquées à la classe` : r.error });
                  if (r.ok) router.refresh();
                })
              }
            >
              Appliquer à la classe
            </Button>
          </div>
        ))}
      </div>
    </details>
  );
}

/** Bulletin d'un élève : une ligne par matière modifiable, et l'avis du conseil pour la direction. */
function StudentReport({
  student,
  view,
  scale,
  grading,
}: {
  student: Student;
  view: ReportEditorView;
  scale: EvalScale;
  grading: Grading;
}) {
  const toast = useToast();
  const router = useRouter();
  const [lines, setLines] = useState(student.lines);
  // Note sur 20 du bulletin (saisie libre, indépendante des évaluations), en texte pendant la saisie.
  const [scores, setScores] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(student.lines).map(([id, l]) => [id, l.score === null ? "" : formatScore(l.score)]),
    ),
  );
  const [invalid, setInvalid] = useState<Record<string, boolean>>({});
  const [council, setCouncil] = useState(student.council);
  const [pending, start] = useTransition();
  const positioning = grading !== "note20";
  const card = student.reportCardId;

  const save = () =>
    start(async () => {
      if (!card) return;
      if (!positioning) {
        const bad = view.subjects.filter((s) => parseScore(scores[s.id] ?? "") === undefined);
        setInvalid(Object.fromEntries(bad.map((s) => [s.id, true])));
        if (bad.length) return toast({ title: `${bad[0].name} : note entre 0 et 20, au demi-point` });
      }
      for (const s of view.subjects) {
        const now = lines[s.id] ?? { level: null, comment: "", score: null, skills: [] as ReportSkill[] };
        const before = student.lines[s.id] ?? { level: null, comment: "", score: null, skills: [] as ReportSkill[] };
        if (!positioning) {
          const score = parseScore(scores[s.id] ?? "") ?? null;
          if (score !== before.score) {
            const r = await saveReportScore(card, s.id, score);
            if (!r.ok) return toast({ title: `${s.name} : ${r.error}` });
          }
        }
        if (JSON.stringify(now.skills) !== JSON.stringify(before.skills)) {
          const r = await saveReportSkills(card, s.id, now.skills);
          if (!r.ok) return toast({ title: `${s.name} : ${r.error}` });
        }
        if (
          now.level === before.level &&
          now.comment.trim() === before.comment.trim()
        )
          continue;
        const r = await saveReportLine(
          card,
          s.id,
          positioning ? now.level : null,
          now.comment,
        );
        if (!r.ok) return toast({ title: `${s.name} : ${r.error}` });
      }
      if (
        view.canCouncil &&
        (council.mention !== student.council.mention ||
          council.text !== student.council.text)
      ) {
        const r = await saveReportCouncil(card, council.mention, council.text);
        if (!r.ok) return toast({ title: r.error });
      }
      toast({ title: `Bulletin de ${student.name} enregistré` });
      router.refresh();
    });

  return (
    <details className="group rounded-card border border-line bg-surface open:shadow-sm">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3">
        <b className="text-ui">{student.name}</b>
        <span className="flex items-center gap-2 text-caption text-ink-muted">
          {card ? (
            <>
              {
                Object.values(student.lines).filter((l) =>
                  grading === "note20"
                    ? l.comment.trim() !== "" || l.score !== null
                    : l.level !== null,
                ).length
              }
              /{view.subjects.length} matière
              {view.subjects.length > 1 ? "s" : ""} remplie
              {view.subjects.length > 1 ? "s" : ""}
              {student.publishOn &&
                ` · publication le ${formatDateShort(student.publishOn)}`}
            </>
          ) : (
            <Badge tone="neutral">Bulletin non préparé</Badge>
          )}
        </span>
      </summary>
      {card && (
        <form
          className="flex flex-col gap-5 border-t border-line px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          {view.subjects.length === 0 && (
            <p className="m-0 text-ui text-ink-2">
              Aucune matière à remplir pour vous dans cette classe.
            </p>
          )}
          {view.subjects.map((s) => {
            const line = lines[s.id] ?? { level: null, comment: "", score: null, skills: [] as ReportSkill[] };
            const scoreId = `bulletin-note-${student.id}-${s.id}`;
            const set = (patch: Partial<typeof line>) =>
              setLines((l) => ({ ...l, [s.id]: { ...line, ...patch } }));
            return (
              <fieldset
                key={s.id}
                className="m-0 flex flex-col gap-2.5 border-0 p-0"
              >
                <legend className="mb-1 font-display text-ui font-bold">
                  {s.name}
                </legend>
                {positioning && (
                  <SelectField
                    label="Positionnement"
                    options={[
                      {
                        value: "aucun",
                        label: "Non positionné (la matière n'apparaît pas)",
                      },
                      ...EVAL_LEVELS.map((l) => ({
                        value: l,
                        label: evalText(l, scale).label,
                      })),
                    ]}
                    value={line.level ?? "aucun"}
                    onValueChange={(v) =>
                      set({ level: v === "aucun" ? null : (v as EvalLevel) })
                    }
                  />
                )}
                {!positioning && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor={scoreId} className="text-label font-bold">
                      Note du trimestre
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id={scoreId}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="—"
                        aria-invalid={invalid[s.id] || undefined}
                        aria-describedby={`${scoreId}-aide`}
                        value={scores[s.id] ?? ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          setScores((x) => ({ ...x, [s.id]: v }));
                          setInvalid((x) => ({ ...x, [s.id]: false }));
                        }}
                        className="h-11 w-24 rounded-control border border-line bg-surface px-2.5 text-right text-ui tabular aria-invalid:border-danger"
                      />
                      <span aria-hidden="true" className="text-label text-ink-muted">
                        sur 20
                      </span>
                    </div>
                    <p
                      id={`${scoreId}-aide`}
                      className={`m-0 text-caption ${invalid[s.id] ? "text-danger" : "text-ink-muted"}`}
                    >
                      {invalid[s.id]
                        ? "Saisissez une note entre 0 et 20, au demi-point (par exemple 14,5)."
                        : "Facultative, au demi-point. Elle ne dépend pas des évaluations."}
                    </p>
                  </div>
                )}
                <SkillsEditor
                  skills={line.skills}
                  scale={scale}
                  onChange={(skills) => set({ skills })}
                  label={`Compétences en ${s.name}`}
                />
                <TextAreaField
                  label="Appréciation"
                  hint={
                    positioning
                      ? "Facultative."
                      : "Facultative. Sans note ni appréciation, la matière n'apparaît pas."
                  }
                  value={line.comment}
                  maxLength={1000}
                  onChange={(e) => set({ comment: e.target.value })}
                />
              </fieldset>
            );
          })}
          {view.canCouncil && (
            <fieldset className="m-0 flex flex-col gap-2.5 border-0 border-t border-line-soft p-0 pt-4">
              <legend className="mb-1 font-display text-ui font-bold">
                {view.hasCouncil ? "Avis du conseil de classe" : "Appréciation générale"}
              </legend>
              <SelectField
                label="Mention (facultative)"
                options={[
                  { value: "aucune", label: "Aucune mention" },
                  ...MENTIONS.map((m) => ({ value: m, label: m })),
                ]}
                value={council.mention || "aucune"}
                onValueChange={(v) =>
                  setCouncil((c) => ({ ...c, mention: v === "aucune" ? "" : v }))
                }
              />
              <TextAreaField
                label={view.hasCouncil ? "Avis" : "Appréciation générale (professeur principal)"}
                value={council.text}
                maxLength={1000}
                onChange={(e) =>
                  setCouncil((c) => ({ ...c, text: e.target.value }))
                }
              />
            </fieldset>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <a
              href={`/bulletins/apercu/${card}`}
              target="_blank"
              rel="noopener"
              className="flex h-10 items-center gap-1.5 rounded-control border border-line px-4 text-label font-bold hover:border-line-strong"
            >
              <Icon name="print" size={18} /> Aperçu et impression
            </a>
            {(view.admin || (view.canPrepare && !view.hasCouncil)) && (
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                className="h-10 px-4 text-label"
                onClick={() => {
                  if (
                    !window.confirm(
                      `Supprimer le bulletin de ${student.name} ? Ses appréciations et l'avis du conseil seront perdus.`,
                    )
                  )
                    return;
                  start(async () => {
                    const r = await deleteReportCard(card);
                    toast({
                      title: r.ok
                        ? `Bulletin de ${student.name} supprimé`
                        : r.error,
                    });
                    if (r.ok) router.refresh();
                  });
                }}
              >
                Supprimer le bulletin
              </Button>
            )}
            <Button
              type="submit"
              disabled={pending}
              className="h-10 px-4 text-label"
            >
              {pending ? "Enregistrement…" : "Enregistrer le bulletin"}
            </Button>
          </div>
        </form>
      )}
    </details>
  );
}

/** Saisie des bulletins (personnel) : classe, trimestre, préparation, puis une fiche par élève. */
export function BulletinsEditor({
  view,
  scale,
  grading,
  today,
}: {
  view: ReportEditorView;
  scale: EvalScale;
  grading: Grading;
  today: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const [publishOn, setPublishOn] = useState(today);
  const [label, setLabel] = useState("");
  const [pending, start] = useTransition();
  const go = (classId: string | null, term: number, seq = 1) =>
    router.push(`/bulletins?classe=${classId ?? ""}&trimestre=${term}${seq > 1 ? `&bulletin=${seq}` : ""}`);
  // Bulletins du trimestre : ceux déjà préparés, celui affiché, et (préparation) le suivant à créer.
  const setName = (seq: number, l: string | null) => l || (seq === 1 ? "Bulletin du trimestre" : `Bulletin n° ${seq}`);
  const known = view.sets.some((x) => x.seq === view.seq) ? view.sets : [...view.sets, { seq: view.seq, label: null }].sort((a, b) => a.seq - b.seq);
  const nextSeq = Math.max(1, ...view.sets.map((x) => x.seq)) + 1;

  if (view.classes.length === 0)
    return (
      <p className="m-0 rounded-card border border-line bg-surface px-5 py-10 text-center text-ui text-ink-2">
        Aucune classe pour l&apos;instant.
      </p>
    );

  const missing = view.students.filter((s) => !s.reportCardId).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <SelectField
          label="Classe"
          options={view.classes.map((c) => ({ value: c.id, label: c.name }))}
          value={view.classId ?? undefined}
          onValueChange={(v) => go(v, view.term)}
          className="min-w-44"
        />
        <SelectField
          label="Période"
          options={TERMS}
          value={String(view.term)}
          onValueChange={(v) => go(view.classId, Number(v))}
          className="min-w-44"
        />
        <SelectField
          label="Bulletin"
          options={[
            ...known.map((x) => ({ value: String(x.seq), label: setName(x.seq, x.label) })),
            ...(view.canPrepare && view.sets.length > 0 && nextSeq <= 6 && !known.some((x) => x.seq === nextSeq)
              ? [{ value: String(nextSeq), label: "+ Nouveau bulletin dans ce trimestre" }]
              : []),
          ]}
          value={String(view.seq)}
          onValueChange={(v) => go(view.classId, view.term, Number(v))}
          className="min-w-56"
        />
      </div>

      {view.canPrepare && view.classId && view.students.length > 0 && (
        <form
          className="flex flex-wrap items-end gap-4 rounded-card border border-line bg-surface px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await prepareReportCards(
                view.classId!,
                view.term,
                publishOn,
                view.seq,
                label,
              );
              toast({
                title: r.ok ? "Bulletins préparés pour la classe" : r.error,
              });
              if (r.ok) router.refresh();
            });
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <b className="text-ui">
              {missing
                ? `${missing} bulletin${missing > 1 ? "s" : ""} à préparer`
                : "Bulletins préparés"}
            </b>
            <span className="text-caption text-ink-muted">
              Les familles voient le contenu à partir de la date de publication.
            </span>
          </div>
          {missing > 0 && (view.seq > 1 || view.sets.length > 0) && (
            <TextField
              label="Titre du bulletin (facultatif)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              placeholder={view.seq > 1 ? "Ex. Bulletin de mi-trimestre" : ""}
            />
          )}
          <TextField
            label="Publication le"
            type="date"
            value={publishOn}
            onChange={(e) => setPublishOn(e.target.value)}
            required
          />
          <Button
            type="submit"
            disabled={pending}
            className="h-12 px-4 text-label"
          >
            {missing ? "Préparer les bulletins" : "Changer la date"}
          </Button>
          {missing < view.students.length && (
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              className="h-12 px-4 text-label"
              onClick={() => {
                if (
                  !window.confirm(
                    `Supprimer « ${setName(view.seq, view.sets.find((x) => x.seq === view.seq)?.label ?? null)} » de cette classe pour ce trimestre ? Les appréciations et les avis du conseil seront perdus.`,
                  )
                )
                  return;
                start(async () => {
                  const r = await deleteReportCards(view.classId!, view.term, view.seq);
                  toast({
                    title: r.ok ? "Bulletins de la classe supprimés" : r.error,
                  });
                  if (r.ok) router.refresh();
                });
              }}
            >
              Supprimer les bulletins
            </Button>
          )}
        </form>
      )}

      {view.students.length === 0 ? (
        <p className="m-0 rounded-card border border-line bg-surface px-5 py-10 text-center text-ui text-ink-2">
          Aucun élève dans cette classe.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {!view.canPrepare && missing === view.students.length && (
            <p className="m-0 text-label text-ink-2">
              Les bulletins de cette classe ne sont pas encore préparés.
            </p>
          )}
          <SkillNamesPanel key={`${view.classId}-${view.term}-${view.seq}`} view={view} />
          {view.students.map((s) => (
            <StudentReport
              key={`${s.id}-${view.term}-${view.seq}-${s.reportCardId}-${Object.entries(s.lines)
                .map(([id, l]) => `${id}:${l.skills.map((k) => k.name).join("|")}`)
                .join(";")}`}
              student={s}
              view={view}
              scale={scale}
              grading={grading}
            />
          ))}
        </div>
      )}
    </div>
  );
}
