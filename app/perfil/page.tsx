"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { UserCircle, Phone, Mail, Building2, Lock, Check, AlertCircle, Pencil, X, Shield, Calendar, CalendarCheck, Star } from "lucide-react";

type Profile = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  businessName: string | null;
  timezone: string | null;
  role: string;
  createdAt: string;
};

type BookingStats = { total: number; upcoming: number; completed: number };

function Field({ label, value, icon }: { label: string; value: string | null | undefined; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      {icon && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-text-muted">
          {icon}
        </div>
      )}
      <div>
        <p className="text-[11px] font-bold text-text-muted uppercase tracking-wide mb-0.5">{label}</p>
        <p className="text-sm font-medium text-text">{value || <span className="text-text-muted italic font-normal">No configurado</span>}</p>
      </div>
    </div>
  );
}

function Toast({ message, type, onClose }: { message: string; type: "success" | "error"; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={cn(
      "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl px-5 py-3.5 shadow-2xl text-sm font-semibold",
      type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
    )}>
      {type === "success" ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
      {message}
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}

export default function PerfilPage() {
  const { data: session, update: updateSession } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<BookingStats>({ total: 0, upcoming: 0, completed: 0 });
  const [editingInfo, setEditingInfo] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailStep, setEmailStep] = useState<"request" | "confirm">("request");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);

  const clientId = (session?.user as { id?: string })?.id;

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data) {
          setProfile(data);
          setName(data.name ?? "");
          setPhone(data.phone ?? "");
          setBusinessName(data.businessName ?? "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  // Fetch booking stats
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/bookings?clientId=${encodeURIComponent(clientId)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((bookings: { startTime: string; status: string }[]) => {
        if (!Array.isArray(bookings)) return;
        const now = new Date();
        const upcoming = bookings.filter(b => new Date(b.startTime) >= now && b.status !== "CANCELLED" && b.status !== "REJECTED").length;
        const completed = bookings.filter(b => new Date(b.startTime) < now && b.status === "CONFIRMED").length;
        const total = upcoming + completed;
        setStats({ total, upcoming, completed });
      })
      .catch(() => {});
  }, [clientId]);

  const saveInfo = async () => {
    setFormError(null);
    if (!name.trim()) { setFormError("El nombre no puede estar vacío."); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), businessName: businessName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al guardar.");
      setProfile((p) => p ? { ...p, ...data } : data);
      await updateSession({ name: data.name });
      setEditingInfo(false);
      setToast({ message: "Perfil actualizado correctamente.", type: "success" });
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    setFormError(null);
    if (!currentPassword) { setFormError("Ingresá tu contraseña actual."); return; }
    if (newPassword.length < 8) { setFormError("La nueva contraseña debe tener al menos 8 caracteres."); return; }
    if (newPassword !== confirmPassword) { setFormError("Las contraseñas no coinciden."); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al cambiar contraseña.");
      setEditingPassword(false);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setToast({ message: "Contraseña cambiada correctamente.", type: "success" });
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Error al cambiar contraseña.");
    } finally {
      setSaving(false);
    }
  };

  const requestEmailChange = async () => {
    setEmailError(null);
    if (!newEmail.trim()) { setEmailError("Ingresa el nuevo email."); return; }
    if (!emailPassword) { setEmailError("Ingresa tu contrasena actual."); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/profile/change-email/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail: newEmail.trim(), currentPassword: emailPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el codigo.");
      setEmailStep("confirm");
      setToast({ message: "Te enviamos un codigo al nuevo email.", type: "success" });
    } catch (e) {
      setEmailError(e instanceof Error ? e.message : "No se pudo enviar el codigo.");
    } finally {
      setSaving(false);
    }
  };

  const confirmEmailChange = async () => {
    setEmailError(null);
    if (emailCode.trim().length !== 6) { setEmailError("Ingresa el codigo de 6 digitos."); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/profile/change-email/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail: newEmail.trim(), code: emailCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo confirmar el cambio.");
      setProfile((p) => p ? { ...p, ...data } : data);
      await updateSession({ user: { email: data.email, name: data.name } });
      cancelEmailChange();
      setToast({ message: "Email actualizado correctamente.", type: "success" });
    } catch (e) {
      setEmailError(e instanceof Error ? e.message : "No se pudo confirmar el cambio.");
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setEditingInfo(false);
    setFormError(null);
    if (profile) { setName(profile.name ?? ""); setPhone(profile.phone ?? ""); setBusinessName(profile.businessName ?? ""); }
  };

  const cancelPassword = () => {
    setEditingPassword(false);
    setFormError(null);
    setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
  };

  const cancelEmailChange = () => {
    setEditingEmail(false);
    setEmailStep("request");
    setNewEmail("");
    setEmailPassword("");
    setEmailCode("");
    setEmailError(null);
  };

  if (loading) {
    return (
      <div className="w-full space-y-4">
        <div className="h-[112px] rounded-2xl bg-[#f5ede0]/60 animate-pulse" />
        <div className="grid grid-cols-3 gap-3">
          {[0,1,2].map(i => <div key={i} className="h-20 rounded-2xl bg-white animate-pulse shadow-card" />)}
        </div>
        <div className="h-48 rounded-2xl bg-white animate-pulse shadow-card" />
        <div className="h-24 rounded-2xl bg-white animate-pulse shadow-card" />
      </div>
    );
  }

  const initials = profile?.name
    ? profile.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("es-AR", { month: "long", year: "numeric" })
    : "";

  return (
    <div className="w-full space-y-4">
      {/* ── Hero ── */}
      <div className="relative overflow-hidden rounded-2xl bg-[#f5ede0]">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#eddfc8]/60 to-transparent pointer-events-none" />
        <div className="absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-primary/10 pointer-events-none" />

        <div className="relative flex items-center gap-5 px-6 py-6 md:px-8 md:py-7">
          {/* Avatar */}
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-container text-white text-2xl font-black shadow-lg shadow-primary/25 ring-4 ring-white/60">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-text-muted mb-1">Mi perfil</p>
            <h1 className="text-2xl md:text-3xl font-black text-text tracking-tight leading-none truncate">
              {profile?.name ?? "Sin nombre"}
            </h1>
            <p className="text-sm text-text-muted mt-1 truncate">{profile?.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="rounded-full bg-primary-soft text-primary text-[10px] font-bold px-2.5 py-0.5 ring-1 ring-primary/20">
                {profile?.role === "ADMIN" ? "Administrador" : "Usuario"}
              </span>
              <span className="flex items-center gap-1 text-xs text-text-muted">
                <Calendar className="h-3 w-3" />
                Desde {memberSince}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { value: stats.upcoming,  label: "PRÓXIMOS",    icon: <CalendarCheck className="h-5 w-5" /> },
          { value: stats.completed, label: "COMPLETADOS", icon: <Star className="h-5 w-5" /> },
          { value: stats.total,     label: "TOTAL",       icon: <Calendar className="h-5 w-5" /> },
        ].map(({ value, label, icon }) => (
          <div key={label} className="rounded-2xl bg-white shadow-card ring-1 ring-black/[0.04] px-4 py-4">
            <p className="text-[10px] font-bold text-text-muted tracking-widest">{label}</p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-3xl font-black text-text leading-none tabular-nums">{value}</p>
              <span className="text-text-muted/40 mb-0.5">{icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Información personal */}
      <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-gray-50/50">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
              <UserCircle className="h-3.5 w-3.5 text-primary" />
            </div>
            <h2 className="text-sm font-bold text-text">Información personal</h2>
          </div>
          {!editingInfo && (
            <button
              onClick={() => { setEditingInfo(true); setFormError(null); }}
              className="flex items-center gap-1.5 rounded-full bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-text hover:bg-primary-soft hover:text-primary ring-1 ring-gray-100 hover:ring-primary/20 transition-all"
            >
              <Pencil className="h-3 w-3" /> Editar
            </button>
          )}
        </div>

        <div className="p-5">
          {!editingInfo ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Nombre completo" value={profile?.name} icon={<UserCircle className="h-4 w-4" />} />
              <Field label="Email" value={profile?.email} icon={<Mail className="h-4 w-4" />} />
              <Field label="Teléfono" value={profile?.phone} icon={<Phone className="h-4 w-4" />} />
              {profile?.role === "ADMIN" && (
                <Field label="Nombre del negocio" value={profile?.businessName} icon={<Building2 className="h-4 w-4" />} />
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Nombre completo *</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-gray-50 px-3.5 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Email</label>
                  <input
                    value={profile?.email ?? ""}
                    disabled
                    className="w-full rounded-xl border border-border-subtle bg-gray-100 px-3.5 py-2.5 text-sm text-text-muted cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Teléfono</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-gray-50 pl-10 pr-3.5 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                      placeholder="+54 11 1234-5678"
                    />
                  </div>
                </div>
                {profile?.role === "ADMIN" && (
                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Nombre del negocio</label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                      <input
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full rounded-xl border border-border-subtle bg-gray-50 pl-10 pr-3.5 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                        placeholder="Nombre de tu negocio"
                      />
                    </div>
                  </div>
                )}
              </div>
              {formError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {formError}
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <button onClick={cancelEdit} className="flex-1 rounded-xl border border-border-subtle bg-white py-2.5 text-sm font-semibold text-text hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={saveInfo}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : "Guardar cambios"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cambiar email */}
      <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-gray-50/50">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-3.5 w-3.5 text-primary" />
            </div>
            <h2 className="text-sm font-bold text-text">Correo de acceso</h2>
          </div>
          {!editingEmail && (
            <button
              onClick={() => { setEditingEmail(true); setNewEmail(profile?.email ?? ""); setEmailError(null); }}
              className="flex items-center gap-1.5 rounded-full bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-text hover:bg-primary-soft hover:text-primary ring-1 ring-gray-100 hover:ring-primary/20 transition-all"
            >
              <Pencil className="h-3 w-3" /> Cambiar email
            </button>
          )}
        </div>

        <div className="p-5">
          {!editingEmail ? (
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
                <Mail className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-text">{profile?.email}</p>
                <p className="text-xs text-text-muted">Este email se usa para iniciar sesion, recibir confirmaciones y recuperar tu cuenta.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {emailStep === "request" ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Nuevo email</label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-gray-50 px-3.5 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                      placeholder="nuevo@email.com"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Contrasena actual</label>
                    <input
                      type="password"
                      value={emailPassword}
                      onChange={(e) => setEmailPassword(e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-gray-50 px-3.5 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                      placeholder="••••••••"
                    />
                    <p className="mt-1 text-xs text-text-muted">Vamos a enviar un codigo al nuevo email antes de actualizarlo.</p>
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">Codigo enviado a {newEmail}</label>
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    value={emailCode}
                    onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="w-full rounded-xl border border-border-subtle bg-gray-50 px-3.5 py-2.5 text-center text-lg font-black tracking-[0.3em] text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                    placeholder="000000"
                  />
                  <p className="mt-1 text-xs text-text-muted">Cuando confirmes, vas a iniciar sesion con este nuevo email.</p>
                </div>
              )}

              {emailError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {emailError}
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button onClick={cancelEmailChange} className="flex-1 rounded-xl border border-border-subtle bg-white py-2.5 text-sm font-semibold text-text hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                {emailStep === "request" ? (
                  <button
                    onClick={requestEmailChange}
                    disabled={saving}
                    className="flex-1 rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {saving ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Enviando...</> : "Enviar codigo"}
                  </button>
                ) : (
                  <button
                    onClick={confirmEmailChange}
                    disabled={saving}
                    className="flex-1 rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {saving ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Confirmando...</> : "Confirmar email"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cambiar contraseña */}
      <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-gray-50/50">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-3.5 w-3.5 text-primary" />
            </div>
            <h2 className="text-sm font-bold text-text">Seguridad</h2>
          </div>
          {!editingPassword && (
            <button
              onClick={() => { setEditingPassword(true); setFormError(null); }}
              className="flex items-center gap-1.5 rounded-full bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-text hover:bg-primary-soft hover:text-primary ring-1 ring-gray-100 hover:ring-primary/20 transition-all"
            >
              <Pencil className="h-3 w-3" /> Cambiar contraseña
            </button>
          )}
        </div>

        <div className="p-5">
          {!editingPassword ? (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                <Lock className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-text">Contraseña configurada</p>
                <p className="text-xs text-text-muted">Tu cuenta está protegida con contraseña</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {(["Contraseña actual", "Nueva contraseña", "Confirmar nueva contraseña"] as const).map((label, i) => {
                const vals = [currentPassword, newPassword, confirmPassword];
                const setters = [setCurrentPassword, setNewPassword, setConfirmPassword];
                const hints = ["", "Mínimo 8 caracteres", ""];
                return (
                  <div key={label}>
                    <label className="block text-[11px] font-bold text-text-muted uppercase tracking-wide mb-1.5">{label}</label>
                    <input
                      type="password"
                      value={vals[i]}
                      onChange={(e) => setters[i](e.target.value)}
                      className="w-full rounded-xl border border-border-subtle bg-gray-50 px-3.5 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 focus:bg-white transition-all"
                      placeholder="••••••••"
                    />
                    {hints[i] && <p className="text-xs text-text-muted mt-1">{hints[i]}</p>}
                  </div>
                );
              })}
              {formError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {formError}
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <button onClick={cancelPassword} className="flex-1 rounded-xl border border-border-subtle bg-white py-2.5 text-sm font-semibold text-text hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button
                  onClick={savePassword}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : "Cambiar contraseña"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );

}
