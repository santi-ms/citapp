"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Calendar, ArrowRight, Clock, Sparkles, TrendingUp, CalendarDays,
  CalendarClock, CalendarCheck, BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizeBusinessTimezone } from "@/lib/timezone";

type BookingFromApi = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  service: { name: string; durationMinutes: number; priceCents: number; currency: string };
  staff?: { name: string | null } | null;
  businessTimezone?: string;
  business?: { name: string | null; timezone?: string | null } | null;
};

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function bookingTimeZone(booking: BookingFromApi) {
  return normalizeBusinessTimezone(booking.businessTimezone || booking.business?.timezone);
}

function formatDateTime(iso: string, timeZone?: string | null) {
  const d = new Date(iso);
  const tz = normalizeBusinessTimezone(timeZone);
  return {
    date: d.toLocaleDateString("es-AR", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }),
    time: d.toLocaleTimeString("es-AR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }),
  };
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    CONFIRMED: { label: "Confirmado", className: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200" },
    PENDING:   { label: "Pendiente",  className: "bg-amber-100 text-amber-700 ring-1 ring-amber-200" },
    CANCELLED: { label: "Cancelado",  className: "bg-red-100 text-red-600 ring-1 ring-red-200" },
    REJECTED:  { label: "Rechazado",  className: "bg-red-100 text-red-600 ring-1 ring-red-200" },
  };
  const cfg = map[status] ?? { label: status, className: "bg-gray-100 text-gray-500" };
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold", cfg.className)}>
      {cfg.label}
    </span>
  );
}

function timeUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(hours / 24);
  if (days > 0) return `En ${days} día${days > 1 ? "s" : ""}`;
  if (hours > 0) return `En ${hours}h`;
  return "Ahora";
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const clientId = (session?.user as { id?: string })?.id;

  const [bookings, setBookings] = useState<BookingFromApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [clockTime, setClockTime] = useState(() =>
    new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    const tick = () =>
      setClockTime(new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }));
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!clientId) return;
    setLoading(true);
    fetch(`/api/bookings?clientId=${encodeURIComponent(clientId)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setBookings(Array.isArray(data) ? data : []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [clientId]);

  const now = new Date();
  const upcoming = bookings.filter(
    (b) => new Date(b.startTime) >= now && b.status !== "CANCELLED" && b.status !== "REJECTED"
  );
  const completed = bookings.filter(
    (b) => new Date(b.startTime) < now && b.status === "CONFIRMED"
  );
  const nextBooking = upcoming[0] ?? null;
  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
    .slice(0, 4);

  const firstName = session?.user?.name?.split(" ")[0] ?? "vos";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  const contextMessage =
    upcoming.length > 0
      ? `Tenés ${upcoming.length} turno${upcoming.length > 1 ? "s" : ""} próximo${upcoming.length > 1 ? "s" : ""}. ¡Todo en orden!`
      : bookings.length > 0
      ? "No tenés turnos pendientes. Podés reservar cuando quieras."
      : "Bienvenido. Reservá tu primer turno en segundos.";

  return (
    <div className="w-full space-y-4">

      {/* ── Skeleton ── */}
      {loading && (
        <div className="space-y-4">
          <div className="h-[112px] rounded-2xl bg-[#f5ede0]/60 animate-pulse" />
          <div className="grid lg:grid-cols-4 gap-4">
            <div className="lg:col-span-3 h-48 rounded-2xl bg-white animate-pulse shadow-card" />
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[76px] rounded-2xl bg-white animate-pulse shadow-card" />
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && (
        <>
          {/* ── Welcome Hero ── */}
          <div className="relative overflow-hidden rounded-2xl bg-[#f5ede0]">
            {/* Soft warm vignette right side */}
            <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#eddfc8]/60 to-transparent pointer-events-none" />
            {/* Faint circle accent */}
            <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-primary/10 pointer-events-none" />

            <div className="relative flex items-center justify-between gap-6 px-6 py-6 md:px-8 md:py-7">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-widest text-text-muted mb-2">
                  {greeting}
                </p>
                <h1 className="text-3xl md:text-[2.6rem] font-black text-text tracking-tight leading-none">
                  {greeting},{" "}
                  <span className="text-primary">{firstName}</span>
                </h1>
                <p className="mt-2.5 text-sm text-text-muted leading-relaxed max-w-md">
                  {contextMessage}
                </p>
              </div>

              {/* Clock widget */}
              <div className="shrink-0 hidden sm:flex flex-col items-center bg-white rounded-2xl shadow-card ring-1 ring-black/[0.05] px-5 py-4 text-center min-w-[108px]">
                <span className="text-3xl md:text-4xl font-black text-primary tabular-nums tracking-tight leading-none">
                  {clockTime}
                </span>
                <span className="text-[10px] text-text-muted uppercase tracking-widest mt-1.5 font-semibold">
                  Hora local
                </span>
              </div>
            </div>
          </div>

          {/* ── Main grid: Próximo turno + Stats ── */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">

            {/* Próximo turno — 3/4 */}
            <div className="lg:col-span-3">
              {nextBooking ? (
                <div className="h-full rounded-2xl bg-white overflow-hidden shadow-card ring-1 ring-black/[0.04] flex flex-col">
                  <div className="h-1 bg-gradient-to-r from-primary via-orange-400 to-amber-400" />
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                      <span className="text-xs font-bold uppercase tracking-widest text-orange-500">Próximo turno</span>
                      <span className="ml-auto rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-600 ring-1 ring-primary/20">
                        {timeUntil(nextBooking.startTime)}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4 flex-1">
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold text-text">{nextBooking.service.name}</h2>
                        <p className="mt-1.5 text-sm capitalize text-text-muted">{formatDateTime(nextBooking.startTime, bookingTimeZone(nextBooking)).date}</p>
                        {(nextBooking.business?.name || nextBooking.staff?.name) && (
                          <p className="mt-0.5 text-xs text-text-muted">{nextBooking.business?.name ?? nextBooking.staff?.name}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-3xl font-extrabold text-text tracking-tight">{formatDateTime(nextBooking.startTime, bookingTimeZone(nextBooking)).time}</div>
                        <p className="text-xs text-text-muted mt-0.5">{nextBooking.service.durationMinutes} min · {formatPrice(nextBooking.service.priceCents, nextBooking.service.currency)}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-4">
                      <StatusPill status={nextBooking.status} />
                      <Link href="/mis-reservas" className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-container transition-colors">
                        Ver detalle <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center rounded-2xl bg-white p-8 text-center shadow-card ring-1 ring-black/[0.04] gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-50 to-orange-100">
                    <CalendarDays className="h-8 w-8 text-orange-400" />
                  </div>
                  <div>
                    <p className="font-bold text-text">Sin turnos próximos</p>
                    <p className="text-xs text-text-muted mt-1">Reservá un turno y aparecerá acá</p>
                  </div>
                  <Link href="/reservar" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-container transition-colors shadow-md shadow-primary/20">
                    <Calendar className="h-4 w-4" /> Reservar ahora
                  </Link>
                </div>
              )}
            </div>

            {/* Stats — 1/4 stacked */}
            <div className="flex flex-row lg:flex-col gap-3">
              {[
                { value: upcoming.length,  label: "PRÓXIMOS",    icon: <CalendarClock className="h-5 w-5" /> },
                { value: completed.length, label: "COMPLETADOS", icon: <CalendarCheck className="h-5 w-5" /> },
                { value: upcoming.length + completed.length, label: "TOTAL", icon: <BarChart3 className="h-5 w-5" /> },
              ].map(({ value, label, icon }) => (
                <div
                  key={label}
                  className="flex-1 rounded-2xl bg-white shadow-card ring-1 ring-black/[0.04] px-4 py-4 flex flex-col justify-between min-h-[76px]"
                >
                  <p className="text-[10px] font-bold text-text-muted tracking-widest">{label}</p>
                  <div className="flex items-end justify-between mt-2">
                    <p className="text-4xl font-black text-text leading-none tabular-nums">{value}</p>
                    <span className="text-text-muted/40 mb-0.5">{icon}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Actividad reciente ── */}
          {bookings.length > 0 && (
            <div className="rounded-2xl bg-white shadow-card ring-1 ring-black/[0.04] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
                <h2 className="flex items-center gap-2 text-sm font-bold text-text">
                  <TrendingUp className="h-4 w-4 text-text-muted" />
                  Actividad reciente
                </h2>
                <Link href="/mis-reservas" className="text-xs font-semibold text-primary hover:text-primary-container transition-colors">
                  Ver todas →
                </Link>
              </div>
              <div className="divide-y divide-border-subtle">
                {recentBookings.map((b) => {
                  const timeZone = bookingTimeZone(b);
                  const { time } = formatDateTime(b.startTime, timeZone);
                  const month = new Date(b.startTime).toLocaleDateString("es-AR", { timeZone, month: "short" });
                  const day = new Date(b.startTime).toLocaleDateString("es-AR", { timeZone, day: "numeric" });
                  const isPast = new Date(b.startTime) < now;
                  return (
                    <Link
                      key={b.id}
                      href="/mis-reservas"
                      className={cn("flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50/50 transition-colors", isPast && "opacity-60")}
                    >
                      <div className={cn(
                        "flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-center",
                        isPast ? "bg-gray-100" : "bg-gradient-to-b from-orange-50 to-orange-100/50"
                      )}>
                        <span className={cn("text-[9px] font-bold uppercase leading-none", isPast ? "text-gray-400" : "text-orange-500")}>{month}</span>
                        <span className="text-lg font-bold leading-tight text-text">{day}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text">{b.service.name}</p>
                        <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />{time} · {b.service.durationMinutes} min
                        </p>
                      </div>
                      <StatusPill status={b.status} />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Empty state primer uso ── */}
          {bookings.length === 0 && (
            <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
              <div className="bg-gradient-to-br from-orange-50 via-orange-50/30 to-white px-6 pt-10 pb-8 text-center">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-primary-container shadow-lg shadow-primary/30">
                  <Calendar className="h-10 w-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-text">Tu agenda está vacía</h3>
                <p className="mt-2 text-sm text-text-muted max-w-xs mx-auto leading-relaxed">Reservá tu primer turno en segundos. Sin llamadas, sin esperas.</p>
                <Link href="/reservar" className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-container px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]">
                  <Calendar className="h-4 w-4" />
                  Reservar mi primer turno
                </Link>
              </div>
              <div className="grid grid-cols-3 divide-x divide-border-subtle border-t border-border-subtle">
                {[{ step: "1", text: "Elegí el servicio" }, { step: "2", text: "Elegí fecha y hora" }, { step: "3", text: "¡Listo! Confirmado" }].map(({ step, text }) => (
                  <div key={step} className="px-3 py-5 text-center">
                    <div className="mx-auto mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-container text-white text-[10px] font-bold shadow-sm">{step}</div>
                    <p className="text-[11px] text-text-muted leading-tight font-medium">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
