"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Plus, Trash2, X, Eye, EyeOff, Crown, User, Lock, Upload, ImageIcon } from "lucide-react";

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const MAX = 1000;
      const scale = Math.min(MAX / img.width, MAX / img.height, 1);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("No se pudo procesar la imagen."));
            return;
          }
          resolve(new File([blob], "staff.jpg", { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen."));
    };
    img.src = url;
  });
}

type StaffMember = {
  id: string;
  role: string;
  user: { id: string; name: string | null; email: string | null; image: string | null; createdAt: string };
};

function Modal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-surface shadow-xl border border-border-subtle">
        <button onClick={onClose} className="absolute right-4 top-4 text-text-muted hover:text-text">
          <X className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>
  );
}

export default function StaffPage() {
  const { data: session } = useSession();
  const isOwner = (session?.user as { role?: string })?.role === "BUSINESS_OWNER";

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [plan, setPlan] = useState<string | null>(null);
  const [businessLogo, setBusinessLogo] = useState<string | null>(null);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);

  function loadStaff() {
    setLoading(true);
    fetch("/api/staff")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setStaff(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadStaff(); }, []);

  useEffect(() => {
    fetch("/api/admin/business")
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) return;
        setPlan(d.plan);
        setBusinessLogo(d.logo ?? null);
      });
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setShowModal(false);
      setForm({ name: "", email: "", password: "" });
      loadStaff();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(member: StaffMember) {
    if (!confirm(`¿Eliminar a ${member.user.name ?? member.user.email} del equipo?`)) return;
    await fetch(`/api/staff/${member.id}`, { method: "DELETE" });
    loadStaff();
  }

  async function updateStaffPhoto(member: StaffMember, image: string | null) {
    const res = await fetch(`/api/staff/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "No se pudo actualizar la foto.");
    setStaff((current) =>
      current.map((item) =>
        item.id === member.id ? { ...item, user: { ...item.user, image: data.user?.image ?? null } } : item
      )
    );
  }

  async function uploadStaffPhoto(member: StaffMember, file: File) {
    setUploadingPhotoId(member.id);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error ?? "Error al subir imagen.");
      await updateStaffPhoto(member, uploadData.url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al subir la foto.");
    } finally {
      setUploadingPhotoId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-text">Equipo</h2>
          <p className="mt-1 text-sm text-text-muted">
            {staff.length} miembro{staff.length !== 1 ? "s" : ""} en tu negocio
          </p>
        </div>
        {isOwner && (
          plan === "FREE" ? (
            <a
              href="/admin/plans"
              className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              <Lock className="h-4 w-4" />
              Plan Pro
            </a>
          ) : (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-card hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Agregar empleado
            </button>
          )
        )}
      </div>

      {plan === "FREE" && (
        <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary-soft px-5 py-4">
          <Crown className="h-5 w-5 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-primary">Plan Free: solo el dueño del negocio</p>
            <p className="text-xs text-primary mt-0.5">Actualizá al plan Pro para agregar empleados ilimitados.</p>
          </div>
          <a href="/admin/plans" className="shrink-0 rounded-xl bg-primary-soft0 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-container transition-colors">
            Actualizar
          </a>
        </div>
      )}

      <div className="rounded-2xl border border-border-subtle bg-surface shadow-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : staff.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-text-muted text-sm">No hay empleados en el equipo.</p>
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {staff.map((member) => (
              <div key={member.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-primary-soft text-primary font-semibold text-sm shrink-0">
                    {member.user.image || businessLogo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.user.image || businessLogo || ""}
                        alt={member.user.name ?? "Miembro del equipo"}
                        className={cn("h-full w-full", member.user.image ? "object-cover" : "bg-white object-contain p-1.5")}
                      />
                    ) : (
                      (member.user.name ?? member.user.email ?? "?").charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-text">{member.user.name ?? "Sin nombre"}</p>
                    <p className="text-xs text-text-muted">{member.user.email}</p>
                    {isOwner && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-background px-2.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:border-primary hover:text-primary">
                          {uploadingPhotoId === member.id ? (
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                          ) : member.user.image ? (
                            <ImageIcon className="h-3.5 w-3.5" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          {member.user.image ? "Cambiar foto" : "Agregar foto"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            disabled={uploadingPhotoId === member.id}
                            onChange={async (event) => {
                              const file = event.target.files?.[0];
                              if (!file) return;
                              await uploadStaffPhoto(member, file);
                              event.target.value = "";
                            }}
                          />
                        </label>
                        {member.user.image && (
                          <button
                            type="button"
                            onClick={() => updateStaffPhoto(member, null).catch((err) => alert(err instanceof Error ? err.message : "No se pudo quitar la foto."))}
                            className="text-xs font-medium text-danger hover:underline"
                          >
                            Quitar foto
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    member.role === "OWNER"
                      ? "bg-warning-soft text-warning"
                      : "bg-primary-soft text-primary"
                  }`}>
                    {member.role === "OWNER"
                      ? <><Crown className="h-3 w-3" /> Dueño</>
                      : <><User className="h-3 w-3" /> Staff</>
                    }
                  </span>
                  {isOwner && member.role !== "OWNER" && (
                    <button
                      onClick={() => handleRemove(member)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-danger hover:bg-danger-soft transition-colors"
                      title="Eliminar del equipo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <Modal onClose={() => { setShowModal(false); setError(""); }}>
          <form onSubmit={handleAdd} className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-text">Agregar empleado</h3>

            {error && (
              <div className="rounded-xl bg-danger-soft px-4 py-2 text-sm text-danger">{error}</div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Nombre</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="María González"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="maria@ejemplo.com"
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Contraseña inicial</label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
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
                {submitting ? "Agregando..." : "Agregar"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
