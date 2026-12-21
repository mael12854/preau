import type { Metadata } from "next";
import { ContractsScreen } from "@/components/screens/contrats";
import { AppShell } from "@/components/shell/app-shell";
import { Sections } from "@/components/shell/sections";
import { now } from "@/lib/clock";
import { getContractChoices, getContracts } from "@/lib/data/contracts";
import { isoDay } from "@/lib/format";
import { getSections, requireModule } from "@/lib/session";

export const metadata: Metadata = { title: "Contrats de remédiation" };

const STAFF = ["prof", "enseignant-primaire", "cpe", "direction"];

export default async function Page() {
  const profile = await requireModule("contrats");
  const today = isoDay(now());
  const sections = await getSections(profile, "contrats");
  const data = await Promise.all(
    sections.map(async ({ viewer, supabase }) => {
      const [contracts, choices] = await Promise.all([
        getContracts(supabase),
        STAFF.includes(viewer.id) ? getContractChoices(supabase, viewer) : null,
      ]);
      return { contracts, choices };
    }),
  );
  return (
    <AppShell profile={profile} module="contrats">
      <Sections sections={sections} render={(_, i) => <ContractsScreen contracts={data[i].contracts} choices={data[i].choices} today={today} />} />
    </AppShell>
  );
}
