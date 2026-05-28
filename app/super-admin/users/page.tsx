"use client";

import { useEffect, useState } from "react";

type User = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  createdAt: string;
};

const ROLE_LABELS: Record<string, { label: string; cls: string }> = {
  SUPER_ADMIN: { label: "Super Admin", cls: "bg-danger-soft text-danger" },
  BUSINESS_OWNER: { label: "Negocio", cls: "bg-primary-soft text-primary" },
  STAFF: { label: "Staff", cls: "bg-info-soft text-info" },
  USER: { label: "Cliente", cls: "bg-success-soft text-success" },
};

export default function SuperAdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/super-admin/users")
      .then((r) => r.json())
      .then(setUsers)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-text">Usuarios</h2>
        <p className="mt-1 text-sm text-text-muted">
          {users.length} usuario{users.length !== 1 ? "s" : ""} registrado{users.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-surface shadow-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-background">
                  <th className="px-5 py-3 text-left font-medium text-text-muted">Nombre</th>
                  <th className="px-5 py-3 text-left font-medium text-text-muted">Email</th>
                  <th className="px-4 py-3 text-center font-medium text-text-muted">Rol</th>
                  <th className="px-4 py-3 text-left font-medium text-text-muted">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {users.map((u) => {
                  const role = ROLE_LABELS[u.role] ?? { label: u.role, cls: "" };
                  return (
                    <tr key={u.id} className="hover:bg-background/50 transition-colors">
                      <td className="px-5 py-3 font-medium text-text">{u.name ?? "—"}</td>
                      <td className="px-5 py-3 text-text-muted">{u.email}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${role.cls}`}>
                          {role.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-text-muted">
                        {new Date(u.createdAt).toLocaleDateString("es-AR")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
