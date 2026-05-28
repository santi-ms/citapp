"use client";

import { useState, useEffect } from "react";

// Comprime una imagen en el browser usando Canvas antes de subirla.
// Redimensiona a máx 1200px y convierte a JPEG al 85% de calidad.
async function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const MAX = 1200;
      const scale = Math.min(MAX / img.width, MAX / img.height, 1);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => resolve(new File([blob!], "logo.jpg", { type: "image/jpeg" })),
        "image/jpeg",
        0.85
      );
    };
    img.src = url;
  });
}
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  Building2, Phone, MapPin, Globe, Link2,
  Check, AlertCircle, Lock, X, Info, User, Upload, ImageIcon, Images, Trash2, Plus, Navigation, Mail,
} from "lucide-react";

type Business = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  status: string;
  plan: string;
  cancelRescheduleHours: number;
};

type Profile = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  timezone: string | null;
  role: string;
};

const TIMEZONES = [
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires (UTC-3)" },
  { value: "America/Montevideo", label: "Montevideo (UTC-3)" },
  { value: "America/Santiago", label: "Santiago (UTC-4)" },
  { value: "America/Lima", label: "Lima (UTC-5)" },
  { value: "America/Bogota", label: "Bogotá (UTC-5)" },
  { value: "America/Mexico_City", label: "Ciudad de México (UTC-6)" },
  { value: "America/New_York", label: "Nueva York (UTC-5)" },
  { value: "Europe/Madrid", label: "Madrid (UTC+1)" },
  { value: "UTC", label: "UTC (UTC+0)" },
];

function Toast({ message, type, onClose }: { message: string; type: "success" | "error"; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={cn(
      "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-xl text-sm font-medium",
      type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
    )}>
      {type === "success" ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
      {message}
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}

function SectionCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
        <span className="text-primary">{icon}</span>
        <h2 className="text-sm font-semibold text-text">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, icon, children, hint }: { label: string; icon?: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-text mb-1.5">
        {icon && <span className="inline-flex items-center gap-1 text-text-muted">{icon} </span>}
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-text-muted mt-1 flex items-center gap-1"><Info className="h-3 w-3 shrink-0" />{hint}</p>}
    </div>
  );
}

