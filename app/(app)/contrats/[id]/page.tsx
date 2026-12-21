import type { Metadata } from "next";
import Link from "next/link";
import { ContractScreen } from "@/components/screens/contrat";
import { AppShell } from "@/components/shell/app-shell";
import { getContract } from "@/lib/data/contracts";
import { requireModule } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contrat de remédiation" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireModule("contrats");
  const { id } = await params;
  const contract = await getContract(await createClient(), profile, id);
  return (
    <AppShell profile={profile} module="contrats">
      <div className="flex flex-col gap-4">
        <Link href="/contrats" className="w-fit text-label font-bold text-brand hover:underline print:hidden">
          ← Contrats de remédiation
        </Link>
        {contract ? <ContractScreen contract={contract} /> : <p className="text-ui text-ink-2">Ce contrat est introuvable.</p>}
      </div>
    </AppShell>
  );
}
