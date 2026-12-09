"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Réponse à une demande d'accès OAuth (connecteur MCP) : renvoie vers l'application qui l'a demandée. */
export async function decide(formData: FormData) {
  const id = String(formData.get("authorization_id") ?? "");
  const approve = formData.get("decision") === "approve";
  if (!id) redirect("/accueil");
  const supabase = await createClient();
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) redirect(`/oauth/consent?authorization_id=${encodeURIComponent(id)}&erreur=1`);
  redirect(data.redirect_url);
}
