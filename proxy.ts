import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// /api/notifications : appelé chaque minute par la base (pg_cron) ; n'envoie que les notifications dues.
// /api/mcp et /.well-known : connecteur MCP, authentifié par jeton OAuth (pas de cookie).
// /oauth/consent : renvoie lui-même vers /connexion en gardant la demande d'accès.
const PUBLIC_PATHS = [
  "/connexion",
  "/design-system",
  "/compte-non-rattache",
  "/api/notifications",
  "/api/mcp",
  "/.well-known",
  "/oauth",
];

/** Rafraîchit la session Supabase et protège les écrans de l'application. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = path === "/" ? "" : `?suite=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  if (signedIn && (path === "/connexion" || path === "/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/accueil";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico|.*\\.(?:svg|png|jpg|webp|woff2?)$).*)"],
};
