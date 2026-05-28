import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { MainShell } from "@/components/layout/MainShell";
import { PlanVerifier } from "@/components/admin/PlanVerifier";
import { ReservbotDrawer } from "@/components/admin/ReservbotDrawer";
import { LayoutDashboard, Briefcase, Clock, CalendarDays, Users, Settings, BarChart2, UserCog, CreditCard } from "lucide-react";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = (session.user as { id?: string })?.id;
  const businessId = (session.user as { businessId?: string | null })?.businessId;
  let effectiveRole = (session.user as { role?: string })?.role;

  // Siempre verificar que el negocio exista en la DB
  let business: { id: string; plan: string } | null = null;

  if (businessId) {
    const biz = await prisma.business.findUnique({
      where: { id: businessId },
      select: { id: true, plan: true },
    });
    business = biz;
  }

  if (userId && (!effectiveRole || effectiveRole === "USER")) {
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    effectiveRole = dbUser?.role ?? effectiveRole;
  }

  // Si no tiene businessId o el negocio no existe, buscar por owner
  if (!business && userId) {
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, ownedBusiness: { select: { id: true, plan: true } } },
    });
    effectiveRole = dbUser?.role ?? effectiveRole;
    business = dbUser?.ownedBusiness ?? null;
  }

  // Staff puede operar desde el admin aunque no sea owner del negocio.
  if (!business && userId) {
    const membership = await prisma.businessStaff.findFirst({
      where: { userId },
      select: { business: { select: { id: true, plan: true } } },
    });
    business = membership?.business ?? null;
  }

  // Sin negocio activo → cerrar sesión
  if (!business) {
    if (effectiveRole === "USER") redirect("/dashboard");
    redirect("/cuenta-eliminada");
  }

  const isOwner = effectiveRole === "BUSINESS_OWNER";

  const ownerNav = [
    { label: "Dashboard", href: "/admin/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Clientes", href: "/admin/clients", icon: <Users className="h-5 w-5" /> },
    { label: "Servicios", href: "/admin/services", icon: <Briefcase className="h-5 w-5" /> },
    { label: "Disponibilidad", href: "/admin/availability", icon: <Clock className="h-5 w-5" /> },
    { label: "Calendario", href: "/admin/calendar", icon: <CalendarDays className="h-5 w-5" /> },
    { label: "Equipo", href: "/admin/staff", icon: <UserCog className="h-5 w-5" /> },
    { label: "Reportes", href: "/admin/reports", icon: <BarChart2 className="h-5 w-5" /> },
    { label: "Planes", href: "/admin/plans", icon: <CreditCard className="h-5 w-5" /> },
    { label: "Configuración", href: "/admin/settings", icon: <Settings className="h-5 w-5" /> },
  ];

  const staffNav = [
    { label: "Dashboard", href: "/admin/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Clientes", href: "/admin/clients", icon: <Users className="h-5 w-5" /> },
    { label: "Disponibilidad", href: "/admin/availability", icon: <Clock className="h-5 w-5" /> },
    { label: "Calendario", href: "/admin/calendar", icon: <CalendarDays className="h-5 w-5" /> },
  ];

  return (
    <MainShell
      appLabel="Citalo"
      minimalHeader={true}
      navItems={isOwner ? ownerNav : staffNav}
    >
      {isOwner && <PlanVerifier />}
      {children}
      {business.plan === "PRO" && <ReservbotDrawer />}
    </MainShell>
  );
}

