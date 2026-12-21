"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { closeContract, setCheckpoint, setCommitmentStatus, signContract } from "@/app/(app)/contrats/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import type { ContractDetail } from "@/lib/data/contracts";
import { formatDateLong, formatDateShort } from "@/lib/format";
import { STATUS } from "./contrats";

const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn("font-mono text-[0.7rem] tracking-[0.14em] text-ink-muted uppercase", className)}>{children}</span>
);

/** Engagements d'un côté : case cochée quand l'engagement est tenu ; le personnel suit chaque engagement. */
function Commitments({
  contract,
  side,
  heading,
  act,
}: {
  contract: ContractDetail;
  side: "eleve" | "prof";
  heading: string;
  act: (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) => void;
}) {
  const items = contract.commitments.filter((c) => c.side === side);
  const editable = contract.canManage && contract.status === "en_cours";
  return (
    <section className="flex flex-col gap-3 p-5">
      <Label className="text-brand">{heading}</Label>
      <h3 className="m-0 font-display text-h3 font-bold">Je m&apos;engage à…</h3>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((c) => (
          <li key={c.id} className="flex flex-col gap-1.5">
            <span className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] border-ink",
                  c.status === "tenu" && "border-ok bg-ok text-on-brand",
                  c.status === "a_revoir" && "border-warn",
                )}
              >
                {c.status === "tenu" && <Icon name="check" size={14} />}
                {c.status === "a_revoir" && <span className="text-[0.7rem] font-bold text-warn">!</span>}
              </span>
              <span className="text-ui">
                {c.text}
                {c.status && (
                  <span className={cn("ml-1.5 text-caption font-bold", c.status === "tenu" ? "text-ok" : "text-warn")}>
                    · {c.status === "tenu" ? "tenu" : "à revoir"}
                  </span>
                )}
              </span>
            </span>
            {editable && (
              <span className="flex gap-1.5 pl-7 print:hidden" role="group" aria-label={`Suivi : ${c.text}`}>
                {(
                  [
                    ["tenu", "Tenu"],
                    ["a_revoir", "À revoir"],
                    [null, "Pas encore"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={c.status === value}
                    onClick={() => act(() => setCommitmentStatus(contract.id, c.id, value), "Suivi enregistré")}
                    className="min-h-9 rounded-control border border-line px-2.5 text-caption font-bold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
                  >
                    {label}
                  </button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Un contrat de remédiation : le document (imprimable), le suivi des engagements, le point d'étape, les signatures, la clôture. */
export function ContractScreen({ contract }: { contract: ContractDetail }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [cpDate, setCpDate] = useState(contract.checkpointOn ?? "");
  const [cpNotes, setCpNotes] = useState(contract.checkpointNotes ?? "");
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string, confirm?: string) => {
    if (confirm && !window.confirm(confirm)) return;
    start(async () => {
      const r = await fn();
      toast({ title: r.ok ? ok : (r.error ?? "") });
      if (r.ok) router.refresh();
    });
  };
  const no = String(contract.number).padStart(3, "0");
  const open = contract.status === "en_cours";
  const kept = contract.status === "tenu";
  const signs: { key: "eleve" | "prof" | "responsable"; label: string; at: string | null; who?: string | null }[] = [
    { key: "eleve", label: "L'élève", at: contract.signatures.student },
    { key: "prof", label: "Le professeur", at: contract.signatures.teacher },
    { key: "responsable", label: "Responsable légal", at: contract.signatures.guardian, who: contract.signatures.guardianName },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Badge tone={STATUS[contract.status].tone}>{STATUS[contract.status].label}</Badge>
        <div className="flex flex-wrap gap-2">
          {contract.canSign && (
            <Button icon="draw" disabled={pending} onClick={() => act(() => signContract(contract.id), "Contrat signé")} className="h-10 px-4 text-label">
              Signer le contrat
            </Button>
          )}
          <Button variant="secondary" icon="print" onClick={() => window.print()} className="h-10 px-4 text-label">
            Imprimer
          </Button>
        </div>
      </div>

      <article className="mx-auto flex w-full max-w-[52rem] flex-col gap-5 rounded-card border border-line bg-surface p-6 sm:p-10 print:border-0 print:p-0">
        <header className="flex flex-col gap-3">
          <div className="flex justify-between gap-3">
            <Label>{contract.title}</Label>
            {contract.period && <Label>{contract.period}</Label>}
          </div>
          <div className="flex items-end justify-between gap-3 border-b-2 border-ink pb-3">
            <b className="font-display text-ui">{contract.school}</b>
            <Label>Contrat n° {no}</Label>
          </div>
          <h2 className="m-0 font-display text-[clamp(1.75rem,5vw,2.6rem)] leading-tight font-bold tracking-[-0.02em]">{contract.title}</h2>
          {contract.subtitle && <p className="m-0 font-display text-h3 text-brand italic">{contract.subtitle}</p>}
          {contract.context && <p className="m-0 text-ui leading-relaxed whitespace-pre-line text-ink-2">{contract.context}</p>}
        </header>

        <dl className="m-0 grid grid-cols-[7rem_minmax(0,1fr)] border-t border-line-soft">
          {[
            ["Élève", `${contract.student}${contract.className ? ` · ${contract.className}` : ""}`],
            ["Professeur", contract.teacher],
            [
              "Durée",
              contract.duration ??
                `Du ${formatDateShort(contract.startsOn)}${contract.endsOn ? ` au ${formatDateShort(contract.endsOn)}` : ""}`,
            ],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="border-b border-line-soft py-2.5">
                <Label>{k}</Label>
              </dt>
              <dd className="m-0 border-b border-line-soft py-2.5 text-ui">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="grid border border-line sm:grid-cols-2 sm:divide-x sm:divide-line">
          <Commitments contract={contract} side="eleve" heading="L'élève" act={act} />
          <Commitments contract={contract} side="prof" heading="Le professeur" act={act} />
        </div>

        {contract.reward && (
          <section className="flex items-center gap-4 border-l-4 border-brand bg-surface-2 px-5 py-4">
            <span
              className={cn(
                "flex size-16 shrink-0 items-center justify-center rounded-full text-center font-mono text-[0.6rem] leading-tight tracking-wider uppercase",
                kept ? "bg-brand text-on-brand" : "border-2 border-dashed border-brand text-brand",
              )}
            >
              Contrat
              <br />
              tenu
            </span>
            <div className="flex flex-col gap-1">
              <Label className="text-brand">Si le contrat est tenu</Label>
              <p className="m-0 text-ui whitespace-pre-line">{contract.reward}</p>
              {kept && <b className="text-label text-ok">Contrat tenu : badge obtenu.</b>}
            </div>
          </section>
        )}

        {contract.fallback && (
          <section className="flex flex-col gap-1 border-l-4 border-ink bg-surface-2 px-5 py-4">
            <Label>Si ça coince</Label>
            <p className="m-0 text-ui whitespace-pre-line">{contract.fallback}</p>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <Label className="text-brand">Point d&apos;étape · date et remarques</Label>
          {contract.canManage && open ? (
            <form
              className="flex flex-col gap-3 print:hidden"
              onSubmit={(e) => {
                e.preventDefault();
                act(() => setCheckpoint(contract.id, cpDate || null, cpNotes), "Point d'étape enregistré");
              }}
            >
              <TextField label="Date du point d'étape" type="date" value={cpDate} onChange={(e) => setCpDate(e.target.value)} />
              <TextAreaField label="Remarques" value={cpNotes} rows={3} maxLength={4000} onChange={(e) => setCpNotes(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={pending} className="h-10 self-end px-4 text-label">
                Enregistrer le point d&apos;étape
              </Button>
            </form>
          ) : null}
          <div className={cn("flex flex-col gap-1 border-y border-line-soft py-3", contract.canManage && open && "hidden print:flex")}>
            <span className="text-ui">{contract.checkpointOn ? formatDateLong(contract.checkpointOn, true) : "Date à fixer"}</span>
            <p className="m-0 min-h-10 text-ui whitespace-pre-line text-ink-2">{contract.checkpointNotes ?? ""}</p>
          </div>
        </section>

        <section className="grid border border-line break-inside-avoid sm:grid-cols-3 sm:divide-x sm:divide-line">
          {signs.map((s) => (
            <div key={s.key} className="flex min-h-24 flex-col gap-1.5 p-4">
              <Label>{s.label}</Label>
              {s.at ? (
                <span className="text-label">
                  <Icon name="check" size={16} className="text-ok" /> Signé le {formatDateShort(s.at)}
                  {s.who ? ` · ${s.who}` : ""}
                </span>
              ) : (
                <span className="text-caption text-ink-muted">Pas encore signé</span>
              )}
            </div>
          ))}
        </section>

        <footer className="flex items-center justify-between gap-3">
          <Label>{contract.school}</Label>
          <span className="flex size-16 items-center justify-center rounded-full border border-dashed border-brand text-center font-mono text-[0.6rem] tracking-wider text-brand uppercase">
            Tampon
          </span>
        </footer>
      </article>

      {contract.canManage && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 print:hidden">
          <span className="text-label text-ink-2">
            Engagements tenus : <b>{contract.kept}</b> / {contract.total}
          </span>
          <div className="flex flex-wrap gap-2">
            {open ? (
              <>
                <Button
                  icon="workspace_premium"
                  disabled={pending}
                  onClick={() => act(() => closeContract(contract.id, "tenu"), "Contrat tenu : badge attribué", "Clôturer : le contrat est tenu ? La famille est prévenue.")}
                  className="h-10 px-4 text-label"
                >
                  Contrat tenu
                </Button>
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => act(() => closeContract(contract.id, "non_tenu"), "Contrat clôturé (non tenu)", "Clôturer : le contrat n'est pas tenu ?")}
                  className="h-10 px-4 text-label"
                >
                  Non tenu
                </Button>
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() =>
                    act(async () => {
                      const r = await closeContract(contract.id, "annule");
                      if (r.ok) router.push("/contrats");
                      return r;
                    }, "Contrat annulé", "Annuler ce contrat ? Il disparaît pour l'élève et sa famille.")
                  }
                  className="h-10 px-4 text-label"
                >
                  Annuler le contrat
                </Button>
              </>
            ) : (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => act(() => closeContract(contract.id, "en_cours"), "Contrat rouvert")}
                className="h-10 px-4 text-label"
              >
                Rouvrir le suivi
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
