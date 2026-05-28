"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";

export default function CuentaEliminadaPage() {
  useEffect(() => {
    signOut({ redirect: false }).then(() => {
      window.location.href = "/";
    });
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center max-w-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <span className="text-3xl">🗑️</span>
        </div>
        <h1 className="text-xl font-bold text-text mb-2">Negocio eliminado</h1>
        <p className="text-sm text-text-muted mb-6">
          Esta cuenta ya no tiene un negocio activo. Cerrando sesión...
        </p>
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent inline-block" />
      </div>
    </main>
  );
}
