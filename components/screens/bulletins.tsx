"use client";

import { PastilleDot } from "@/components/ui/pastille";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SubjectDot } from "@/components/ui/subject-chip";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { scoreLabel, scoreShort, type Grading } from "@/lib/grading";
import {
  EVAL_LEVELS,
  EVAL_META,
  evalText,
  type EvalScale,
} from "@/lib/evaluation";
import type { ReportPeriodView } from "@/lib/data/types";

const COLS = "@2xl:grid-cols-[10.625rem_4fr_6fr]";
const COLS_NO_LEVEL = "@2xl:grid-cols-[10.625rem_5rem_minmax(0,1fr)]";

/** Bulletins : périodes, positionnement sur 4 cases, appréciations, mention du conseil. */
export function BulletinsScreen({
  periods: REPORT_PERIODS,
  showStudent,
  scale = "college",
  grading = "competences",
  preview = false,
}: {
  periods: ReportPeriodView[];
  showStudent?: boolean;
  scale?: EvalScale;
  grading?: Grading;
  /** Aperçu du personnel : bulletin visible avant publication, avec un filigrane « provisoire ». */
  preview?: boolean;
}) {
  const positioning = grading !== "note20";
  const cols = positioning ? COLS : COLS_NO_LEVEL;
  const toast = useToast();
  const [period, setPeriod] = useState(
    (preview ? REPORT_PERIODS[0] : REPORT_PERIODS.find((p) => p.available))?.id,
  );
  const current = REPORT_PERIODS.find((p) => p.id === period);

  if (!current) {
    return (
      <p className="m-0 rounded-card border border-line bg-surface px-5 py-10 text-center text-ui text-ink-2">
        Aucun bulletin publié pour l&apos;instant.
      </p>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[16.25rem_minmax(0,1fr)]">
      <nav aria-label="Périodes" className="print:hidden">
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {REPORT_PERIODS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={p.id === period}
                aria-disabled={!p.available}
                onClick={() =>
                  p.available
                    ? setPeriod(p.id)
                    : toast({
                        title: `Bulletin pas encore publié · ${p.detail}`,
                      })
                }
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-alert border-[1.5px] bg-surface p-3.5 text-left",
                  p.id === period
                    ? "border-brand"
                    : "border-line hover:border-line-strong",
                  !p.available && "opacity-70",
                )}
              >
                <b className="text-ui">{p.title}</b>
                {showStudent && (
                  <span className="text-caption text-ink-2">{p.student}</span>
                )}
                <span className="text-caption text-ink-muted">{p.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <article
        aria-labelledby="bulletin-title"
        className="@container relative overflow-hidden rounded-card border border-line bg-surface"
      >
        {preview && !current.available && <Watermark />}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
          <div>
            <h2
              id="bulletin-title"
              className="m-0 font-display text-title-sm font-bold"
            >
              {scale === "primaire"
                ? current.reportTitle.replace(
                    "Bulletin du",
                    "Livret scolaire du",
                  )
                : current.reportTitle}
            </h2>
            <p className="m-0 text-sm text-ink-muted">
              {current.student} · {current.className}
              {current.headTeacher &&
                (scale === "primaire"
                  ? ` · Classe de ${current.headTeacher}`
                  : ` · Professeure principale : ${current.headTeacher}`)}
            </p>
          </div>
          <Button
            variant="secondary"
            className="h-10 px-3.5 text-label print:hidden"
            icon="print"
            aria-label="Imprimer ou enregistrer en PDF"
            onClick={() => window.print()}
          >
            Imprimer
          </Button>
        </header>

        {current.lines.length === 0 ? (
          <p className="m-0 px-6 py-10 text-ui text-ink-2">
            Ce bulletin est disponible au format PDF.
          </p>
        ) : (
          <>
            <div
              aria-hidden="true"
              className={cn(
                "hidden gap-4 border-b border-line bg-surface-2 px-6 py-2.5 text-meta text-ink-muted @2xl:grid",
                cols,
              )}
            >
              <span>Matière</span>
              {positioning ? <span>Positionnement</span> : <span>Moyenne</span>}
              <span>Appréciation</span>
            </div>
            <ul className="m-0 list-none p-0">
              {current.lines.map((r) => {
                const s = r.subject;
                return (
                  <li
                    key={s.id}
                    className={cn(
                      "grid items-center gap-x-4 gap-y-2 border-b border-line-soft px-6 py-3.5",
                      cols,
                    )}
                  >
                    <h3 className="m-0 flex items-center gap-2 text-label font-bold">
                      <SubjectDot hue={s.hue} size={9} />
                      {s.name}
                    </h3>
                    {positioning &&
                      (r.level ? (
                        <div
                          role="img"
                          aria-label={`Positionnement : ${evalText(r.level, scale).label}`}
                          className="flex items-center gap-1.5"
                        >
                          {EVAL_LEVELS.map((l) => (
                            <span
                              key={l}
                              className="h-[1.375rem] flex-1 rounded-[5px]"
                              style={{
                                background:
                                  l === r.level
                                    ? EVAL_META[l].color!
                                    : "var(--neutral-bg)",
                              }}
                            />
                          ))}
                          <span className="w-[5.625rem] pl-1.5 text-caption text-ink-2">
                            {evalText(r.level, scale).short}
                          </span>
                        </div>
                      ) : (
                        <span className="text-caption text-ink-muted">
                          Non positionné
                        </span>
                      ))}
                    {!positioning && (
                      <span
                        className="text-ui font-bold tabular"
                        aria-label={r.score === null ? "Pas de moyenne" : `Moyenne : ${scoreLabel(r.score, "NE")}`}
                      >
                        {r.score === null ? "—" : scoreShort(r.score, "NE")}
                      </span>
                    )}
                    <p className="m-0 text-label leading-[1.45] text-ink-2">
                      {r.comment}
                    </p>
                    {r.skills.length > 0 && (
                      <ul aria-label={`Compétences en ${s.name}`} className="col-span-full m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0">
                        {r.skills.map((k) => (
                          <li key={k.name} className="flex items-center gap-1.5 text-caption text-ink-2">
                            <PastilleDot value={k.level} size={14} />
                            {k.name}
                            <span className="text-ink-muted">· {evalText(k.level, scale).short}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
            {!positioning && (() => {
              const scores = current.lines.map((l) => l.score).filter((v): v is number => v !== null);
              if (!scores.length) return null;
              const general = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100;
              return (
                <p className="m-0 flex items-center justify-between border-b border-line-soft bg-surface-2 px-6 py-3.5 text-ui">
                  <b>Moyenne générale</b>
                  <b className="tabular">{scoreShort(general, "NE")}</b>
                </p>
              );
            })()}
            {current.council && (
              <div className="flex items-center gap-4 bg-brand-tint px-6 py-[1.125rem]">
                <Icon
                  name="workspace_premium"
                  size={24}
                  className="text-brand"
                />
                <p className="m-0 text-ui leading-[1.45]">
                  <b>{current.council.title}</b> {current.council.text}
                </p>
              </div>
            )}
          </>
        )}
      </article>
    </div>
  );
}

/** Filigrane des bulletins pas encore publiés (aperçu du personnel), visible à l'écran et à l'impression. */
function Watermark() {
  const text = "CONFIDENTIEL · PROVISOIRE";
  return (
    <>
      <p
        role="note"
        className="m-0 border-b border-danger/40 bg-danger-bg px-6 py-2 text-center text-caption font-bold tracking-wide text-danger"
      >
        Document provisoire : ce bulletin n&apos;est pas encore publié et peut subir des changements.
      </p>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-around overflow-hidden">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="-rotate-[28deg] whitespace-nowrap font-display text-[clamp(1.1rem,3.4vw,2.1rem)] font-extrabold tracking-[0.08em] text-danger opacity-[0.13] print:opacity-20"
          >
            {text}
          </span>
        ))}
      </div>
    </>
  );
}