export default function AdminSettingsPage() {
  const { data: session, update: updateSession } = useSession();
  const role = (session?.user as { role?: string })?.role;
  const isOwner = role === "BUSINESS_OWNER";

  const [business, setBusiness] = useState<Business | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Business form
  const [bizName, setBizName] = useState("");
  const [bizDescription, setBizDescription] = useState("");
  const [bizPhone, setBizPhone] = useState("");
  const [bizAddress, setBizAddress] = useState("");
  const [bizLogo, setBizLogo] = useState("");
  const [bizLat, setBizLat] = useState("");
  const [bizLng, setBizLng] = useState("");
  const [bizCancelHours, setBizCancelHours] = useState("2");
  const [geocoding, setGeocoding] = useState(false);
  const [savingBiz, setSavingBiz] = useState(false);
  const [bizError, setBizError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Profile form
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileTimezone, setProfileTimezone] = useState("America/Argentina/Buenos_Aires");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Email form
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailStep, setEmailStep] = useState<"request" | "confirm">("request");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);

  // Password form
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  // Gallery
  const [galleryImages, setGalleryImages] = useState<{ id: string; url: string }[]>([]);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/business").then(r => r.ok ? r.json() : null),
      fetch("/api/profile").then(r => r.ok ? r.json() : null),
      fetch("/api/admin/business/images").then(r => r.ok ? r.json() : []),
    ]).then(([biz, prof, imgs]) => {
      if (biz) {
        setBusiness(biz);
        setBizName(biz.name ?? "");
        setBizDescription(biz.description ?? "");
        setBizPhone(biz.phone ?? "");
        setBizAddress(biz.address ?? "");
        setBizLogo(biz.logo ?? "");
        setBizLat(biz.lat != null ? String(biz.lat) : "");
        setBizLng(biz.lng != null ? String(biz.lng) : "");
        setBizCancelHours(String(biz.cancelRescheduleHours ?? 2));
      }
      if (prof) {
        setProfile(prof);
        setProfileName(prof.name ?? "");
        setProfilePhone(prof.phone ?? "");
        setProfileTimezone(prof.timezone ?? "America/Argentina/Buenos_Aires");
      }
      if (Array.isArray(imgs)) setGalleryImages(imgs);
    }).finally(() => setLoading(false));
  }, []);

  const geocodeAddress = async () => {
    if (!bizAddress.trim()) {
      setToast({ message: "Ingresá una dirección primero en 'Datos del negocio'.", type: "error" });
      return;
    }
    setGeocoding(true);
    try {
      const res = await fetch("/api/admin/business/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: bizAddress }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se encontró la dirección.");
      setBizLat(String(data.lat));
      setBizLng(String(data.lng));
      setToast({ message: "Ubicación encontrada. Guardá los datos para aplicar.", type: "success" });
    } catch (e) {
      setToast({ message: e instanceof Error ? e.message : "Error al buscar la dirección.", type: "error" });
    } finally {
      setGeocoding(false);
    }
  };

  const uploadGalleryImage = async (file: File) => {
    setUploadingGallery(true);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append("file", compressed);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error ?? "Error al subir imagen.");

      const addRes = await fetch("/api/admin/business/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: uploadData.url }),
      });
      const addData = await addRes.json();
      if (!addRes.ok) throw new Error(addData.error ?? "Error al guardar imagen.");

      setGalleryImages(prev => [...prev, addData]);
      setToast({ message: "Imagen agregada a la galería.", type: "success" });
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Error al subir imagen.", type: "error" });
    } finally {
      setUploadingGallery(false);
    }
  };

  const deleteGalleryImage = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/business/images/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Error al eliminar imagen.");
      setGalleryImages(prev => prev.filter(img => img.id !== id));
      setToast({ message: "Imagen eliminada.", type: "success" });
    } catch {
      setToast({ message: "Error al eliminar la imagen.", type: "error" });
    }
  };

  const saveBusiness = async () => {
    setBizError(null);
    if (!bizName.trim()) { setBizError("El nombre es obligatorio."); return; }
    setSavingBiz(true);
    try {
      const res = await fetch("/api/admin/business", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bizName, description: bizDescription, phone: bizPhone, address: bizAddress, logo: bizLogo,
          lat: bizLat ? parseFloat(bizLat) : null,
          lng: bizLng ? parseFloat(bizLng) : null,
          cancelRescheduleHours: parseInt(bizCancelHours) || 2,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al guardar.");
      setBusiness(b => b ? { ...b, ...data } : data);
      setToast({ message: "Negocio actualizado.", type: "success" });
    } catch (e) {
      setBizError(e instanceof Error ? e.message : "Error al guardar.");
    } finally {
      setSavingBiz(false);
    }
  };

  const saveProfile = async () => {
    setProfileError(null);
    if (!profileName.trim()) { setProfileError("El nombre es obligatorio."); return; }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profileName, phone: profilePhone, timezone: profileTimezone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al guardar.");
      setProfile(p => p ? { ...p, ...data } : data);
      setToast({ message: "Perfil actualizado.", type: "success" });
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : "Error al guardar.");
    } finally {
      setSavingProfile(false);
    }
  };

  const cancelEmailChange = () => {
    setEditingEmail(false);
    setEmailStep("request");
    setNewEmail("");
    setEmailPassword("");
    setEmailCode("");
    setEmailError(null);
  };

  const requestEmailChange = async () => {
    setEmailError(null);
    if (!newEmail.trim()) { setEmailError("Ingresá el nuevo email."); return; }
    if (!emailPassword) { setEmailError("Ingresá tu contraseña actual."); return; }
    setSavingEmail(true);
    try {
      const res = await fetch("/api/profile/change-email/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail: newEmail.trim(), currentPassword: emailPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el código.");
      setEmailStep("confirm");
      setToast({ message: "Te enviamos un código al nuevo email.", type: "success" });
    } catch (e) {
      setEmailError(e instanceof Error ? e.message : "No se pudo enviar el código.");
    } finally {
      setSavingEmail(false);
    }
  };

  const confirmEmailChange = async () => {
    setEmailError(null);
    if (emailCode.trim().length !== 6) { setEmailError("Ingresá el código de 6 dígitos."); return; }
    setSavingEmail(true);
    try {
      const res = await fetch("/api/profile/change-email/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail: newEmail.trim(), code: emailCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo confirmar el cambio.");
      setProfile(p => p ? { ...p, ...data } : data);
      await updateSession({ user: { email: data.email, name: data.name } });
      cancelEmailChange();
      setToast({ message: "Email actualizado.", type: "success" });
    } catch (e) {
      setEmailError(e instanceof Error ? e.message : "No se pudo confirmar el cambio.");
    } finally {
      setSavingEmail(false);
    }
  };

  const savePassword = async () => {
    setPwdError(null);
    if (!currentPwd) { setPwdError("Ingresá tu contraseña actual."); return; }
    if (newPwd.length < 8) { setPwdError("Mínimo 8 caracteres."); return; }
    if (newPwd !== confirmPwd) { setPwdError("Las contraseñas no coinciden."); return; }
    setSavingPwd(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al cambiar contraseña.");
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
      setToast({ message: "Contraseña actualizada.", type: "success" });
    } catch (e) {
      setPwdError(e instanceof Error ? e.message : "Error al cambiar contraseña.");
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {[0, 1, 2].map(i => <div key={i} className="h-48 rounded-2xl bg-surface animate-pulse shadow-card" />)}
      </div>
    );
  }

  const publicUrl = business ? `${typeof window !== "undefined" ? window.location.origin : ""}/b/${business.slug}` : "";

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-text">Configuración</h1>
        <p className="text-sm text-text-muted">Datos de tu negocio y perfil personal</p>
      </div>

      {/* ── Negocio ── */}
      {business && (
        <SectionCard title="Datos del negocio" icon={<Building2 className="h-4 w-4" />}>
          <div className="space-y-4">

            {/* URL pública */}
            <div className="flex items-center gap-3 rounded-xl bg-primary-soft border border-primary/20 px-4 py-3">
              <Link2 className="h-4 w-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-primary">Tu página pública de reservas</p>
                <a href={`/b/${business.slug}`} target="_blank" rel="noreferrer"
                  className="text-xs text-primary/80 hover:underline truncate block">
                  {publicUrl}
                </a>
              </div>
              <button
                onClick={() => { navigator.clipboard.writeText(publicUrl); setToast({ message: "Link copiado.", type: "success" }); }}
                className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-container transition-colors"
              >
                Copiar
              </button>
            </div>

            {/* Logo upload */}
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Logo del negocio</label>
              <div className="flex items-center gap-4">
                {/* Preview */}
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-background overflow-hidden">
                  {bizLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={bizLogo} alt="Logo" className="h-full w-full object-cover" onError={e => (e.currentTarget.style.display = "none")} />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-text-muted" />
                  )}
                </div>
                {/* Upload button */}
                <div className="flex-1 min-w-0">
                  {isOwner ? (
                    <>
                      <label className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border-subtle bg-background px-4 py-3 text-sm text-text-muted transition-colors hover:border-primary hover:text-primary hover:bg-primary-soft",
                        uploadingLogo && "pointer-events-none opacity-60"
                      )}>
                        {uploadingLogo ? (
                          <><span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />Subiendo imagen...</>
                        ) : (
                          <><Upload className="h-4 w-4 shrink-0" />Elegir imagen desde tu computadora</>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="sr-only"
                          disabled={uploadingLogo}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingLogo(true);
                            setBizError(null);
                            try {
                              const compressed = await compressImage(file);
                              const fd = new FormData();
                              fd.append("file", compressed);
                              const res = await fetch("/api/upload", { method: "POST", body: fd });
                              const data = await res.json();
                              if (!res.ok) throw new Error(data.error ?? "Error al subir imagen.");
                              setBizLogo(data.url);
                            } catch (err) {
                              setBizError(err instanceof Error ? err.message : "Error al subir la imagen.");
                            } finally {
                              setUploadingLogo(false);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                      <p className="mt-1 text-xs text-text-muted flex items-center gap-1">
                        <Info className="h-3 w-3 shrink-0" />JPG, PNG o WebP · Cualquier tamaño (se comprime automáticamente) · Aparece en tu página pública
                      </p>
                      {bizLogo && (
                        <button
                          onClick={() => setBizLogo("")}
                          className="mt-1 text-xs text-danger hover:underline"
                        >
                          Quitar logo
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-text-muted">Solo el dueño puede cambiar el logo.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre del negocio *">
                <input value={bizName} onChange={e => setBizName(e.target.value)}
                  disabled={!isOwner}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed"
                  placeholder="Ej: Barbería El Clásico" />
              </Field>

              <Field label="Teléfono de contacto" icon={<Phone className="h-3.5 w-3.5" />}>
                <input value={bizPhone} onChange={e => setBizPhone(e.target.value)}
                  disabled={!isOwner}
                  className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed"
                  placeholder="+54 11 1234-5678" />
              </Field>
            </div>

            <Field label="Dirección" icon={<MapPin className="h-3.5 w-3.5" />}>
              <input value={bizAddress} onChange={e => setBizAddress(e.target.value)}
                disabled={!isOwner}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed"
                placeholder="Ej: Av. Corrientes 1234, CABA" />
            </Field>

            <Field label="Descripción">
              <textarea value={bizDescription} onChange={e => setBizDescription(e.target.value)}
                disabled={!isOwner}
                rows={3}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors resize-none disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed"
                placeholder="Contá brevemente qué hacés y por qué los clientes deberían elegirte..." />
            </Field>

            <Field label="Horas mínimas para cancelar / reprogramar" hint="Los clientes no podrán cancelar ni reprogramar si falta menos tiempo que este mínimo.">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={72}
                  value={bizCancelHours}
                  onChange={e => setBizCancelHours(e.target.value)}
                  disabled={!isOwner}
                  className="w-24 rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed"
                />
                <span className="text-sm text-text-muted">horas de anticipación</span>
              </div>
            </Field>

            {!isOwner && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Solo el dueño del negocio puede editar estos datos.
              </div>
            )}

            {bizError && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" /> {bizError}
              </div>
            )}

            {isOwner && (
              <button onClick={saveBusiness} disabled={savingBiz}
                className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {savingBiz ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : "Guardar datos del negocio"}
              </button>
            )}
          </div>
        </SectionCard>
      )}

      {/* ── Galería de imágenes ── */}
      {business && isOwner && (
        <SectionCard title="Galería de imágenes" icon={<Images className="h-4 w-4" />}>
          <div className="space-y-4">
            <p className="text-xs text-text-muted">
              Subí fotos de tu negocio para mostrar en tu página pública. Máximo 10 imágenes.
            </p>

            {/* Grid de imágenes actuales */}
            {galleryImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {galleryImages.map(img => (
                  <div key={img.id} className="relative group aspect-square rounded-xl overflow-hidden border border-border-subtle bg-background">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="Galería" className="h-full w-full object-cover" />
                    <button
                      onClick={() => deleteGalleryImage(img.id)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Eliminar imagen"
                    >
                      <Trash2 className="h-5 w-5 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Botón de subida */}
            {galleryImages.length < 10 && (
              <label className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border-subtle bg-background px-4 py-3 text-sm text-text-muted transition-colors hover:border-primary hover:text-primary hover:bg-primary-soft",
                uploadingGallery && "pointer-events-none opacity-60"
              )}>
                {uploadingGallery ? (
                  <><span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />Subiendo imagen...</>
                ) : (
                  <><Plus className="h-4 w-4 shrink-0" />Agregar foto al negocio</>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploadingGallery}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    await uploadGalleryImage(file);
                    e.target.value = "";
                  }}
                />
              </label>
            )}

            {galleryImages.length === 0 && (
              <p className="text-xs text-text-muted text-center py-2">No hay imágenes en la galería todavía.</p>
            )}
          </div>
        </SectionCard>
      )}

      {/* ── Ubicación en mapa ── */}
      {business && isOwner && (
        <SectionCard title="Ubicación en mapa" icon={<Navigation className="h-4 w-4" />}>
          <div className="space-y-4">

            {bizLat && bizLng ? (
              <>
                {/* Mapa preview */}
                <div className="rounded-2xl overflow-hidden border border-border-subtle shadow-sm h-48">
                  <iframe
                    title="Ubicación del negocio"
                    src={`https://maps.google.com/maps?q=${bizLat},${bizLng}&z=16&output=embed`}
                    width="100%"
                    height="100%"
                    className="border-0"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={geocodeAddress}
                    disabled={geocoding}
                    className="flex items-center gap-2 rounded-xl border border-border-subtle bg-background px-4 py-2.5 text-xs font-medium text-text-muted hover:border-primary hover:text-primary transition-colors disabled:opacity-60"
                  >
                    {geocoding
                      ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />Actualizando...</>
                      : <><MapPin className="h-3.5 w-3.5" />Actualizar ubicación</>}
                  </button>
                  <button
                    onClick={() => { setBizLat(""); setBizLng(""); }}
                    className="text-xs text-danger hover:underline"
                  >
                    Quitar del mapa
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-text-muted">
                  Mostrá un mapa con la ubicación exacta de tu negocio en tu página pública.
                </p>
                <button
                  onClick={geocodeAddress}
                  disabled={geocoding}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60"
                >
                  {geocoding
                    ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />Buscando ubicación...</>
                    : <><MapPin className="h-3.5 w-3.5" />Agregar mapa automáticamente</>}
                </button>
                <p className="text-xs text-text-muted flex items-center gap-1">
                  <Info className="h-3 w-3 shrink-0" />
                  Usa la dirección que cargaste en "Datos del negocio".
                </p>
              </>
            )}

            {(bizLat && bizLng) && (
              <p className="text-xs text-text-muted flex items-center gap-1">
                <Info className="h-3 w-3 shrink-0" />
                Guardá los datos del negocio arriba para aplicar los cambios.
              </p>
            )}
          </div>
        </SectionCard>
      )}

      {/* ── Perfil personal ── */}
      <SectionCard title="Perfil personal" icon={<User className="h-4 w-4" />}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tu nombre *">
              <input value={profileName} onChange={e => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
                placeholder="Tu nombre" />
            </Field>
            <Field label="Email de acceso" icon={<Mail className="h-3.5 w-3.5" />}>
              {!editingEmail ? (
                <div className="flex gap-2">
                  <input value={profile?.email ?? ""} disabled
                    className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface-muted px-3 py-2.5 text-sm text-text-muted cursor-not-allowed" />
                  <button
                    type="button"
                    onClick={() => { setEditingEmail(true); setNewEmail(profile?.email ?? ""); setEmailError(null); }}
                    className="shrink-0 rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-xs font-semibold text-text-muted transition-colors hover:border-primary hover:text-primary"
                  >
                    Cambiar
                  </button>
                </div>
              ) : (
                <div className="space-y-2 rounded-xl border border-border-subtle bg-background p-3">
                  {emailStep === "request" ? (
                    <>
                      <input
                        type="email"
                        value={newEmail}
                        onChange={e => setNewEmail(e.target.value)}
                        className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
                        placeholder="nuevo@email.com"
                      />
                      <input
                        type="password"
                        value={emailPassword}
                        onChange={e => setEmailPassword(e.target.value)}
                        className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
                        placeholder="Contraseña actual"
                      />
                    </>
                  ) : (
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={emailCode}
                      onChange={e => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-center text-lg font-black tracking-[0.3em] text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
                      placeholder="000000"
                    />
                  )}

                  {emailError && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{emailError}</p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={cancelEmailChange}
                      className="flex-1 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-text-muted hover:bg-surface-muted"
                    >
                      Cancelar
                    </button>
                    {emailStep === "request" ? (
                      <button
                        type="button"
                        onClick={requestEmailChange}
                        disabled={savingEmail}
                        className="flex-1 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-container disabled:opacity-60"
                      >
                        {savingEmail ? "Enviando..." : "Enviar código"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={confirmEmailChange}
                        disabled={savingEmail}
                        className="flex-1 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-container disabled:opacity-60"
                      >
                        {savingEmail ? "Confirmando..." : "Confirmar"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </Field>
            <Field label="Teléfono personal" icon={<Phone className="h-3.5 w-3.5" />}>
              <input value={profilePhone} onChange={e => setProfilePhone(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
                placeholder="+54 11 1234-5678" />
            </Field>
            <Field label="Zona horaria" icon={<Globe className="h-3.5 w-3.5" />}>
              <select value={profileTimezone} onChange={e => setProfileTimezone(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors">
                {TIMEZONES.map(tz => <option key={tz.value} value={tz.value}>{tz.label}</option>)}
              </select>
            </Field>
          </div>

          {profileError && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" /> {profileError}
            </div>
          )}

          <button onClick={saveProfile} disabled={savingProfile}
            className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {savingProfile ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : "Guardar perfil"}
          </button>
        </div>
      </SectionCard>

      {/* ── Contraseña ── */}
      <SectionCard title="Seguridad" icon={<Lock className="h-4 w-4" />}>
        <div className="space-y-4">
          {[
            { label: "Contraseña actual", value: currentPwd, setter: setCurrentPwd },
            { label: "Nueva contraseña", value: newPwd, setter: setNewPwd, hint: "Mínimo 8 caracteres" },
            { label: "Confirmar nueva contraseña", value: confirmPwd, setter: setConfirmPwd },
          ].map(({ label, value, setter, hint }) => (
            <div key={label}>
              <label className="block text-xs font-medium text-text mb-1.5">{label}</label>
              <input type="password" value={value} onChange={e => setter(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
                placeholder="••••••••" />
              {hint && <p className="text-xs text-text-muted mt-1">{hint}</p>}
            </div>
          ))}

          {pwdError && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" /> {pwdError}
            </div>
          )}

          <button onClick={savePassword} disabled={savingPwd}
            className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {savingPwd ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : "Cambiar contraseña"}
          </button>
        </div>
      </SectionCard>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
