import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { notifyNewMessage } from "@/lib/email";
import type { McpAccount } from "./account";

/**
 * Outils de messagerie du connecteur MCP : trouver des destinataires et envoyer un message.
 * L'envoi passe par la même fonction que l'écran « Messagerie » (send_message), avec la fiche
 * choisie du compte : la base vérifie l'expéditeur et que les destinataires sont de son établissement.
 */

const text = (s: string) => ({ content: [{ type: "text" as const, text: s }] });

type Space = McpAccount["profiles"][number];
type Person = {
  id: string;
  display_name: string;
  first_name: string | null;
  last_name: string | null;
  kind: string;
  title: string | null;
};

const STAFF = ["prof", "cpe", "direction", "secretariat"] as const;
const ALL = [...STAFF, "parent", "eleve"] as const;

const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

const describe = (p: Person) =>
  p.kind === "eleve" ? `${p.display_name} · élève` : p.title ? `${p.display_name} · ${p.title}` : p.display_name;

/** Comme dans l'appli : le personnel écrit à tout le monde, les élèves et familles au personnel. */
async function reachable(space: Space): Promise<Person[]> {
  const staff = (STAFF as readonly string[]).includes(space.kind);
  const { data } = await space.supabase
    .from("profiles")
    .select("id, display_name, first_name, last_name, kind, title")
    .neq("id", space.id)
    .in("kind", staff ? [...ALL] : [...STAFF])
    .order("display_name");
  return (data ?? []) as Person[];
}

/** Nom complet, prénom + nom, ou prénom / nom seul s'il est unique. */
function findPerson(people: Person[], query: string): Person | Person[] {
  const q = norm(query);
  const full = (p: Person) => [p.display_name, `${p.first_name ?? ""} ${p.last_name ?? ""}`, `${p.last_name ?? ""} ${p.first_name ?? ""}`];
  const exact = people.filter((p) => full(p).some((n) => norm(n) === q));
  if (exact.length) return exact.length === 1 ? exact[0] : exact;
  const partial = people.filter((p) => norm(p.first_name ?? "") === q || norm(p.last_name ?? "") === q);
  return partial.length === 1 ? partial[0] : partial;
}

function pickSpaces(account: McpAccount, espace?: string): Space[] {
  if (!espace) return account.profiles;
  const q = norm(espace);
  return account.profiles.filter((p) => norm(p.label).includes(q));
}

const espaceParam = z
  .string()
  .optional()
  .describe("Espace d'où écrire (un morceau de son nom, tel que donné par « mon_compte », ex. « Enseignant · École du Weekend »). Utile seulement si le compte a plusieurs espaces.");

export function registerMessagerieTools(server: McpServer, getAccount: () => Promise<McpAccount>) {
  server.registerTool(
    "destinataires",
    {
      title: "Destinataires possibles",
      description:
        "Les personnes à qui l'on peut écrire dans la messagerie Préau, par espace du compte. À appeler avant « envoyer_message » pour connaître le nom exact des destinataires.",
      inputSchema: z.object({
        espace: espaceParam,
        recherche: z.string().optional().describe("Filtre sur le nom (sans tenir compte des accents ni de la casse)."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ espace, recherche }) => {
      const a = await getAccount();
      const spaces = pickSpaces(a, espace);
      if (!spaces.length)
        return text(`Aucun espace ne correspond à « ${espace} ». Espaces : ${a.profiles.map((p) => p.label).join(" ; ")}.`);
      const q = recherche ? norm(recherche) : "";
      const blocks = await Promise.all(
        spaces.map(async (s) => {
          const people = (await reachable(s)).filter((p) => !q || norm(p.display_name).includes(q));
          return [`${s.label} :`, ...(people.length ? people.map((p) => `- ${describe(p)}`) : ["  (personne)"])].join("\n");
        }),
      );
      return text(blocks.join("\n\n"));
    },
  );

  server.registerTool(
    "envoyer_message",
    {
      title: "Envoyer un message",
      description:
        "Envoie un message dans la messagerie Préau, comme depuis l'écran « Messagerie » ; les destinataires reçoivent aussi l'e-mail de notification. Ne l'appeler que sur demande explicite de la personne, avec un objet et un texte qu'elle a validés. Les noms des destinataires viennent de « destinataires ».",
      inputSchema: z.object({
        destinataires: z.array(z.string()).min(1).describe("Noms des destinataires (nom complet, ou prénom s'il est unique)."),
        objet: z.string().min(1).describe("Objet du message."),
        texte: z.string().min(1).describe("Texte du message."),
        espace: espaceParam,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ destinataires, objet, texte, espace }) => {
      if (!objet.trim()) return text("Indiquez un objet.");
      if (!texte.trim()) return text("Le message est vide.");
      const a = await getAccount();
      const spaces = pickSpaces(a, espace);
      if (!spaces.length)
        return text(`Aucun espace ne correspond à « ${espace} ». Espaces : ${a.profiles.map((p) => p.label).join(" ; ")}.`);

      // Les espaces d'où tous les destinataires sont joignables.
      const tries = await Promise.all(
        spaces.map(async (s) => {
          const people = await reachable(s);
          const ids: string[] = [];
          const names: string[] = [];
          const problems: string[] = [];
          for (const n of destinataires) {
            const r = findPerson(people, n);
            if (Array.isArray(r)) {
              problems.push(
                r.length
                  ? `« ${n} » correspond à plusieurs personnes : ${r.map(describe).join(", ")}.`
                  : `« ${n} » ne correspond à personne de joignable.`,
              );
            } else if (!ids.includes(r.id)) {
              ids.push(r.id);
              names.push(r.display_name);
            }
          }
          return { space: s, ids, names, problems };
        }),
      );
      const ok = tries.filter((t) => !t.problems.length);
      if (!ok.length) {
        return text(
          [
            "Message non envoyé :",
            ...tries.flatMap((t) => [`${t.space.label} :`, ...t.problems.map((p) => `- ${p}`)]),
            "",
            "Vérifier les noms avec « destinataires ».",
          ].join("\n"),
        );
      }
      if (ok.length > 1) {
        return text(
          `Message non envoyé : ces destinataires sont joignables depuis plusieurs espaces. Préciser « espace » parmi : ${ok.map((t) => t.space.label).join(" ; ")}.`,
        );
      }

      const { space, ids, names } = ok[0];
      const { data: id, error } = await space.supabase.rpc("send_message", {
        p_recipients: ids,
        p_subject: objet,
        p_body: texte,
      });
      if (error || !id) return text(`Le message n'a pas pu être envoyé${error ? ` : ${error.message}` : "."}`);
      try {
        await notifyNewMessage(id);
      } catch (e) {
        console.error("[préau] notification du message (MCP)", e);
      }
      return text(`Message envoyé depuis ${space.label} à ${names.join(", ")}.\nObjet : ${objet.trim()}`);
    },
  );
}
