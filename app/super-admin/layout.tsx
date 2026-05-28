import type { ReactNode } from "react";
import { MainShell } from "@/components/layout/MainShell";
import { LayoutDashboard, Building2, Users } from "lucide-react";

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return (
    <MainShell
      appLabel="Citalo"
      minimalHeader={true}
      navItems={[
        { label: "Dashboard", href: "/super-admin/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
        { label: "Negocios", href: "/super-admin/businesses", icon: <Building2 className="h-5 w-5" /> },
        { label: "Usuarios", href: "/super-admin/users", icon: <Users className="h-5 w-5" /> },
      ]}
    >
      {children}
    </MainShell>
  );
}

