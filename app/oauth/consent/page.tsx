import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import type { IconName } from "@/lib/icons";
import { createClient } from "@/lib/supabase/server";
import { decide } from "./actions";

export const metadata: Metadata = { title: "Autoriser une application" };

/** Ce qu'un connecteur (Claude…) peut lire : les mêmes règles que dans Préau. Seule écriture : l'appel (enseignants). */
const ACCESS: { icon: IconName; label: string }[] = [
  { icon: "calendar_view_week", label: "Votre emploi du temps" },
  { icon: "backpack", label: "Les devoirs à faire" },
  { icon: "fact_check", label: "Les évaluations publiées" },
  { icon: "mail", label: "Les messages reçus" },
];

/** Ce qu'il peut faire, pour un compte enseignant. */
const WRITE: { icon: IconName; label: string }[] = [
  { icon: "how_to_reg", label: "Faire l'appel de vos cours, quand vous le lui demandez (enseignants)" },
];

/**
 * Consentement OAuth : Supabase Auth y envoie la personne quand une application (connecteur MCP)
 * demande l'accès à son compte. Chemin à déclarer dans Supabase : Authentication › OAuth Server.
 */
export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string; erreur?: string }>;
}) {
  const { authorization_id: id, erreur } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (id && !auth.user) redirect(`/connexion?suite=${encodeURIComponent(`/oauth/consent?authorization_id=${id}`)}`);

  const { data: details, error } = id ? await supabase.auth.oauth.getAuthorizationDetails(id) : { data: null, error: null };
  // Accès déjà accordé à cette application : Supabase renvoie directement l'adresse de retour.
  if (details && !("authorization_id" in details)) redirect(details.redirect_url);

  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-[36rem] flex-col justify-center gap-6 px-4 py-12">
      <Logo size={48} wordmarkSize={36} />
      {!id || error || !details ? (
        <>
          <h1 className="m-0 font-display text-h1 font-bold">Demande d&apos;accès introuvable</h1>
          <p className="m-0 text-body text-ink-2">
            Ce lien a expiré ou a déjà servi. Relancez la connexion depuis l&apos;application qui demande l&apos;accès.
          </p>
        </>
      ) : (
        <>
          <h1 className="m-0 font-display text-h1 font-bold">
            {details.client.name || "Une application"} demande l&apos;accès à votre compte Préau
          </h1>
          {erreur && <Alert tone="danger" title="La réponse n'a pas pu être enregistrée.">Réessayez dans un instant.</Alert>}
          <Card className="flex flex-col gap-4">
            <p className="m-0 text-label text-ink-2">
              Connecté en tant que <strong className="text-ink">{details.user.email}</strong>
            </p>
            <div className="flex flex-col gap-2">
              <h2 className="m-0 text-h3 font-bold">Elle pourra lire</h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {ACCESS.map((a) => (
                  <li key={a.label} className="flex items-center gap-3 text-body">
                    <Icon name={a.icon} className="text-brand" />
                    {a.label}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="m-0 text-h3 font-bold">Elle pourra faire</h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {WRITE.map((a) => (
                  <li key={a.label} className="flex items-center gap-3 text-body">
                    <Icon name={a.icon} className="text-brand" />
                    {a.label}
                  </li>
                ))}
              </ul>
            </div>
            <p className="m-0 flex items-start gap-3 text-label text-ink-2">
              <Icon name="lock" className="shrink-0" />
              Rien d&apos;autre : elle ne pourra ni modifier ni envoyer autre chose. Elle ne voit que ce que vous voyez déjà dans Préau.
            </p>
          </Card>
          <form action={decide} className="flex flex-wrap gap-3">
            <input type="hidden" name="authorization_id" value={id} />
            <Button type="submit" name="decision" value="approve" icon="check">
              Autoriser
            </Button>
            <Button type="submit" name="decision" value="deny" variant="secondary">
              Refuser
            </Button>
          </form>
        </>
      )}
    </main>
  );
}
