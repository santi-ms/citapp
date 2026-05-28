"use client";

import { useEffect, useState } from "react";
import { Plus, Power, PowerOff, Trash2, X, Eye, EyeOff, Pencil } from "lucide-react";

type Business = {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan: string;
  createdAt: string;
  owner: { id: string; name: string | null; email: string | null };
  _count: { bookings: number; staff: number };
  monthlyBookingsCount?: number;
  freePlanMonthlyLimit?: number | null;
};

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Activo", cls: "bg-success-soft text-success" },
  INACTIVE: { label: "Inactivo", cls: "bg-warning-soft text-warning" },
  SUSPENDED: { label: "Suspendido", cls: "bg-danger-soft text-danger" },
};

const PLAN_OPTIONS = ["FREE", "PRO"];

function Modal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-surface shadow-xl border border-border-subtle">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-text-muted hover:text-text"
        >
          <X className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>
  );
}

const STATUS_OPTIONS = ["ACTIVE", "INACTIVE", "SUSPENDED"];

export default function SuperAdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [editBusiness, setEditBusiness] = useState<Business | null>(null);
  const [editForm, setEditForm] = useState({ plan: "FREE", status: "ACTIVE" });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState("");

  const [form, setForm] = useState({
    businessName: "",
    slug: "",
    ownerName: "",
    ownerEmail: "",
    ownerPassword: "",
    plan: "FREE",
  });

  function loadBusinesses() {
    setLoading(true);
    fetch("/api/super-admin/businesses")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setBusinesses(data); })
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadBusinesses(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/super-admin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setShowModal(false);
      setForm({ businessName: "", slug: "", ownerName: "", ownerEmail: "", ownerPassword: "", plan: "FREE" });
      loadBusinesses();
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(business: Business) {
    const newStatus = business.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await fetch(`/api/super-admin/businesses/${business.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    loadBusinesses();
  }

  async function handleDelete(business: Business) {
    if (!confirm(`¿Eliminár "${business.name}" y todos sus datos? Esta acción no se puede deshacer.`)) return;
    await fetch(`/api/super-admin/businesses/${business.id}`, { method: "DELETE" });
    loadBusinesses();
  }

  // Auto-generar slug desde el nombre
  function handleNameChange(value: string) {
    const slug = value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    setForm((f) => ({ ...f, businessName: value, slug }));
  }

  function openEdit(business: Business) {
    setEditBusiness(business);
    setEditForm({ plan: business.plan, status: business.status });
    setEditError("");
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editBusiness) return;
    setEditSubmitting(true);
    setEditError("");
    try {
      const res = await fetch(`/api/super-admin/businesses/${editBusiness.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: editForm.plan, status: editForm.status }),
      });
      const data = await res.json();
      if (!res.ok) { setEditError(data.error ?? "Error al actualizar"); return; }
      setEditBusiness(null);
      loadBusinesses();
    } finally {
      setEditSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-text">Negocios</h2>
          <p className="mt-1 text-sm text-text-muted">
            {businesses.length} negocio{businesses.length !== 1 ? "s" : ""} registrado{businesses.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-card hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo negocio
        </button>
      </div>

      {/* Tabla */}
      <div className="rounded-2xl border border-border-subtle bg-surface shadow-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : businesses.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-text-muted">No hay negocios registrados.</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-3 text-sm text-primary hover:underline"
            >
              Crear el primero
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-background">
                  <th className="px-5 py-3 text-left font-medium text-text-muted">Negocio</th>
                  <th className="px-5 py-3 text-left font-medium text-text-muted">Owner</th>
                  <th className="px-4 py-3 text-center font-medium text-text-muted">Plan</th>
                  <th className="px-4 py-3 text-center font-medium text-text-muted">Reservas</th>
                  <th className="px-4 py-3 text-center font-medium text-text-muted">Estado</th>
                  <th className="px-4 py-3 text-center font-medium text-text-muted">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {businesses.map((b) => {
                  const status = STATUS_LABELS[b.status] ?? { label: b.status, cls: "" };
                  const monthlyBookings = b.monthlyBookingsCount ?? 0;
                  const freeLimit = b.freePlanMonthlyLimit ?? 10;
                  const usageCls =
                    monthlyBookings >= freeLimit
                      ? "bg-danger-soft text-danger"
                      : monthlyBookings >= freeLimit - 2
                        ? "bg-warning-soft text-warning"
                        : "bg-success-soft text-success";
                  return (
                    <tr key={b.id} className="hover:bg-background/50 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-medium text-text">{b.name}</p>
                        <p className="text-xs text-text-muted">/{b.slug}</p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-text">{b.owner.name}</p>
                        <p className="text-xs text-text-muted">{b.owner.email}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                          {b.plan}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {b.plan === "FREE" ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${usageCls}`}>
                              {monthlyBookings}/{freeLimit} este mes
                            </span>
                            <span className="text-[11px] text-text-muted">Total {b._count.bookings}</span>
                          </div>
                        ) : (
                          <span className="text-text-muted">{b._count.bookings}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.cls}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEdit(b)}
                            title="Editar plan y estado"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-muted hover:bg-background transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => toggleStatus(b)}
                            title={b.status === "ACTIVE" ? "Desactivar" : "Activar"}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                              b.status === "ACTIVE"
                                ? "text-warning hover:bg-warning-soft"
                                : "text-success hover:bg-success-soft"
                            }`}
                          >
                            {b.status === "ACTIVE" ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                          </button>
                          <button
                            onClick={() => handleDelete(b)}
                            title="Eliminar"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-danger hover:bg-danger-soft transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal editar negocio */}
      {editBusiness && (
        <Modal onClose={() => setEditBusiness(null)}>
          <form onSubmit={handleEdit} className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-text">Editar negocio</h3>
            <p className="text-sm text-text-muted">{editBusiness.name}</p>

            {editError && (
              <div className="rounded-xl bg-danger-soft px-4 py-2 text-sm text-danger">{editError}</div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Plan</label>
                <select
                  value={editForm.plan}
                  onChange={(e) => setEditForm((f) => ({ ...f, plan: e.target.value }))}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {PLAN_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Estado</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]?.label ?? s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditBusiness(null)}
                className="flex-1 rounded-xl border border-border-subtle px-4 py-2 text-sm font-medium text-text hover:bg-background transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={editSubmitting}
                className="flex-1 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {editSubmitting ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal crear negocio */}
      {showModal && (
        <Modal onClose={() => { setShowModal(false); setError(""); }}>
          <form onSubmit={handleCreate} className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-text">Nuevo negocio</h3>

            {error && (
              <div className="rounded-xl bg-danger-soft px-4 py-2 text-sm text-danger">{error}</div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Nombre del negocio</label>
                <input
                  required
                  value={form.businessName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Peluquería Mario"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Slug (URL pública)</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-muted">/reservar/</span>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="peluqueria-mario"
                    className="flex-1 rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Nombre del responsable</label>
                <input
                  value={form.ownerName}
                  onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
                  placeholder="Mario García"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Email del responsable</label>
                <input
                  required
                  type="email"
                  value={form.ownerEmail}
                  onChange={(e) => setForm((f) => ({ ...f, ownerEmail: e.target.value }))}
                  placeholder="mario@peluqueria.com"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Contraseña inicial</label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={form.ownerPassword}
                    onChange={(e) => setForm((f) => ({ ...f, ownerPassword: e.target.value }))}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 pr-10 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Plan</label>
                <select
                  value={form.plan}
                  onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {PLAN_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setShowModal(false); setError(""); }}
                className="flex-1 rounded-xl border border-border-subtle px-4 py-2 text-sm font-medium text-text hover:bg-background transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {submitting ? "Creando..." : "Crear negocio"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
