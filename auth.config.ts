import type { NextAuthConfig } from "next-auth";

// Edge-safe config: no Prisma, solo lee/escribe el token JWT.
// Usado por middleware (Edge Runtime) y como base para auth.ts.
export const authConfig = {
  session: { strategy: "jwt" as const, maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = (user as { role?: string }).role;
        token.businessId = (user as { businessId?: string | null }).businessId ?? null;
        token.businessSlug = (user as { businessSlug?: string | null }).businessSlug ?? null;
        token.isNewUser = (user as { isNewUser?: boolean }).isNewUser ?? false;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        session.user.name = token.name as string | null;
        session.user.email = (token.email as string | null) ?? "";
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { businessId?: string | null }).businessId = token.businessId as string | null;
        (session.user as { businessSlug?: string | null }).businessSlug = token.businessSlug as string | null;
        (session.user as { isNewUser?: boolean }).isNewUser = (token.isNewUser as boolean) ?? false;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
