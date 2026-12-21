"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };
const FAILED = "L'enregistrement n'a pas abouti. Réessayez dans un instant.";
const readable = (m: string) =>
  /^[A-ZÉÈÀ]/.test(m) && !/permission|violates|syntax|relation|column|function|constraint|null value/i.test(m) ? m : FAILED;

export type NewContractInput = {
  studentId: string;
  teacherId: string | null;
  title: string;
  subtitle: string;
  context: string;
  period: string;
  duration: string;
  startsOn: string;
  checkpointOn: string | null;
  endsOn: string | null;
  reward: string;
  fallback: string;
  studentItems: string[];
  teacherItems: string[];
};

/** Établir un contrat de remédiation (professeur de l'élève, vie scolaire, direction). */
export async function createContract(input: NewContractInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_remediation_contract", {
    p_student: input.studentId,
    p_teacher: input.teacherId as string,
    p_title: input.title,
    p_subtitle: input.subtitle,
    p_context: input.context,
    p_period: input.period,
    p_duration: input.duration,
    p_starts: input.startsOn,
    p_checkpoint: input.checkpointOn as string,
    p_ends: input.endsOn as string,
    p_reward: input.reward,
    p_fallback: input.fallback,
    p_student_items: input.studentItems,
    p_teacher_items: input.teacherItems,
  });
  if (error || !data) return { ok: false, error: error ? readable(error.message) : FAILED };
  revalidatePath("/contrats");
  return { ok: true, id: data };
}

async function run(fn: (s: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: { message: string } | null }>, id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await fn(supabase);
  if (error) return { ok: false, error: readable(error.message) };
  revalidatePath("/contrats");
  revalidatePath(`/contrats/${id}`);
  return { ok: true };
}

/** Suivi d'un engagement : tenu, à revoir, ou pas encore évalué. */
export async function setCommitmentStatus(contractId: string, itemId: string, status: "tenu" | "a_revoir" | null) {
  return run((s) => s.rpc("set_commitment_status", { p_item: itemId, p_status: status as string }), contractId);
}

export async function setCheckpoint(contractId: string, date: string | null, notes: string) {
  return run((s) => s.rpc("set_contract_checkpoint", { p_contract: contractId, p_date: date as string, p_notes: notes }), contractId);
}

/** Signer (élève, professeur ou responsable légal, selon la personne connectée). */
export async function signContract(contractId: string) {
  return run((s) => s.rpc("sign_remediation_contract", { p_contract: contractId }), contractId);
}

export async function closeContract(contractId: string, outcome: "tenu" | "non_tenu" | "annule" | "en_cours") {
  return run((s) => s.rpc("close_remediation_contract", { p_contract: contractId, p_outcome: outcome }), contractId);
}
