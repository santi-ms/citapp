import type { ReactNode } from "react";
import { MainShell } from "@/components/layout/MainShell";

export default function ClientLayout({ children }: { children: ReactNode }) {
  // Reutilizamos el mismo shell visual por ahora;
  // más adelante se puede diferenciar branding/menú.
  return <MainShell title="My Bookings">{children}</MainShell>;
}

