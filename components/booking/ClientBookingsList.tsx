"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { addDaysToDateString, normalizeBusinessTimezone, utcToBusinessDateString } from "@/lib/timezone";
import {
  Clock, CalendarDays, X, AlertCircle,
  Calendar, RotateCcw, Ban, CheckCircle2,
  Sparkles,
} from "lucide-react";


type BookingFromApi = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  staffId: string;
  serviceId: string;
  businessId: string;
  businessTimezone: string;
  service: { name: string; durationMinutes: number; priceCents: number; currency: string };
  staff?: { name: string | null };
  business?: { id: string; name: string; cancelRescheduleHours?: number; timezone?: string | null };
};

type TimeSlot = { start: string; end: string; available: boolean };
type DaySlots = { date: string; slots: TimeSlot[] };

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function bookingTimeZone(booking: BookingFromApi) {
  return normalizeBusinessTimezone(booking.businessTimezone || booking.business?.timezone);
}

function formatDateTime(iso: string, timeZone?: string | null) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString("es-AR", { timeZone: normalizeBusinessTimezone(timeZone), weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("es-AR", { timeZone: normalizeBusinessTimezone(timeZone), hour: "2-digit", minute: "2-digit" }),
  };
}

function formatTimeDisplay(t: string) {
  const [h, m] = t.split(":").map(Number);
  if (h === 0) return `12:${m.toString().padStart(2, "0")} AM`;
  if (h === 12) return `12:${m.toString().padStart(2, "0")} PM`;
  if (h > 12) return `${h - 12}:${m.toString().padStart(2, "0")} PM`;
  return `${h}:${m.toString().padStart(2, "0")} AM`;
}

function hoursUntil(iso: string) {
  return (new Date(iso).getTime() - Date.now()) / 3600000;
}

