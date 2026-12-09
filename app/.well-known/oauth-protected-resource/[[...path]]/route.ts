import { generateProtectedResourceMetadata, getPublicOrigin, metadataCorsOptionsRequestHandler } from "mcp-handler";

/**
 * RFC 9728 : indique aux clients MCP que Préau s'authentifie auprès de Supabase Auth (OAuth 2.1).
 * Servi à la racine et à /.well-known/oauth-protected-resource/api/mcp ; la ressource protégée est /api/mcp.
 */
export function GET(req: Request) {
  const metadata = generateProtectedResourceMetadata({
    authServerUrls: [`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`],
    resourceUrl: `${getPublicOrigin(req)}/api/mcp`,
    additionalMetadata: { resource_name: "Préau" },
  });
  return Response.json(metadata, {
    headers: { "Cache-Control": "max-age=3600", "Access-Control-Allow-Origin": "*" },
  });
}

export const OPTIONS = metadataCorsOptionsRequestHandler();
