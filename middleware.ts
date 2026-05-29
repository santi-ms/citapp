import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

const PUBLIC_ROUTES = ["/", "/login", "/post-login", "/registro", "/registro/negocio", "/registro/usuario", "/cuenta-eliminada", "/verificar-email", "/terminos", "/privacidad", "/forgot-password", "/reset-password"];

function isPublic(pathname: string) {
  return (
    PUBLIC_ROUTES.includes(pathname) ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/admin/make-super-admin") ||
    pathname.startsWith("/reservar") ||
    pathname.startsWith("/b/")
  );
}

function getDashboardByRole(role?: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "/super-admin/dashboard";
    case "BUSINESS_OWNER":
    case "STAFF":
      return "/admin/dashboard";
    case "USER":
      return "/dashboard";
    default:
      return "/login";
  }
}

export default auth(function middleware(req) {
  const { pathname } = req.nextUrl;

  function redirectTo(path: string) {
    const url = req.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    return NextResponse.redirect(url);
  }

  // /home → /
  if (pathname === "/home") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (isPublic(pathname)) return NextResponse.next();

  const session = req.auth;

  if (!session) {
    const login = req.nextUrl.clone();
    login.pathname = "/login";
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  const role = (session.user as { role?: string })?.role;
  const businessId = (session.user as { businessId?: string | null })?.businessId;

  // BUSINESS_OWNER sin negocio → forzar onboarding
  if (role === "BUSINESS_OWNER" && !businessId && !pathname.startsWith("/onboarding")) {
    return redirectTo("/onboarding/negocio");
  }

  // Permitir acceso a onboarding para BUSINESS_OWNER
  if (pathname.startsWith("/onboarding")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/super-admin")) {
    if (role !== "SUPER_ADMIN") return redirectTo(getDashboardByRole(role));
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const clientRoutes = ["/dashboard", "/mis-reservas", "/perfil"];
  if (clientRoutes.some((r) => pathname.startsWith(r))) {
    if (role !== "USER") return redirectTo(getDashboardByRole(role));
    return NextResponse.next();
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)" ],
};