function dateStringToNoonUtc(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function getNextDays(n: number, timeZone?: string | null) {
  const days: { iso: string; dayNum: string; dayName: string; monthShort: string }[] = [];
  const today = utcToBusinessDateString(new Date(), timeZone);
  for (let offset = 0; offset < n; offset++) {
    const iso = addDaysToDateString(today, offset);
    const d = dateStringToNoonUtc(iso);
    days.push({
      iso,
      dayNum: d.toLocaleDateString("es-AR", { timeZone: "UTC", day: "numeric" }),
      dayName: d.toLocaleDateString("es-AR", { timeZone: "UTC", weekday: "short" }),
      monthShort: d.toLocaleDateString("es-AR", { timeZone: "UTC", month: "short" }),
    });
  }
  return days;
}

function StatusPill({ status, startTime }: { status: string; startTime: string }) {
  const isPastBooking = new Date(startTime) < new Date();
  const map: Record<string, { label: string; className: string }> = {
    CONFIRMED: isPastBooking
      ? { label: "Finalizado", className: "bg-gray-100 text-gray-500 ring-1 ring-gray-200" }
      : { label: "Confirmado", className: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200" },
    PENDING: { label: "Pendiente", className: "bg-amber-100 text-amber-700 ring-1 ring-amber-200" },
    CANCELLED: { label: "Cancelado", className: "bg-red-100 text-red-600 ring-1 ring-red-200" },
    REJECTED: { label: "Rechazado", className: "bg-red-100 text-red-600 ring-1 ring-red-200" },
  };
  const cfg = map[status] ?? { label: status, className: "bg-gray-100 text-gray-500" };
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0", cfg.className)}>
      {cfg.label}
    </span>
  );
}

// ── Modal de Reprogramar ─────────────────────────────────────────
function RescheduleModal({
  booking,
  onClose,
  onSuccess,
}: {
  booking: BookingFromApi;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const timeZone = bookingTimeZone(booking);
  const days = getNextDays(21, timeZone);
  const [selectedDate, setSelectedDate] = useState(() => days[0]?.iso ?? "");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedDate || !booking.businessId || !booking.serviceId) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSelectedTime(null);
    setSlots([]);
    fetch(
      `/api/availability?businessId=${encodeURIComponent(booking.businessId)}&serviceId=${encodeURIComponent(booking.serviceId)}&from=${selectedDate}&to=${selectedDate}`
    )
      .then((r) => (r.ok ? r.json() : []))
      .then((days: DaySlots[]) => {
        if (cancelled) return;
        const day = days.find((d) => d.date === selectedDate);
        setSlots(day?.slots ?? []);
      })
      .catch(() => { if (!cancelled) setSlots([]); })
      .finally(() => { if (!cancelled) setLoadingSlots(false); });
    return () => { cancelled = true; };
  }, [selectedDate, booking.businessId, booking.serviceId]);

  const handleConfirm = async () => {
    if (!selectedDate || !selectedTime) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newDate: selectedDate,
          newStartTime: selectedTime,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo reprogramar.");
      onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al reprogramar.");
    } finally {
      setSubmitting(false);
    }
  };

  const availableSlots = slots.filter((s) => s.available);
  const { date: currentDate, time: currentTime } = formatDateTime(booking.startTime, timeZone);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm px-0 sm:px-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-gray-50/50">
          <div>
            <h2 className="text-base font-bold text-text">Reprogramar turno</h2>
            <p className="text-xs text-text-muted">{booking.service.name}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100 text-text-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Turno actual */}
          <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-4 py-3 flex items-center gap-3">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <p className="text-xs text-amber-700">
              Turno actual: <strong className="capitalize">{currentDate}</strong> a las <strong>{currentTime}</strong>
            </p>
          </div>

          {/* Selector de fecha */}
          <div>
            <p className="text-xs font-bold text-text mb-2 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Elegí la nueva fecha
            </p>
            <div className="overflow-x-auto pb-1">
              <div className="flex gap-2" style={{ minWidth: "max-content" }}>
                {days.map((day) => {
                  const isSelected = selectedDate === day.iso;
                  return (
                    <button
                      key={day.iso}
                      onClick={() => setSelectedDate(day.iso)}
                      className={cn(
                        "flex flex-col items-center rounded-xl px-3 py-2 text-center transition-all min-w-[48px]",
                        isSelected
                          ? "bg-gradient-to-b from-primary to-primary-container text-white shadow-md shadow-primary/20"
                          : "bg-gray-50 hover:bg-primary-soft text-text ring-1 ring-gray-100 hover:ring-primary/20"
                      )}
                    >
                      <span className="text-[10px] font-semibold uppercase leading-none">{day.dayName}</span>
                      <span className="text-lg font-bold leading-tight mt-0.5">{day.dayNum}</span>
                      <span className="text-[10px] leading-none mt-0.5">{day.monthShort}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Slots */}
          <div>
            <p className="text-xs font-bold text-text mb-2 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Elegí el horario
              {availableSlots.length > 0 && (
                <span className="text-text-muted font-normal">· {availableSlots.length} disponibles</span>
              )}
            </p>
            {loadingSlots && (
              <div className="grid grid-cols-4 gap-2">
                {[0,1,2,3,4,5,6,7].map(i => (
                  <div key={i} className="h-10 rounded-xl bg-gray-50 animate-pulse" />
                ))}
              </div>
            )}
            {!loadingSlots && slots.length === 0 && (
              <div className="py-6 text-center">
                <p className="text-sm text-text-muted">Sin disponibilidad para este día</p>
                <p className="text-xs text-text-muted mt-1">Probá otra fecha</p>
              </div>
            )}
            {!loadingSlots && slots.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((slot) => {
                  const active = selectedTime === slot.start;
                  const disabled = !slot.available;
                  return (
                    <button
                      key={slot.start}
                      disabled={disabled}
                      onClick={() => !disabled && setSelectedTime(slot.start)}
                      className={cn(
                        "rounded-xl py-2 text-xs font-bold transition-all",
                        disabled
                          ? "bg-gray-50 text-text-muted opacity-40 cursor-not-allowed"
                          : active
                            ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-md shadow-primary/20"
                            : "bg-white ring-1 ring-gray-100 text-text hover:bg-primary-soft hover:text-primary hover:ring-primary/20"
                      )}
                    >
                      {formatTimeDisplay(slot.start)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-5 py-4 border-t border-border-subtle bg-gray-50/30">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-border-subtle bg-white py-2.5 text-sm font-semibold text-text hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            disabled={!selectedTime || submitting}
            onClick={handleConfirm}
            className={cn(
              "flex-1 rounded-xl py-2.5 text-sm font-bold transition-all",
              selectedTime && !submitting
                ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-md shadow-primary/20 hover:shadow-lg"
                : "bg-gray-100 text-text-muted cursor-not-allowed"
            )}
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Guardando...
              </span>
            ) : (
              "Confirmar cambio"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── BookingCard ──────────────────────────────────────────────────
function BookingCard({ booking, onUpdate }: { booking: BookingFromApi; onUpdate: () => void }) {
  const timeZone = bookingTimeZone(booking);
  const { date, time } = formatDateTime(booking.startTime, timeZone);
  const [cancelling, setCancelling] = useState(false);
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const cancelMinHours = booking.business?.cancelRescheduleHours ?? 2;
  const isTerminated = booking.status === "CANCELLED" || booking.status === "REJECTED";
  const isPast = new Date(booking.startTime) < new Date() || isTerminated;
  const hours = hoursUntil(booking.startTime);
  const isActive = booking.status === "CONFIRMED" || booking.status === "PENDING";
  const canCancel = !isPast && !isTerminated && isActive && hours >= cancelMinHours;
  const canReschedule = !isPast && isActive && hours >= cancelMinHours;
  const tooLate = !isPast && !isTerminated && isActive && hours < cancelMinHours && hours > 0;

  const handleCancel = async () => {
    setCancelError(null);
    setCancelling(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al cancelar");
      setShowConfirmCancel(false);
      onUpdate();
    } catch (e) {
      setCancelError(e instanceof Error ? e.message : "Error al cancelar");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <div className={cn(
        "rounded-2xl bg-white overflow-hidden transition-all ring-1 ring-black/[0.04]",
        isPast ? "opacity-60 shadow-sm" : "shadow-card hover:shadow-lg hover:-translate-y-0.5"
      )}>
        {/* Accent bar for upcoming */}
        {!isPast && (booking.status === "CONFIRMED" || booking.status === "PENDING") && (
          <div className={cn(
            "h-1 w-full",
            booking.status === "CONFIRMED" ? "bg-gradient-to-r from-emerald-400 to-emerald-500" : "bg-gradient-to-r from-amber-400 to-amber-500"
          )} />
        )}

        {/* Main row */}
        <div className="flex items-start gap-4 p-4">
          {/* Date badge */}
          <div className={cn(
            "flex flex-col items-center justify-center rounded-xl px-3 py-2.5 shrink-0 text-center min-w-[52px]",
            isPast ? "bg-gray-50" : "bg-gradient-to-b from-primary-soft to-primary-soft"
          )}>
            <span className={cn(
              "text-[10px] font-bold uppercase leading-none",
              isPast ? "text-gray-400" : "text-primary"
            )}>
              {new Date(booking.startTime).toLocaleDateString("es-AR", { timeZone, month: "short" })}
            </span>
            <span className="text-2xl font-extrabold text-text leading-tight">
              {new Date(booking.startTime).toLocaleDateString("es-AR", { timeZone, day: "numeric" })}
            </span>
            <span className={cn(
              "text-[10px] leading-none mt-0.5 font-medium",
              isPast ? "text-gray-400" : "text-primary"
            )}>
              {new Date(booking.startTime).toLocaleDateString("es-AR", { timeZone, weekday: "short" })}
            </span>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <p className="font-bold text-text text-sm">{booking.service.name}</p>
              <StatusPill status={booking.status} startTime={booking.startTime} />
            </div>
            <p className="text-xs text-text-muted mt-1.5 flex items-center gap-1.5">
              <Clock className="h-3 w-3 shrink-0" />
              {time} · {booking.service.durationMinutes} min · {formatPrice(booking.service.priceCents, booking.service.currency)}
            </p>
            {booking.business && (
              <p className="text-xs text-text-muted mt-0.5">
                {booking.business.name ?? booking.staff?.name ?? "Profesional"}
              </p>
            )}

            {/* Aviso si queda poco tiempo */}
            {tooLate && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Cancelación/reprogramación no disponible (menos de {cancelMinHours}h)</span>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        {(canCancel || canReschedule) && (
          <div className="flex flex-col gap-2 px-4 pb-4">
            <p className="text-[11px] text-text-muted flex items-center gap-1">
              <Clock className="h-3 w-3 shrink-0" />
              Cancelá o reprogramá con al menos <strong className="ml-0.5">{cancelMinHours}h de anticipación</strong>
            </p>
            <div className="flex gap-2">
            {canReschedule && (
              <button
                onClick={() => setShowReschedule(true)}
                className="flex items-center gap-1.5 rounded-xl bg-gray-50 px-3.5 py-2 text-xs font-semibold text-text hover:bg-primary-soft hover:text-primary ring-1 ring-gray-100 hover:ring-primary/20 transition-all"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reprogramar
              </button>
            )}
            {canCancel && (
              <button
                onClick={() => setShowConfirmCancel(true)}
                className="flex items-center gap-1.5 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-100 transition-all"
              >
                <Ban className="h-3.5 w-3.5" />
                Cancelar turno
              </button>
            )}
            </div>
          </div>
        )}
      </div>

      {/* Modal confirmar cancelación */}
      {showConfirmCancel && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm px-0 sm:px-4">
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-2xl">
            {/* Handle bar mobile */}
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-200 sm:hidden" />
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 mx-auto mb-4">
              <Ban className="h-7 w-7 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-text text-center">¿Cancelar este turno?</h3>
            <p className="mt-2 text-sm text-text-muted text-center">
              <strong>{booking.service.name}</strong> — {date} a las {time}
            </p>
            <p className="mt-1 text-xs text-text-muted text-center">Esta acción no se puede deshacer.</p>

            {cancelError && (
              <div className="mt-3 rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-600 text-center">
                {cancelError}
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => { setShowConfirmCancel(false); setCancelError(null); }}
                className="flex-1 rounded-xl border border-border-subtle bg-white py-2.5 text-sm font-semibold text-text hover:bg-gray-50 transition-colors"
              >
                No, volver
              </button>
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700 transition-colors disabled:opacity-60"
              >
                {cancelling ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Cancelando...
                  </span>
                ) : "Sí, cancelar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal reprogramar */}
      {showReschedule && (
        <RescheduleModal
          booking={booking}
          onClose={() => setShowReschedule(false)}
          onSuccess={() => { setShowReschedule(false); onUpdate(); }}
        />
      )}
    </>
  );
}

// ── Lista principal ──────────────────────────────────────────────
export function ClientBookingsList() {
  const { data: session } = useSession();
  const [bookings, setBookings] = useState<BookingFromApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clientId = (session?.user as { id?: string })?.id;

  const fetchBookings = useCallback(async () => {
    if (!clientId) { setError("Iniciá sesión para ver tus reservas."); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings?clientId=${encodeURIComponent(clientId)}`);
      if (!res.ok) { setError("No se pudieron cargar las reservas."); return; }
      setBookings(await res.json());
    } catch { setError("Error de conexión."); }
    finally { setLoading(false); }
  }, [clientId]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Skeleton: sección "Próximas" */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-gray-100 animate-pulse" />
            <div className="h-4 w-32 rounded-full bg-gray-100 animate-pulse" />
          </div>
          <div className="space-y-3">
            {[0, 1].map(i => (
              <div key={i} className="rounded-2xl bg-white shadow-card overflow-hidden animate-pulse ring-1 ring-black/[0.04]">
                <div className="h-1 w-full bg-gray-100" />
                <div className="flex items-start gap-4 p-4">
                  <div className="flex flex-col items-center gap-1 rounded-xl bg-gray-50 px-3 py-2.5 shrink-0 min-w-[52px]">
                    <div className="h-2.5 w-6 rounded bg-gray-100" />
                    <div className="h-7 w-7 rounded bg-gray-100" />
                    <div className="h-2 w-5 rounded bg-gray-100" />
                  </div>
                  <div className="flex-1 space-y-2 py-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="h-4 w-36 rounded bg-gray-100" />
                      <div className="h-5 w-20 rounded-full bg-gray-100" />
                    </div>
                    <div className="h-3 w-48 rounded bg-gray-100" />
                    <div className="h-3 w-24 rounded bg-gray-100" />
                  </div>
                </div>
                <div className="flex gap-2 px-4 pb-4">
                  <div className="h-8 w-28 rounded-xl bg-gray-100" />
                  <div className="h-8 w-28 rounded-xl bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Skeleton: sección "Historial" */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-gray-100 animate-pulse" />
            <div className="h-4 w-20 rounded-full bg-gray-100 animate-pulse" />
          </div>
          <div className="space-y-3">
            {[0, 1].map(i => (
              <div key={i} className="rounded-2xl bg-white shadow-sm overflow-hidden animate-pulse ring-1 ring-black/[0.04]">
                <div className="flex items-start gap-4 p-4">
                  <div className="flex flex-col items-center gap-1 rounded-xl bg-gray-50 px-3 py-2.5 shrink-0 min-w-[52px]">
                    <div className="h-2.5 w-6 rounded bg-gray-100" />
                    <div className="h-7 w-7 rounded bg-gray-100" />
                    <div className="h-2 w-5 rounded bg-gray-100" />
                  </div>
                  <div className="flex-1 space-y-2 py-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="h-4 w-32 rounded bg-gray-100" />
                      <div className="h-5 w-16 rounded-full bg-gray-100" />
                    </div>
                    <div className="h-3 w-40 rounded bg-gray-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center shadow-card ring-1 ring-black/[0.04]">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400 mb-3" />
        <p className="text-sm font-medium text-danger">{error}</p>
        <a href="/reservar" className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-container px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all">
          <Calendar className="h-4 w-4" />
          Reservar turno
        </a>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl bg-white overflow-hidden shadow-card ring-1 ring-black/[0.04]">
        <div className="bg-gradient-to-br from-primary-soft via-primary-soft/30 to-white px-6 pt-10 pb-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-primary-container shadow-lg shadow-primary/25">
            <CalendarDays className="h-10 w-10 text-white" />
          </div>
          <p className="text-xl font-bold text-text">Sin reservas aún</p>
          <p className="mt-2 text-sm text-text-muted leading-relaxed max-w-xs mx-auto">Reservá tu primer turno y aparecerá aquí.</p>
          <a
            href="/reservar"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-container px-7 py-3 text-sm font-bold text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Sparkles className="h-4 w-4" />
            Reservar ahora
          </a>
        </div>
      </div>
    );
  }

  const now = new Date();
  const upcoming = bookings.filter(b => new Date(b.startTime) >= now && b.status !== "CANCELLED" && b.status !== "REJECTED");
  const past = bookings.filter(b => new Date(b.startTime) < now || b.status === "CANCELLED" || b.status === "REJECTED");
  return (
    <div className="space-y-8">
      {/* Política de modificación */}
      <div className="flex items-start gap-3 rounded-2xl bg-blue-50 border border-blue-200/70 px-5 py-4 ring-1 ring-blue-100/50">
        <AlertCircle className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
        <p className="text-xs text-blue-700 leading-relaxed">
          El plazo mínimo para cancelar o reprogramar <strong>varía según el negocio</strong>. Lo podés ver en cada turno.
        </p>
      </div>

      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-bold text-text flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            Próximas reservas
            <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-xs font-bold">{upcoming.length}</span>
          </h2>
          <div className="space-y-3">
            {upcoming.map(b => <BookingCard key={b.id} booking={b} onUpdate={fetchBookings} />)}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-bold text-text flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-100">
              <Clock className="h-3.5 w-3.5 text-gray-500" />
            </div>
            Historial
            <span className="rounded-full bg-gray-100 text-text-muted px-2.5 py-0.5 text-xs font-bold">{past.length}</span>
          </h2>
          <div className="space-y-3">
            {past.slice(0, 10).map(b => <BookingCard key={b.id} booking={b} onUpdate={fetchBookings} />)}
          </div>
        </section>
      )}

      {/* CTA nueva reserva */}
      <div className="rounded-2xl bg-gradient-to-br from-primary-soft to-white p-6 flex flex-col sm:flex-row items-center justify-between gap-4 ring-1 ring-primary/10 shadow-card">
        <div>
          <p className="font-bold text-text">¿Necesitás otro turno?</p>
          <p className="text-sm text-text-muted mt-0.5">Reservá en segundos, sin llamadas ni esperas.</p>
        </div>
        <a
          href="/reservar"
          className="shrink-0 flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-container px-6 py-3 text-sm font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all"
        >
          <Calendar className="h-4 w-4" />
          Nueva reserva
        </a>
      </div>
    </div>
  );
}
