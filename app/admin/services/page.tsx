"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Briefcase, Plus, Clock, DollarSign, Pencil, PauseCircle, PlayCircle, X, AlertCircle, Check, Scissors, Stethoscope, Dumbbell, Sparkles, BookOpen, Wrench, ChevronRight } from "lucide-react";

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  currency: string;
  isActive: boolean;
};

type FormData = {
  name: string;
  description: string;
  durationMinutes: string;
  price: string;
  currency: string;
  isActive: boolean;
};

const DURATION_OPTIONS = [
  { value: "15", label: "15 min" },
  { value: "30", label: "30 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 hora" },
  { value: "90", label: "1:30 hs" },
  { value: "120", label: "2 horas" },
];

const SERVICE_ICONS = [Scissors, Stethoscope, Dumbbell, Sparkles, BookOpen, Wrench, Briefcase];

const ICON_COLORS = [
  "bg-primary-soft text-primary",
  "bg-blue-100 text-blue-600",
  "bg-green-100 text-green-600",
  "bg-purple-100 text-purple-600",
  "bg-pink-100 text-pink-600",
  "bg-teal-100 text-teal-600",
  "bg-yellow-100 text-yellow-600",
];

function getServiceIcon(index: number) {
  const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
  return <Icon className="h-4 w-4" />;
}

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h} hora${h > 1 ? "s" : ""}`;
}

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

type DrawerProps = {
  open: boolean;
  editing: Service | null;
  onClose: () => void;
  onSaved: () => void;
};

function ServiceDrawer({ open, editing, onClose, onSaved }: DrawerProps) {
  const [form, setForm] = useState<FormData>({
    name: "",
    description: "",
    durationMinutes: "60",
    price: "",
    currency: "ARS",
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name,
        description: editing.description ?? "",
        durationMinutes: editing.durationMinutes.toString(),
        price: (editing.priceCents / 100).toString(),
        currency: editing.currency,
        isActive: editing.isActive,
      });
    } else {
      setForm({
        name: "",
        description: "",
        durationMinutes: "60",
        price: "",
        currency: "ARS",
        isActive: true,
      });
    }
    setError(null);
  }, [editing, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) { setError("El nombre es obligatorio."); return; }
    const priceCents = Math.round(parseFloat(form.price || "0") * 100);
    if (isNaN(priceCents) || priceCents < 0) { setError("Ingresá un precio válido."); return; }

    setSubmitting(true);
    try {
      const url = editing ? `/api/services/${editing.id}` : "/api/services";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim() || null,
          durationMinutes: parseInt(form.durationMinutes),
          priceCents,
          currency: form.currency,
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al guardar.");
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={cn("fixed inset-0 bg-black/40 z-40 transition-opacity", open ? "opacity-100" : "opacity-0 pointer-events-none")}
        onClick={onClose}
      />
      <div className={cn(
        "fixed right-0 top-0 h-full w-full max-w-md bg-surface shadow-2xl z-50 flex flex-col transition-transform duration-300",
        open ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-border-subtle shrink-0">
          <h2 className="text-base font-semibold text-text">{editing ? "Editar servicio" : "Nuevo servicio"}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-surface-muted transition-colors">
            <X className="h-4 w-4 text-text-muted" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-text mb-1.5">Nombre del servicio *</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
              placeholder="Ej: Consulta médica, Corte de cabello..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text mb-1.5">Descripción</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors resize-none"
              placeholder="Descripción opcional del servicio..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text mb-1.5">Duración *</label>
            <div className="grid grid-cols-3 gap-2">
              {DURATION_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, durationMinutes: opt.value }))}
                  className={cn(
                    "rounded-xl border py-2.5 text-xs font-medium transition-colors",
                    form.durationMinutes === opt.value
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border-subtle bg-background text-text-muted hover:border-primary/50"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="mt-2">
              <input
                type="number"
                min="5"
                max="480"
                value={form.durationMinutes}
                onChange={e => setForm(f => ({ ...f, durationMinutes: e.target.value }))}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2 text-sm text-text outline-none focus:border-primary transition-colors"
                placeholder="Otra duración (minutos)"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-background px-4 py-3">
            <label className="flex items-start justify-between gap-3">
              <span>
                <span className="block text-xs font-semibold text-text">Estado publico</span>
                <span className="block text-xs text-text-muted mt-0.5">
                  Los servicios pausados no aparecen en la pagina de reservas.
                </span>
              </span>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                className="mt-1 h-4 w-4 rounded border-border-subtle text-primary focus:ring-primary"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Precio</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                  className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
                  placeholder="0.00"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Moneda</label>
              <select
                value={form.currency}
                onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
              >
                <option value="ARS">ARS</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="CLP">CLP</option>
                <option value="COP">COP</option>
              </select>
            </div>
          </div>

        </form>

        <div className="px-6 py-4 border-t border-border-subtle flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-border-subtle py-2.5 text-sm font-medium text-text-muted hover:bg-surface-muted transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : editing ? "Actualizar" : "Crear servicio"}
          </button>
        </div>
      </div>
    </>
  );
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmPause, setConfirmPause] = useState<Service | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const loadServices = async () => {
    const res = await fetch("/api/services");
    const data = await res.json();
    setServices(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => { loadServices(); }, []);

  const openNew = () => { setEditingService(null); setDrawerOpen(true); };
  const openEdit = (s: Service) => { setEditingService(s); setDrawerOpen(true); };

  const handlePause = async (service: Service) => {
    setDeleting(service.id);
    try {
      const res = await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al pausar");
      setServices(prev => prev.map(s => s.id === service.id ? { ...s, isActive: false } : s));
      setToast({ message: "Servicio pausado. Ya no aparece para nuevas reservas.", type: "success" });
    } catch {
      setToast({ message: "Error al pausar el servicio.", type: "error" });
    } finally {
      setDeleting(null);
      setConfirmPause(null);
    }
  };

  const handleToggleActive = async (service: Service, isActive: boolean) => {
    setToggling(service.id);
    try {
      const res = await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al actualizar estado");
      setServices(prev => prev.map(s => s.id === service.id ? { ...s, isActive } : s));
      setToast({ message: isActive ? "Servicio reactivado." : "Servicio pausado.", type: "success" });
    } catch {
      setToast({ message: "No se pudo actualizar el estado.", type: "error" });
    } finally {
      setToggling(null);
    }
  };

  const activeServices = services.filter(s => s.isActive);
  const pausedServices = services.filter(s => !s.isActive);

  const avgDuration = activeServices.length
    ? Math.round(activeServices.reduce((a, s) => a + s.durationMinutes, 0) / activeServices.length)
    : 0;

  const maxPrice = activeServices.length
    ? Math.max(...activeServices.map(s => s.priceCents))
    : 0;

  const currency = services[0]?.currency ?? "ARS";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text">Servicios</h1>
          <p className="text-sm text-text-muted">Gestioná los servicios que ofrecés</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo servicio
        </button>
      </div>

      {/* Stats row */}
      {!loading && services.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-surface shadow-card px-5 py-4 flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text">{activeServices.length}</p>
              <p className="text-xs text-text-muted">Servicios activos</p>
            </div>
          </div>
          <div className="rounded-2xl bg-surface shadow-card px-5 py-4 flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text">{formatDuration(avgDuration)}</p>
              <p className="text-xs text-text-muted">Duración promedio</p>
            </div>
          </div>
          <div className="rounded-2xl bg-surface shadow-card px-5 py-4 flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text">{formatPrice(maxPrice, currency)}</p>
              <p className="text-xs text-text-muted">Servicio más caro</p>
            </div>
          </div>
          <div className="rounded-2xl bg-surface shadow-card px-5 py-4 flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
              <PauseCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text">{pausedServices.length}</p>
              <p className="text-xs text-text-muted">Servicios pausados</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          {[0, 1, 2].map(i => (
            <div key={i} className={cn("flex items-center gap-4 px-5 py-4 animate-pulse", i > 0 && "border-t border-border-subtle")}>
              <div className="h-9 w-9 rounded-xl bg-surface-muted shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 rounded bg-surface-muted" />
                <div className="h-2 w-1/2 rounded bg-surface-muted" />
              </div>
              <div className="h-3 w-16 rounded bg-surface-muted" />
              <div className="h-3 w-20 rounded bg-surface-muted" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && services.length === 0 && (
        <div className="rounded-2xl bg-surface p-12 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft mb-4">
            <Briefcase className="h-7 w-7 text-primary" />
          </div>
          <p className="font-semibold text-text">Sin servicios todavía</p>
          <p className="text-sm text-text-muted mt-1 mb-5">Creá tu primer servicio para que los clientes puedan reservar</p>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors"
          >
            <Plus className="h-4 w-4" />
            Crear primer servicio
          </button>
        </div>
      )}

      {/* Services table */}
      {!loading && services.length > 0 && (
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          {/* Table header */}
          <div className="hidden sm:grid grid-cols-[auto_1fr_120px_140px_150px] gap-4 px-5 py-3 border-b border-border-subtle bg-surface-muted/50">
            <div className="w-9" />
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Servicio</p>
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Duración</p>
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Precio</p>
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide text-right">Acciones</p>
          </div>

          {/* Rows */}
          {services.map((service, i) => (
            <div
              key={service.id}
              className={cn(
                "group grid grid-cols-[auto_1fr] sm:grid-cols-[auto_1fr_120px_140px_150px] gap-4 items-center px-5 py-4 hover:bg-surface-muted/30 transition-colors",
                i > 0 && "border-t border-border-subtle",
                !service.isActive && "bg-gray-50/60"
              )}
            >
              {/* Icon */}
              <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", ICON_COLORS[i % ICON_COLORS.length])}>
                {getServiceIcon(i)}
              </div>

              {/* Name + description */}
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="font-medium text-text text-sm truncate">{service.name}</p>
                  <span className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0",
                    service.isActive ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-gray-100 text-gray-500 ring-1 ring-gray-200"
                  )}>
                    {service.isActive ? "Activo" : "Pausado"}
                  </span>
                </div>
                {service.description ? (
                  <p className="text-xs text-text-muted truncate mt-0.5">{service.description}</p>
                ) : (
                  <p className="text-xs text-text-muted/50 mt-0.5 italic">Sin descripción</p>
                )}
              </div>

              {/* Duration */}
              <div className="hidden sm:flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-text-muted shrink-0" />
                <span className="text-sm text-text-muted">{formatDuration(service.durationMinutes)}</span>
              </div>

              {/* Price */}
              <div className="hidden sm:block">
                <span className="text-sm font-semibold text-green-600">{formatPrice(service.priceCents, service.currency)}</span>
              </div>

              {/* Actions */}
              <div className="hidden sm:flex items-center justify-end gap-1">
                <button
                  onClick={() => openEdit(service)}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted hover:bg-surface-muted hover:text-text transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                {service.isActive ? (
                  <button
                    onClick={() => setConfirmPause(service)}
                    disabled={deleting === service.id}
                    className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary-soft transition-colors disabled:opacity-50"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Pausar
                  </button>
                ) : (
                  <button
                    onClick={() => handleToggleActive(service, true)}
                    disabled={toggling === service.id}
                    className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors disabled:opacity-50"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Activar
                  </button>
                )}
              </div>

              {/* Mobile: chevron to open edit */}
              <button
                onClick={() => openEdit(service)}
                className="sm:hidden col-span-2 flex items-center justify-between mt-1"
              >
                <div className="flex items-center gap-3 text-xs text-text-muted">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDuration(service.durationMinutes)}</span>
                  <span className="font-semibold text-green-600">{formatPrice(service.priceCents, service.currency)}</span>
                </div>
                <ChevronRight className="h-4 w-4 text-text-muted" />
              </button>
            </div>
          ))}

          {/* Add row at bottom */}
          <div className="border-t border-border-subtle">
            <button
              onClick={openNew}
              className="w-full flex items-center gap-3 px-5 py-3.5 text-sm text-text-muted hover:bg-surface-muted/30 hover:text-primary transition-colors group"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-border-subtle group-hover:border-primary/40 transition-colors">
                <Plus className="h-4 w-4" />
              </div>
              <span className="font-medium">Agregar nuevo servicio</span>
            </button>
          </div>
        </div>
      )}

      {/* Drawer */}
      <ServiceDrawer
        open={drawerOpen}
        editing={editingService}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => { loadServices(); setToast({ message: editingService ? "Servicio actualizado." : "Servicio creado.", type: "success" }); }}
      />

      {/* Confirm pause modal */}
      {confirmPause && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-surface shadow-2xl p-6">
            <h3 className="font-semibold text-text mb-2">Pausar servicio</h3>
            <p className="text-sm text-text-muted mb-5">
              <strong className="text-text">{confirmPause.name}</strong> dejara de aparecer para nuevas reservas. Las reservas futuras existentes se mantienen.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmPause(null)}
                className="flex-1 rounded-xl border border-border-subtle py-2.5 text-sm font-medium text-text-muted hover:bg-surface-muted transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => handlePause(confirmPause)}
                disabled={!!deleting}
                className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60"
              >
                {deleting ? "Pausando..." : "Pausar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
