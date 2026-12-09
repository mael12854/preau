import { createClient } from "@supabase/supabase-js";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { registerPreauTools } from "@/lib/mcp/tools";

/**
 * Connecteur MCP de Préau (Claude, etc.) : https://<domaine>/api/mcp
 * Authentification : OAuth 2.1 de Supabase Auth (fiche de consentement : /oauth/consent).
 * Le jeton reçu est un JWT de la personne : toutes les lectures passent par la RLS.
 */

const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

async function verifyToken(_req: Request, token?: string) {
  if (!token) return undefined;
  const { data, error } = await auth.auth.getClaims(token);
  const claims = data?.claims;
  if (error || !claims?.sub || claims.role !== "authenticated") return undefined;
  return {
    token,
    clientId: typeof claims.client_id === "string" ? claims.client_id : "preau",
    scopes: typeof claims.scope === "string" ? claims.scope.split(" ").filter(Boolean) : [],
    expiresAt: typeof claims.exp === "number" ? claims.exp : undefined,
    extra: { userId: claims.sub },
  };
}

const handler = withMcpAuth(
  async (req) => {
    const info = req.auth!;
    const mcp = createMcpHandler((server) => registerPreauTools(server, info.token, String(info.extra?.userId)), {
      serverInfo: { name: "preau", version: "0.1.0" },
    });
    return mcp(req);
  },
  verifyToken,
  { required: true, resourceMetadataPath: "/.well-known/oauth-protected-resource/api/mcp" },
);

export { handler as GET, handler as POST, handler as DELETE };
