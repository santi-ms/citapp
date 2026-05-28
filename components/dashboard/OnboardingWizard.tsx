"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  Briefcase,
  Clock,
  Link2,
  ChevronRight,
  Check,
  Plus,
  DollarSign,
  Copy,
  ExternalLink,
  Sparkles,
  Rocket,
  AlertCircle,
  X,
  ImagePlus,
} from "lucide-react";

type OnboardingData = {
  hasServices: boolean;
  hasAvailability: boolean;
  slug: string | null;
  businessName: string | null;
};

type ServiceForm = {
  name: string;
  description: string;
  durationMinutes: string;
  price: string;
  currency: string;
  image: string;
};

type AvailabilityForm = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

const STEPS = [
  { key: "services", label: "Crear servicio", icon: Briefcase },
  { key: "availability", label: "Definir horarios", icon: Clock },
  { key: "share", label: "Compartir link", icon: Link2 },
] as const;

const DURATION_OPTIONS = [
  { value: "15", label: "15 min" },
  { value: "30", label: "30 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 hora" },
  { value: "90", label: "1:30 hs" },
  { value: "120", label: "2 horas" },
];

const DAY_LABELS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DEFAULT_DAYS = [1, 2, 3, 4, 5]; // Mon-Fri

function StepIndicator({ currentStep, completedSteps }: { currentStep: number; completedSteps: Set<number> }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {STEPS.map((step, i) => {
        const Icon = step.icon;
        const isActive = i === currentStep;
        const isComplete = completedSteps.has(i);
        return (
          <div key={step.key} className="flex items-center gap-2">
            {i > 0 && (
              <div className={cn("h-px w-8 sm:w-12 transition-colors", isComplete || isActive ? "bg-primary" : "bg-border-subtle")} />
            )}
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full transition-all text-sm font-bold",
                  isComplete
                    ? "bg-green-500 text-white"
                    : isActive
                      ? "bg-primary text-white shadow-lg shadow-primary/30"
                      : "bg-surface border-2 border-border-subtle text-text-muted"
                )}
              >
                {isComplete ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={cn(
                  "text-xs font-medium hidden sm:block",
                  isActive ? "text-text" : "text-text-muted"
                )}
              >
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ServiceStep({ onComplete }: { onComplete: () => void }) {
  const [form, setForm] = useState<ServiceForm>({
    name: "",
    description: "",
    durationMinutes: "60",
    price: "",
    currency: "ARS",
    image: "",
  });
  const fileRef = useRef<HTMLInputElement>(null);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("La imagen no puede superar 2 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, image: reader.result as string }));
    reader.readAsDataURL(file);
  }
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim()) {
      setError("El nombre del servicio es obligatorio.");
      return;
    }

    const priceCents = Math.round(parseFloat(form.price || "0") * 100);
    if (isNaN(priceCents) || priceCents < 0) {
      setError("Ingresá un precio válido.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim() || null,
          durationMinutes: parseInt(form.durationMinutes),
          priceCents,
          currency: form.currency,
          image: form.image || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al crear el servicio.");
      onComplete();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear el servicio.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 mb-3">
          <Briefcase className="h-7 w-7 text-orange-600" />
        </div>
        <h2 className="text-xl font-bold text-text">Creá tu primer servicio</h2>
        <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
          Un servicio es lo que tus clientes van a reservar. Por ejemplo: &quot;Corte de cabello&quot;, &quot;Consulta médica&quot;, etc.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-text mb-1.5">Nombre del servicio *</label>
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
            placeholder="Ej: Consulta médica, Corte de cabello..."
            autoFocus
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-text mb-1.5">Descripción (opcional)</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={2}
            className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors resize-none"
            placeholder="Una breve descripción del servicio..."
          />
        </div>

        {/* Image picker */}
        <div>
          <label className="block text-xs font-medium text-text mb-1.5">Imagen del servicio (opcional)</label>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
          {form.image ? (
            <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-background px-3 py-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.image} alt="" className="h-12 w-12 rounded-lg object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-text">Imagen seleccionada</p>
                <button type="button" onClick={() => fileRef.current?.click()} className="text-xs text-primary hover:underline">Cambiar</button>
              </div>
              <button type="button" onClick={() => setForm((f) => ({ ...f, image: "" }))} className="text-text-muted hover:text-text">
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-subtle py-4 text-sm text-text-muted hover:border-primary/50 hover:text-primary transition-colors"
            >
              <ImagePlus className="h-5 w-5" />
              Agregar imagen
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-text mb-1.5">Duración *</label>
          <div className="grid grid-cols-3 gap-2">
            {DURATION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, durationMinutes: opt.value }))}
                className={cn(
                  "rounded-xl border py-2 text-xs font-medium transition-colors",
                  form.durationMinutes === opt.value
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border-subtle bg-background text-text-muted hover:border-primary/50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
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
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
                placeholder="0.00"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-text mb-1.5">Moneda</label>
            <select
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
              className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
            >
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Creando...
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Crear servicio
            </>
          )}
        </button>
      </form>
    </div>
  );
}

function AvailabilityStep({ onComplete }: { onComplete: () => void }) {
  const [selectedDays, setSelectedDays] = useState<Set<number>>(new Set(DEFAULT_DAYS));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleDay = (day: number) => {
    setSelectedDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  const handleSubmit = async () => {
    setError(null);

    if (selectedDays.size === 0) {
      setError("Seleccioná al menos un día.");
      return;
    }

    if (startTime >= endTime) {
      setError("La hora de inicio debe ser antes que la hora de fin.");
      return;
    }

    setSubmitting(true);
    try {
      // Create availability for each selected day
      const promises = Array.from(selectedDays).map((dayOfWeek) =>
        fetch("/api/availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dayOfWeek,
            startTime,
            endTime,
            isRecurring: true,
            isActive: true,
          }),
        })
      );

      const results = await Promise.all(promises);
      const failed = results.filter((r) => !r.ok);
      if (failed.length > 0) {
        throw new Error("Error al crear algunos horarios.");
      }
      onComplete();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al configurar horarios.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 mb-3">
          <Clock className="h-7 w-7 text-blue-600" />
        </div>
        <h2 className="text-xl font-bold text-text">Definí tus horarios</h2>
        <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
          Elegí los días y horarios en los que atendés. Después podés ajustarlos desde el panel.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* Day selector */}
      <div>
        <label className="block text-xs font-medium text-text mb-2">Días de atención</label>
        <div className="grid grid-cols-7 gap-1.5">
          {DAY_LABELS.map((label, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleDay(i)}
              className={cn(
                "rounded-xl py-2.5 text-xs font-medium transition-all",
                selectedDays.has(i)
                  ? "bg-primary text-white shadow-sm"
                  : "bg-background border border-border-subtle text-text-muted hover:border-primary/50"
              )}
            >
              {label.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Time range */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-text mb-1.5">Hora de inicio</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text mb-1.5">Hora de fin</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-colors"
          />
        </div>
      </div>

      {/* Preview */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3">
        <p className="text-xs font-medium text-blue-700 mb-1">Vista previa</p>
        <p className="text-sm text-blue-900">
          {selectedDays.size > 0
            ? `${Array.from(selectedDays)
                .sort()
                .map((d) => DAY_LABELS[d].slice(0, 3))
                .join(", ")} de ${startTime} a ${endTime}`
            : "Seleccioná al menos un día"}
        </p>
      </div>

      <button
        onClick={handleSubmit}
        disabled={submitting || selectedDays.size === 0}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60"
      >
        {submitting ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Guardando...
          </>
        ) : (
          <>
            <Check className="h-4 w-4" />
            Guardar horarios
          </>
        )}
      </button>
    </div>
  );
}

function ShareStep({ slug, businessName, onComplete }: { slug: string; businessName: string; onComplete: () => void }) {
  const [copied, setCopied] = useState(false);
  const bookingUrl = `https://citalo.ar/reservar/${slug}`;

  const copyLink = () => {
    navigator.clipboard.writeText(bookingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 mb-3">
          <Rocket className="h-7 w-7 text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-text">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            Todo listo
            <Sparkles className="h-5 w-5 text-amber-500" />
          </span>
        </h2>
        <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
          Tu negocio <strong className="text-text">{businessName}</strong> ya está configurado y listo para recibir reservas.
        </p>
      </div>

      {/* Booking link card */}
      <div className="rounded-2xl border-2 border-green-200 bg-green-50 p-5">
        <p className="text-xs font-semibold text-green-800 mb-2">Tu link de reservas</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-xl bg-white border border-green-200 px-3 py-2.5 text-sm text-text font-mono truncate">
            {bookingUrl}
          </div>
          <button
            onClick={copyLink}
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all",
              copied
                ? "bg-green-500 text-white"
                : "bg-white border border-green-200 text-green-700 hover:bg-green-100"
            )}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
        <p className="text-xs text-green-700 mt-2">
          Compartí este link con tus clientes para que reserven online.
        </p>
      </div>

      {/* Quick actions */}
      <div className="space-y-2">
        <a
          href={`/reservar/${slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between rounded-xl border border-border-subtle bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-primary-soft transition-colors"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="h-4 w-4 text-text-muted" />
            Ver mi página de reservas
          </span>
          <ChevronRight className="h-4 w-4 text-text-muted" />
        </a>
      </div>

      <button
        onClick={onComplete}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-container transition-colors"
      >
        Ir al dashboard
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const [data, setData] = useState<OnboardingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [dismissed] = useState(false);

  // Check onboarding state
  useEffect(() => {
    async function checkSetup() {
      try {
        const [servicesRes, availRes, businessRes] = await Promise.all([
          fetch("/api/services"),
          fetch("/api/availability"),
          fetch("/api/admin/business"),
        ]);

        const services = servicesRes.ok ? await servicesRes.json() : [];
        const availability = availRes.ok ? await availRes.json() : [];
        const business = businessRes.ok ? await businessRes.json() : null;

        const hasServices = Array.isArray(services) && services.length > 0;
        const hasAvailability = Array.isArray(availability) && availability.length > 0;

        setData({
          hasServices,
          hasAvailability,
          slug: business?.slug ?? null,
          businessName: business?.name ?? null,
        });

        // Determine starting step
        const completed = new Set<number>();
        if (hasServices) completed.add(0);
        if (hasAvailability) completed.add(1);
        setCompletedSteps(completed);

        if (!hasServices) setCurrentStep(0);
        else if (!hasAvailability) setCurrentStep(1);
        else setCurrentStep(2);
      } catch {
        // If check fails, don't show wizard
        setData({ hasServices: true, hasAvailability: true, slug: null, businessName: null });
      } finally {
        setLoading(false);
      }
    }
    checkSetup();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // Don't show if everything is set up or dismissed
  if (!data || (data.hasServices && data.hasAvailability) || dismissed) {
    return null;
  }

  return (
    <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-white">Configurá tu negocio</h1>
          <p className="text-sm text-white/80">3 pasos rápidos para empezar a recibir reservas</p>
        </div>
        <button
          onClick={onComplete}
          title="Cerrar asistente"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white hover:bg-white/30 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content */}
      <div className="p-6 max-w-lg mx-auto">
        <StepIndicator currentStep={currentStep} completedSteps={completedSteps} />

        {currentStep === 0 && (
          <ServiceStep
            onComplete={() => {
              setCompletedSteps((prev) => new Set([...prev, 0]));
              setCurrentStep(1);
            }}
          />
        )}

        {currentStep === 1 && (
          <AvailabilityStep
            onComplete={() => {
              setCompletedSteps((prev) => new Set([...prev, 1]));
              setCurrentStep(2);
            }}
          />
        )}

        {currentStep === 2 && data.slug && (
          <ShareStep
            slug={data.slug}
            businessName={data.businessName ?? "Tu negocio"}
            onComplete={onComplete}
          />
        )}
      </div>
    </div>
  );
}

