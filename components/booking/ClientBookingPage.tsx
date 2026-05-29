"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { addDaysToDateString, utcToBusinessDateString } from "@/lib/timezone";
import { Clock, DollarSign, CheckCircle2, ChevronRight, Calendar, ArrowLeft } from "lucide-react";

type ServiceFromApi = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  currency: string;
  professionalId: string;
  professional?: { id: string; name: string | null; businessName: string | null };
};

type TimeSlot = { start: string; end: string; available: boolean };
type DaySlots = { date: string; slots: TimeSlot[] };

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function formatTimeDisplay(t: string) {
  const [h, m] = t.split(":").map(Number);
  if (h === 0) return `12:${m.toString().padStart(2, "0")} AM`;
  if (h === 12) return `12:${m.toString().padStart(2, "0")} PM`;
  if (h > 12) return `${h - 12}:${m.toString().padStart(2, "0")} PM`;
  return `${h}:${m.toString().padStart(2, "0")} AM`;
}

function formatDateDisplay(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return d.toLocaleDateString("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// Generate next N calendar days
function getNextDays(n: number) {
  const days: { iso: string; label: string; dayNum: string; dayName: string; monthShort: string }[] = [];
  const today = utcToBusinessDateString(new Date());
  for (let i = 0; i < n; i++) {
    const iso = addDaysToDateString(today, i);
    const [year, month, day] = iso.split("-").map(Number);
    const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    days.push({
      iso,
      label: d.toLocaleDateString("es-AR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }),
      dayNum: d.toLocaleDateString("es-AR", { timeZone: "UTC", day: "numeric" }),
      dayName: d.toLocaleDateString("es-AR", { timeZone: "UTC", weekday: "short" }),
      monthShort: d.toLocaleDateString("es-AR", { timeZone: "UTC", month: "short" }),
    });
  }
  return days;
}

type Props = { initialServiceId?: string };

type Step = "service" | "datetime" | "confirm" | "success";

export function ClientBookingPage({ initialServiceId }: Props) {
  const { data: session } = useSession();
  const [services, setServices] = useState<ServiceFromApi[]>([]);
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [demoClientId, setDemoClientId] = useState<string | null>(null);
  const [demoClientEmail, setDemoClientEmail] = useState<string | null>(null);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsByDay, setSlotsByDay] = useState<DaySlots | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => utcToBusinessDateString(new Date()));
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("service");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const clientId = (session?.user as { id?: string })?.id ?? demoClientId;
  const clientEmail = session?.user?.email ?? demoClientEmail;
  const selectedService = services.find((s) => s.id === selectedServiceId) ?? null;
  const calendarDays = getNextDays(30);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingServices(true);
      setError(null);
      try {
        const svcRes = await fetch("/api/services");
        if (cancelled) return;
        if (!svcRes.ok) throw new Error("No se pudieron cargar los servicios.");
        const data = await svcRes.json();
        if (Array.isArray(data) && data.length > 0) {
          setServices(data);
          const preferred =
            (initialServiceId && data.find((s: ServiceFromApi) => s.id === initialServiceId)) || data[0];
          setSelectedServiceId(preferred.id);
          setProfessionalId(preferred.professionalId);
        }
        if (!(session?.user as { id?: string })?.id) {
          const clientRes = await fetch("/api/demo-client");
          if (clientRes.ok) {
            const client = await clientRes.json();
            if (!cancelled) {
              setDemoClientId(client.id);
              setDemoClientEmail(client.email ?? null);
            }
          }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Error de conexión");
      } finally {
        if (!cancelled) setLoadingServices(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [session?.user, initialServiceId]);

  useEffect(() => {
    if (!professionalId || !selectedServiceId || !selectedDate) {
      setSlotsByDay(null);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    setSlotsByDay(null);
    fetch(`/api/availability?professionalId=${encodeURIComponent(professionalId)}&serviceId=${encodeURIComponent(selectedServiceId)}&from=${selectedDate}&to=${selectedDate}`)
      .then((r) => r.ok ? r.json() : [])
      .then((days: DaySlots[]) => {
        if (cancelled) return;
        const day = days.find((d) => d.date === selectedDate);
        setSlotsByDay(day ?? null);
      })
      .catch(() => { if (!cancelled) setSlotsByDay(null); })
      .finally(() => { if (!cancelled) setLoadingSlots(false); });
    return () => { cancelled = true; };
  }, [professionalId, selectedServiceId, selectedDate]);

  const slots = slotsByDay?.slots ?? [];
  const availableSlots = slots.filter((s) => s.available);

  const handleConfirm = async () => {
    if (!selectedService || !selectedDate || !selectedTime || !clientId) return;
    setConfirmError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          date: selectedDate,
          startTime: selectedTime,
          clientId,
          clientEmail: clientEmail ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al crear la reserva");
      setStep("success");
    } catch (e) {
      setConfirmError(e instanceof Error ? e.message : "Error al crear la reserva");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Success screen ──────────────────────────────────────────────
  if (step === "success") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 mb-4">
          <CheckCircle2 className="h-10 w-10 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-text">¡Reserva confirmada!</h2>
        <p className="mt-2 text-sm text-text-muted max-w-sm">
          Reservaste <strong>{selectedService?.name}</strong> el {formatDateDisplay(selectedDate)} a las {selectedTime ? formatTimeDisplay(selectedTime) : ""}.
          Te enviamos un email de confirmación.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => { setStep("service"); setSelectedTime(null); }}
            className="rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-sm font-medium text-text hover:bg-primary-soft transition-colors"
          >
            Nueva reserva
          </button>
          <a
            href="/mis-reservas"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-container transition-colors"
          >
            Ver mis reservas
          </a>
        </div>
      </div>
    );
  }

  // ── Loading ──────────────────────────────────────────────────────
  if (loadingServices) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded-xl bg-surface animate-pulse" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0,1,2].map(i => <div key={i} className="h-28 rounded-2xl bg-surface animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {(["service", "datetime", "confirm"] as Step[]).map((s, i) => {
          const stepIndex = ["service","datetime","confirm"].indexOf(step);
          const isDone = i < stepIndex;
          const isCurrent = s === step;
          const labels = ["Servicio", "Fecha y horario", "Confirmar"];
          return (
            <div key={s} className="flex items-center gap-2">
              {i > 0 && <div className={cn("h-px flex-1 w-8 transition-colors", isDone || isCurrent ? "bg-primary" : "bg-border-subtle")} />}
              <div className="flex items-center gap-1.5">
                <div className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  isCurrent ? "bg-primary text-white" : isDone ? "bg-green-500 text-white" : "bg-surface-muted text-text-muted"
                )}>
                  {isDone ? "✓" : i + 1}
                </div>
                <span className={cn("text-xs font-medium hidden sm:inline", isCurrent ? "text-text" : "text-text-muted")}>
                  {labels[i]}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── STEP 1: Servicio ───────────────────────────────────────── */}
      {step === "service" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-text">¿Qué servicio necesitás?</h2>
            <p className="text-sm text-text-muted">Elegí el servicio que querés reservar</p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {services.length === 0 && !error && (
            <div className="rounded-2xl bg-surface p-10 text-center shadow-card">
              <p className="text-sm text-text-muted">No hay servicios disponibles.</p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const active = selectedServiceId === service.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(service.id);
                    setProfessionalId(service.professionalId);
                    setStep("datetime");
                    setSelectedTime(null);
                  }}
                  className={cn(
                    "group flex flex-col rounded-2xl border-2 p-5 text-left transition-all hover:shadow-card",
                    active
                      ? "border-primary bg-primary-soft shadow-card"
                      : "border-border-subtle bg-surface hover:border-primary/50"
                  )}
                >
                  {/* Service icon placeholder */}
                  <div className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl text-lg mb-3 transition-colors",
                    active ? "bg-primary text-white" : "bg-primary-soft text-primary"
                  )}>
                    ✦
                  </div>
                  <p className="font-semibold text-text">{service.name}</p>
                  {service.description && (
                    <p className="mt-1 text-xs text-text-muted line-clamp-2">{service.description}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs text-text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes} min
                    </span>
                    <span className="text-sm font-bold text-text">
                      {formatPrice(service.priceCents, service.currency)}
                    </span>
                  </div>
                  {active && (
                    <div className="mt-3 flex items-center justify-end gap-1 text-xs font-semibold text-primary">
                      Continuar <ChevronRight className="h-3.5 w-3.5" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── STEP 2: Fecha y horario ───────────────────────────────── */}
      {step === "datetime" && selectedService && (
        <div className="space-y-4">
          {/* Back + service summary */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep("service")}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface hover:bg-primary-soft transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-text-muted" />
            </button>
            <div className="flex-1 flex items-center gap-3 rounded-2xl bg-primary-soft border border-primary/20 px-4 py-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white text-base shrink-0">✦</div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-text truncate">{selectedService.name}</p>
                <p className="text-xs text-text-muted">{selectedService.durationMinutes} min · {formatPrice(selectedService.priceCents, selectedService.currency)}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            {/* Calendar selector */}
            <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border-subtle flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-text">Elegí una fecha</span>
              </div>
              <div className="p-3 overflow-x-auto">
                <div className="flex gap-2 pb-1" style={{ minWidth: "max-content" }}>
                  {calendarDays.map((day) => {
                    const isSelected = selectedDate === day.iso;
                    const isWeekend = new Date(`${day.iso}T12:00:00Z`).getUTCDay() % 6 === 0;
                    return (
                      <button
                        key={day.iso}
                        onClick={() => { setSelectedDate(day.iso); setSelectedTime(null); }}
                        className={cn(
                          "flex flex-col items-center rounded-xl px-3 py-2.5 text-center transition-all min-w-[52px]",
                          isSelected
                            ? "bg-primary text-white shadow-card"
                            : isWeekend
                              ? "bg-background text-text-muted opacity-50 cursor-not-allowed"
                              : "bg-background hover:bg-primary-soft text-text hover:text-primary"
                        )}
                        disabled={isWeekend}
                      >
                        <span className="text-[10px] font-medium uppercase leading-none">{day.dayName}</span>
                        <span className="text-lg font-bold leading-tight mt-0.5">{day.dayNum}</span>
                        <span className="text-[10px] leading-none mt-0.5">{day.monthShort}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedDate && (
                <div className="px-4 pb-3">
                  <p className="text-xs text-text-muted capitalize">{formatDateDisplay(selectedDate)}</p>
                </div>
              )}
            </div>

            {/* Time slots */}
            <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-text">Elegí un horario</span>
                </div>
                {availableSlots.length > 0 && (
                  <span className="text-xs text-text-muted">{availableSlots.length} disponibles</span>
                )}
              </div>
              <div className="p-4">
                {loadingSlots && (
                  <div className="grid grid-cols-3 gap-2">
                    {[0,1,2,3,4,5].map(i => (
                      <div key={i} className="h-10 rounded-xl bg-background animate-pulse" />
                    ))}
                  </div>
                )}
                {!loadingSlots && slots.length === 0 && (
                  <div className="py-8 text-center">
                    <Clock className="mx-auto h-8 w-8 text-text-muted mb-2" />
                    <p className="text-sm text-text-muted">Sin disponibilidad</p>
                    <p className="text-xs text-text-muted mt-1">Probá otro día</p>
                  </div>
                )}
                {!loadingSlots && slots.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((slot) => {
                      const active = selectedTime === slot.start;
                      const disabled = !slot.available;
                      return (
                        <button
                          key={slot.start}
                          type="button"
                          disabled={disabled}
                          onClick={() => !disabled && setSelectedTime(slot.start)}
                          className={cn(
                            "rounded-xl py-2.5 text-xs font-semibold transition-all",
                            disabled
                              ? "bg-background text-text-muted opacity-40 cursor-not-allowed line-through"
                              : active
                                ? "bg-primary text-white shadow-card"
                                : "bg-background text-text hover:bg-primary-soft hover:text-primary border border-border-subtle"
                          )}
                        >
                          {formatTimeDisplay(slot.start)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Continue button */}
          <div className="flex justify-end">
            <button
              disabled={!selectedTime}
              onClick={() => setStep("confirm")}
              className={cn(
                "flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all",
                selectedTime
                  ? "bg-primary text-white shadow-card hover:bg-primary-container"
                  : "bg-surface-muted text-text-muted cursor-not-allowed"
              )}
            >
              Revisar reserva
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Confirm ───────────────────────────────────────── */}
      {step === "confirm" && selectedService && (
        <div className="space-y-4 max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep("datetime")}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface hover:bg-primary-soft transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-text-muted" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-text">Confirmá tu reserva</h2>
              <p className="text-sm text-text-muted">Revisá los datos antes de confirmar</p>
            </div>
          </div>

          {/* Summary card */}
          <div className="rounded-2xl border-2 border-primary/20 bg-primary-soft p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white text-xl shrink-0">✦</div>
              <div>
                <p className="font-bold text-text text-base">{selectedService.name}</p>
                {selectedService.description && (
                  <p className="text-sm text-text-muted mt-0.5">{selectedService.description}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white px-4 py-3 shadow-card">
                <p className="text-[11px] text-text-muted uppercase tracking-wide font-medium">Fecha</p>
                <p className="text-sm font-semibold text-text mt-0.5 capitalize">
                  {formatDateDisplay(selectedDate)}
                </p>
              </div>
              <div className="rounded-xl bg-white px-4 py-3 shadow-card">
                <p className="text-[11px] text-text-muted uppercase tracking-wide font-medium">Horario</p>
                <p className="text-sm font-semibold text-text mt-0.5">
                  {selectedTime ? formatTimeDisplay(selectedTime) : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-white px-4 py-3 shadow-card">
                <p className="text-[11px] text-text-muted uppercase tracking-wide font-medium">Duración</p>
                <p className="text-sm font-semibold text-text mt-0.5">{selectedService.durationMinutes} min</p>
              </div>
              <div className="rounded-xl bg-white px-4 py-3 shadow-card">
                <p className="text-[11px] text-text-muted uppercase tracking-wide font-medium">Precio</p>
                <p className="text-sm font-bold text-primary mt-0.5">
                  {formatPrice(selectedService.priceCents, selectedService.currency)}
                </p>
              </div>
            </div>
          </div>

          {confirmError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
              {confirmError}
            </div>
          )}

          <button
            disabled={isSubmitting}
            onClick={handleConfirm}
            className={cn(
              "w-full rounded-2xl py-4 text-base font-bold transition-all",
              isSubmitting
                ? "bg-primary/70 text-white cursor-wait"
                : "bg-primary text-white hover:bg-primary-container shadow-card"
            )}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Creando reserva...
              </span>
            ) : (
              "Confirmar reserva"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
