import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BulletinsScreen } from "@/components/screens/bulletins";
import { AppShell } from "@/components/shell/app-shell";
import { now } from "@/lib/clock";
import { getReportCards } from "@/lib/data/school";
import { requireModule } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Aperçu du bulletin" };

/** Aperçu d'un bulletin pour le personnel, à imprimer : filigrane « provisoire » tant qu'il n'est pas publié. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireModule("bulletins");
  if (!profile.staff) redirect("/bulletins");
  const { id } = await params;
  // La RLS ne donne le bulletin qu'au personnel qui suit l'élève (professeurs de sa classe, vie scolaire, direction).
  const periods = await getReportCards(await createClient(), now(), profile.grading, id);
  return (
    <AppShell profile={profile} module="bulletins">
      <div className="flex flex-col gap-4">
        <Link href="/bulletins" className="w-fit text-label font-bold text-brand hover:underline print:hidden">
          ← Saisie des bulletins
        </Link>
        {periods.length ? (
          <BulletinsScreen periods={periods} showStudent scale={profile.scale} grading={profile.grading} preview />
        ) : (
          <p className="m-0 rounded-card border border-line bg-surface px-5 py-10 text-center text-ui text-ink-2">
            Ce bulletin n&apos;existe pas ou ne vous concerne pas.
          </p>
        )}
      </div>
    </AppShell>
  );
}
