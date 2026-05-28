import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: String(credentials.email) },
          include: {
            ownedBusiness: { select: { id: true, slug: true } },
            staffMemberships: {
              include: { business: { select: { id: true, slug: true } } },
            },
          },
        });

        if (!user || !user.password) return null;
        const ok = await bcrypt.compare(String(credentials.password), user.password);
        if (!ok) return null;

        const verificationRequiredFrom = new Date("2026-03-26T00:00:00Z");
        if (!user.emailVerified && user.createdAt >= verificationRequiredFrom) {
          throw new Error("EMAIL_NOT_VERIFIED");
        }

        let businessId: string | null = null;
        let businessSlug: string | null = null;

        if (user.role === "BUSINESS_OWNER" && user.ownedBusiness) {
          businessId = user.ownedBusiness.id;
          businessSlug = user.ownedBusiness.slug;
        } else if (user.role === "STAFF" && user.staffMemberships.length > 0) {
          businessId = user.staffMemberships[0].business.id;
          businessSlug = user.staffMemberships[0].business.slug;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          businessId,
          businessSlug,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const email = profile?.email;
        if (!email) return false;

        let dbUser = await prisma.user.findUnique({
          where: { email },
          include: {
            ownedBusiness: { select: { id: true, slug: true } },
            staffMemberships: {
              include: { business: { select: { id: true, slug: true } } },
            },
          },
        });
        const existingUser = !!dbUser;
        if (!dbUser) {
          dbUser = await prisma.user.create({
            data: {
              email,
              name: profile?.name ?? null,
              image: (profile as { picture?: string })?.picture ?? null,
              emailVerified: new Date(),
              role: "USER",
            },
            include: {
              ownedBusiness: { select: { id: true, slug: true } },
              staffMemberships: {
                include: { business: { select: { id: true, slug: true } } },
              },
            },
          });
        } else if (!dbUser.emailVerified) {
          await prisma.user.update({
            where: { email },
            data: { emailVerified: new Date() },
          });
        }

        // Poblar el user object para que el jwt callback no necesite hacer otra query
        user.id = dbUser.id;
        (user as { role?: string }).role = dbUser.role;
        (user as { isNewUser?: boolean }).isNewUser = !existingUser;

        if (dbUser.role === "BUSINESS_OWNER" && dbUser.ownedBusiness) {
          (user as { businessId?: string | null }).businessId = dbUser.ownedBusiness.id;
          (user as { businessSlug?: string | null }).businessSlug = dbUser.ownedBusiness.slug;
        } else if (dbUser.role === "STAFF" && dbUser.staffMemberships.length > 0) {
          (user as { businessId?: string | null }).businessId = dbUser.staffMemberships[0].business.id;
          (user as { businessSlug?: string | null }).businessSlug = dbUser.staffMemberships[0].business.slug;
        } else {
          (user as { businessId?: string | null }).businessId = null;
          (user as { businessSlug?: string | null }).businessSlug = null;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (trigger === "update") {
        const update = (session ?? {}) as { name?: string; email?: string; user?: { name?: string; email?: string } };
        const nextName = update.user?.name ?? update.name;
        const nextEmail = update.user?.email ?? update.email;
        if (typeof nextName === "string") token.name = nextName;
        if (typeof nextEmail === "string") token.email = nextEmail;

        if (token.id) {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            include: {
              ownedBusiness: { select: { id: true, slug: true } },
              staffMemberships: {
                include: { business: { select: { id: true, slug: true } } },
              },
            },
          });

          if (dbUser) {
            token.role = dbUser.role;
            token.businessId = null;
            token.businessSlug = null;

            if (dbUser.role === "BUSINESS_OWNER" && dbUser.ownedBusiness) {
              token.businessId = dbUser.ownedBusiness.id;
              token.businessSlug = dbUser.ownedBusiness.slug;
            } else if (dbUser.role === "STAFF" && dbUser.staffMemberships.length > 0) {
              token.businessId = dbUser.staffMemberships[0].business.id;
              token.businessSlug = dbUser.staffMemberships[0].business.slug;
            }
          }
        }
      }

      // Lógica base (Edge-safe): copia datos del user al token en el login inicial
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = (user as { role?: string }).role;
        token.businessId = (user as { businessId?: string | null }).businessId ?? null;
        token.businessSlug = (user as { businessSlug?: string | null }).businessSlug ?? null;
        token.isNewUser = (user as { isNewUser?: boolean }).isNewUser ?? false;
      }

      // Fallback Prisma (Node.js only): refresca role si falta (tokens legacy)
      if (!token.role && token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          include: {
            ownedBusiness: { select: { id: true, slug: true } },
            staffMemberships: {
              include: { business: { select: { id: true, slug: true } } },
            },
          },
        });
        if (dbUser) {
          token.role = dbUser.role;
          if (dbUser.role === "BUSINESS_OWNER" && dbUser.ownedBusiness) {
            token.businessId = dbUser.ownedBusiness.id;
            token.businessSlug = dbUser.ownedBusiness.slug;
          } else if (dbUser.role === "STAFF" && dbUser.staffMemberships.length > 0) {
            token.businessId = dbUser.staffMemberships[0].business.id;
            token.businessSlug = dbUser.staffMemberships[0].business.slug;
          }
        }
      }

      // Refresca businessId si falta (BUSINESS_OWNER/STAFF que crearon negocio después del login)
      const role = token.role as string | undefined;
      if (!token.businessId && (role === "BUSINESS_OWNER" || role === "STAFF")) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          include: {
            ownedBusiness: { select: { id: true, slug: true } },
            staffMemberships: {
              include: { business: { select: { id: true, slug: true } } },
            },
          },
        });
        if (dbUser?.role === "BUSINESS_OWNER" && dbUser.ownedBusiness) {
          token.businessId = dbUser.ownedBusiness.id;
          token.businessSlug = dbUser.ownedBusiness.slug;
        } else if (dbUser?.role === "STAFF" && dbUser.staffMemberships.length > 0) {
          token.businessId = dbUser.staffMemberships[0].business.id;
          token.businessSlug = dbUser.staffMemberships[0].business.slug;
        }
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
});
