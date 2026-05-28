import type { ReactNode } from "react";
import { MainShell } from "@/components/layout/MainShell";
import { Home, CalendarDays, Plus, UserCircle } from "lucide-react";

export default function ReservarLayout({ children }: { children: ReactNode }) {
  return (
    <MainShell
      appLabel="Citalo"
      minimalHeader={true}
      showBottomNav={true}
      desktopSidebarFrom="md"
      navItems={[
        { label: "Inicio", href: "/dashboard", icon: <Home className="h-5 w-5" /> },
        { label: "Mis reservas", href: "/mis-reservas", icon: <CalendarDays className="h-5 w-5" /> },
        { label: "Reservar turno", href: "/reservar", icon: <Plus className="h-5 w-5" /> },
        { label: "Mi perfil", href: "/perfil", icon: <UserCircle className="h-5 w-5" /> },
      ]}
    >
      {children}
    </MainShell>
  );
}

