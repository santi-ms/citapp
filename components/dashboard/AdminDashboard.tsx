"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { addDaysToDateString, utcToBusinessDateString } from "@/lib/timezone";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  TrendingUp,
  Check,
  X,
  ChevronRight,
  AlertCircle,
  FileText,
  Save,
  Crown,
  Bell,
} from "lucide-react";
import { OnboardingWizard } from "./OnboardingWizard";

type BookingFromApi = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  notes: string | null;
  client: { id: string; name: string | null; email: string | null } | null;
  guestName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
  service: { id: string; name: string; durationMinutes: number; priceCents: number; currency: string };
};

type AdminMetrics = {
  businessTimezone: string;
  plan: string;
  monthlyCount: number;
  serviceCount: number;
  today: { total: number; confirmed: number };
  week: { confirmed: number; revenueCents: number; counts: number[] };
  upcoming: { total: number; pending: number };
  alerts: {
    planFreeNearLimit: boolean;
    planFreeReached: boolean;
    noServices: boolean;
    manyPending: boolean;
  };
};

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function formatTime(iso: string, timeZone: string) {
  return new Date(iso).toLocaleTimeString("es-AR", { timeZone, hour: "2-digit", minute: "2-digit" });
}

function formatDateFull(iso: string, timeZone: string) {
  return new Date(iso).toLocaleDateString("es-AR", { timeZone, weekday: "short", day: "numeric", month: "short" });
}

function isToday(iso: string, timeZone: string) {
  return utcToBusinessDateString(new Date(iso), timeZone) === utcToBusinessDateString(new Date(), timeZone);
}

function isTomorrow(iso: string, timeZone: string) {
  const tomorrow = addDaysToDateString(utcToBusinessDateString(new Date(), timeZone), 1);
  return utcToBusinessDateString(new Date(iso), timeZone) === tomorrow;
}

function dayLabel(iso: string, timeZone: string) {
  if (isToday(iso, timeZone)) return "Hoy";
  if (isTomorrow(iso, timeZone)) return "Mañana";
  return formatDateFull(iso, timeZone);
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    CONFIRMED: { label: "Confirmado", className: "bg-green-100 text-green-700" },
    PENDING: { label: "Pendiente", className: "bg-amber-100 text-amber-700" },
    CANCELLED: { label: "Cancelado", className: "bg-red-100 text-red-600" },
    REJECTED: { label: "Rechazado", className: "bg-red-100 text-red-600" },
  };
  const cfg = map[status] ?? { label: status, className: "bg-gray-100 text-gray-500" };
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", cfg.className)}>
      {cfg.label}
    </span>
  );
}

function StatCard({ icon, label, value, sub, accent }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-card flex gap-4 items-start">
      <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", accent)}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-text">{value}</p>
        <p className="text-sm font-medium text-text">{label}</p>
        {sub && <p className="text-xs text-text-muted mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function BookingRow({ booking, timeZone, onUpdate }: { booking: BookingFromApi; timeZone: string; onUpdate: () => void }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState(booking.notes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);

  const updateStatus = async (status: string) => {
    setLoading(status);
    try {
      await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      onUpdate();
    } finally {
      setLoading(null);
    }
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      setShowNotes(false);
      onUpdate();
    } finally {
      setSavingNotes(false);
    }
  };

  const isPast = new Date(booking.startTime) < new Date();
  const clientName = booking.guestName ?? booking.client?.name ?? booking.client?.email ?? "Cliente";

  return (
    <div className="rounded-xl bg-background overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-primary-soft/40 transition-colors">
      {/* Avatar */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary text-sm font-bold">
        {clientName[0]?.toUpperCase() ?? "?"}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-text truncate">{clientName}</span>
          <span className="text-xs text-text-muted hidden sm:inline">·</span>
          <span className="text-xs text-text-muted truncate hidden sm:inline">{booking.service.name}</span>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-text-muted">
            {dayLabel(booking.startTime, timeZone)} · {formatTime(booking.startTime, timeZone)}
          </span>
          <span className="text-xs text-text-muted">· {booking.service.durationMinutes} min</span>
        </div>
        {booking.notes && !showNotes && (
          <p className="text-xs text-text-muted mt-0.5 truncate italic">📝 {booking.notes}</p>
        )}
      </div>

      {/* Price */}
      <span className="hidden sm:block text-sm font-semibold text-text shrink-0">
        {formatPrice(booking.service.priceCents, booking.service.currency)}
      </span>

      {/* Status + Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <StatusPill status={booking.status} />
        {!isPast && booking.status === "PENDING" && (
          <div className="flex gap-1">
            <button
              onClick={() => updateStatus("CONFIRMED")}
              disabled={loading !== null}
              title="Confirmar"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-colors disabled:opacity-50"
            >
              {loading === "CONFIRMED" ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-green-700 border-t-transparent" /> : <Check className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => updateStatus("REJECTED")}
              disabled={loading !== null}
              title="Rechazar"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors disabled:opacity-50"
            >
              {loading === "REJECTED" ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-red-600 border-t-transparent" /> : <X className="h-3.5 w-3.5" />}
            </button>
          </div>
        )}
        {!isPast && booking.status === "CONFIRMED" && (
          <button
            onClick={() => updateStatus("CANCELLED")}
            disabled={loading !== null}
            title="Cancelar"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-500 hover:bg-red-100 hover:text-red-600 transition-colors disabled:opacity-50"
          >
            {loading === "CANCELLED" ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-gray-500 border-t-transparent" /> : <X className="h-3.5 w-3.5" />}
          </button>
        )}
        {/* Notas */}
        <button
          onClick={() => setShowNotes(!showNotes)}
          title="Notas internas"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
            booking.notes ? "bg-amber-100 text-amber-600 hover:bg-amber-200" : "bg-gray-100 text-gray-400 hover:bg-gray-200"
          )}
        >
          <FileText className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    {/* Panel de notas */}
    {showNotes && (
      <div className="border-t border-border-subtle px-4 py-3 bg-amber-50">
        <p className="text-xs font-semibold text-amber-700 mb-2">Nota interna (solo visible para el admin)</p>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={2}
          placeholder="Ej: Cliente prefiere turno de tarde, alergia a X..."
          className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-text outline-none focus:border-amber-400 resize-none"
        />
        <div className="flex justify-end gap-2 mt-2">
          <button
            onClick={() => { setShowNotes(false); setNotes(booking.notes ?? ""); }}
            className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={saveNotes}
            disabled={savingNotes}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60"
          >
            {savingNotes ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Save className="h-3 w-3" />}
            Guardar nota
          </button>
        </div>
      </div>
    )}
    </div>
  );
}

const weekDayLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function WeekBar({ counts, timeZone }: { counts: number[]; timeZone: string }) {
  const max = Math.max(...counts, 1);
  const today = new Date(`${utcToBusinessDateString(new Date(), timeZone)}T12:00:00Z`).getUTCDay();
  // Sunday=0 → index 6, Monday=1 → index 0
  const todayIdx = today === 0 ? 6 : today - 1;

  return (
    <div className="flex items-end gap-1.5 h-24">
      {weekDayLabels.map((day, i) => {
        const count = counts[i] ?? 0;
        const heightPct = (count / max) * 100;
        const isToday = i === todayIdx;
        return (
          <div key={day} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[10px] font-medium text-text-muted leading-none">
              {count > 0 ? count : ""}
            </span>
            <div className="w-full flex flex-col justify-end" style={{ height: "60px" }}>
              <div
                className={cn(
                  "w-full rounded-t-md transition-all duration-500",
                  isToday ? "bg-primary" : "bg-primary-soft"
                )}
                style={{ height: `${Math.max(count > 0 ? 8 : 3, heightPct * 0.6)}px` }}
              />
            </div>
            <span className={cn("text-[10px] leading-none", isToday ? "text-primary font-bold" : "text-text-muted")}>
              {day}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function NewBookingToast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl bg-gray-900 px-4 py-3 shadow-2xl text-white text-sm font-medium animate-fade-up max-w-xs w-full mx-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary">
        <Bell className="h-4 w-4 text-white" />
      </div>
      <span className="flex-1 leading-tight">{message}</span>
      <button onClick={onClose} className="opacity-60 hover:opacity-100 transition-opacity ml-1">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function AdminDashboard() {
  const { data: session } = useSession();
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [todayBookings, setTodayBookings] = useState<BookingFromApi[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<BookingFromApi[]>([]);
  const [weekBookings, setWeekBookings] = useState<BookingFromApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<string | null>(null);
  const [monthlyCount, setMonthlyCount] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [newBookingToast, setNewBookingToast] = useState<string | null>(null);
  const knownBookingIds = useRef<Set<string>>(new Set());
  const initialLoad = useRef(true);

  // Check if onboarding is needed (no services or no availability)
  useEffect(() => {
    if (!session?.user?.id) return;

    async function checkOnboarding() {
      try {
        const businessRes = await fetch("/api/admin/business");
        const business = businessRes.ok ? await businessRes.json() : null;
        const businessId = business?.id ?? (session?.user as { businessId?: string | null })?.businessId;

        if (!businessId) {
          setShowOnboarding(false);
          return;
        }

        const storageKey = `onboarding_done_${businessId}`;
        if (localStorage.getItem(storageKey)) {
          setShowOnboarding(false);
          return;
        }

        const [sRes, aRes] = await Promise.all([
          fetch("/api/services"),
          fetch("/api/availability"),
        ]);
        const services = sRes.ok ? await sRes.json() : [];
        const avail = aRes.ok ? await aRes.json() : [];
        const hasServices = Array.isArray(services) && services.length > 0;
        const hasAvail = Array.isArray(avail) && avail.length > 0;
        setShowOnboarding(!hasServices || !hasAvail);
      } catch {
        setShowOnboarding(false);
      }
    }
    checkOnboarding();
  }, [session?.user]);

  const loadMetrics = useCallback(async () => {
    const res = await fetch("/api/admin/metrics");
    if (!res.ok) return;
    const data: AdminMetrics = await res.json();
    setMetrics(data);
    setPlan(data.plan);
    setMonthlyCount(data.monthlyCount);
  }, []);

  const businessTimezone = metrics?.businessTimezone ?? "America/Argentina/Buenos_Aires";
  const todayStr = utcToBusinessDateString(new Date(), businessTimezone);

  const load = useCallback(async (proId: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      setProfessionalId(proId);

      const today = utcToBusinessDateString(new Date(), businessTimezone);
      const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
      const mondayOffset = dow === 0 ? -6 : 1 - dow;
      const weekFrom = addDaysToDateString(today, mondayOffset);
      const weekTo = addDaysToDateString(weekFrom, 6);

      const futureFrom = todayStr;
      const futureTo = addDaysToDateString(todayStr, 14);

      const [todayRes, weekRes, upcomingRes] = await Promise.all([
        fetch(`/api/bookings?professionalId=${proId}&date=${todayStr}`),
        fetch(`/api/bookings?professionalId=${proId}&from=${weekFrom}&to=${weekTo}&limit=100`),
        fetch(`/api/bookings?professionalId=${proId}&from=${futureFrom}&to=${futureTo}&limit=50`),
      ]);

      if (todayRes.ok) setTodayBookings(await todayRes.json());
      if (weekRes.ok) setWeekBookings(await weekRes.json());
      if (upcomingRes.ok) {
        const upcoming: BookingFromApi[] = await upcomingRes.json();
        setUpcomingBookings(upcoming);

        // Detect new bookings for notification
        const newOnes = upcoming.filter(
          b => b.status === "PENDING" && !knownBookingIds.current.has(b.id)
        );
        upcoming.forEach(b => knownBookingIds.current.add(b.id));

        if (!initialLoad.current && newOnes.length > 0) {
          const name = newOnes[0].guestName ?? newOnes[0].client?.name ?? "Un cliente";
          const svc = newOnes[0].service.name;
          setNewBookingToast(
            newOnes.length === 1
              ? `Nueva reserva: ${name} — ${svc}`
              : `${newOnes.length} nuevas reservas pendientes`
          );
        }
        initialLoad.current = false;
      }
      await loadMetrics();
    } catch {
      // silently fail
    } finally {
      if (!silent) setLoading(false);
    }
  }, [loadMetrics, todayStr]);

  useEffect(() => {
    if (session?.user?.id) load(session.user.id);
  }, [session?.user?.id, load]);

  // Poll every 30s for new bookings
  useEffect(() => {
    if (!session?.user?.id) return;
    const id = setInterval(() => load(session.user?.id!, true), 30000);
    return () => clearInterval(id);
  }, [session?.user?.id, load]);

  const pendingCount = metrics?.upcoming.pending ?? upcomingBookings.filter((b) => b.status === "PENDING").length;
  const confirmedToday = metrics?.today.confirmed ?? todayBookings.filter((b) => b.status === "CONFIRMED").length;
  const weekConfirmed = metrics?.week.confirmed ?? weekBookings.filter((b) => b.status === "CONFIRMED").length;
  const weekRevenue = metrics?.week.revenueCents ?? weekBookings
    .filter((b) => b.status === "CONFIRMED")
    .reduce((sum, b) => sum + b.service.priceCents, 0);

  const weekCounts = metrics?.week.counts ?? [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const today = utcToBusinessDateString(new Date(), businessTimezone);
    const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
    const monday = addDaysToDateString(today, dow === 0 ? -6 : 1 - dow);
    const dayStr = addDaysToDateString(monday, d);
    return weekBookings.filter((b) => utcToBusinessDateString(new Date(b.startTime), businessTimezone) === dayStr && b.status !== "CANCELLED" && b.status !== "REJECTED").length;
  });

  // Group upcoming by day label
  const upcoming = upcomingBookings
    .filter((b) => b.status !== "CANCELLED" && b.status !== "REJECTED")
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  // Show onboarding wizard if needed
  if (showOnboarding === true) {
    return (
      <OnboardingWizard
        onComplete={() => {
          const businessId = (session?.user as { businessId?: string | null })?.businessId;
          if (businessId) localStorage.setItem(`onboarding_done_${businessId}`, "1");
          setShowOnboarding(false);
          if (session?.user?.id) load(session.user.id);
        }}
      />
    );
  }

  // Still checking onboarding state
  if (showOnboarding === null) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner plan FREE — límite alcanzado */}
      {plan === "FREE" && monthlyCount !== null && monthlyCount >= 10 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100">
            <Crown className="h-5 w-5 text-red-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-red-800">Límite mensual alcanzado</p>
            <p className="text-xs text-red-600 mt-0.5">Llegaste a las 10 reservas del plan gratuito. Tus clientes no pueden reservar hasta el próximo mes o hasta que actualices tu plan.</p>
            <a href="/admin/plans" className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-container px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-90 transition-opacity">
              <Crown className="h-3.5 w-3.5" />
              Actualizar a Pro — sin límites
            </a>
          </div>
        </div>
      )}

      {/* Banner plan FREE — progreso */}
      {plan === "FREE" && monthlyCount !== null && monthlyCount < 10 && (
        <div className="flex items-center gap-4 rounded-2xl border border-primary/20 bg-primary-soft px-5 py-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-sm font-semibold text-primary">
                Plan Free · {monthlyCount}/10 reservas este mes
              </p>
              <a href="/admin/plans" className="flex items-center gap-1 rounded-xl bg-primary-soft0 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-container transition-colors shrink-0 ml-3">
                <Crown className="h-3.5 w-3.5" />
                Actualizar a Pro
              </a>
            </div>
            <div className="h-2 w-full rounded-full bg-primary/20 overflow-hidden">
              <div
                className={cn("h-full rounded-full transition-all", monthlyCount >= 8 ? "bg-primary-soft0" : "bg-primary")}
                style={{ width: `${Math.min((monthlyCount / 10) * 100, 100)}%` }}
              />
            </div>
            {monthlyCount >= 8 && (
              <p className="text-xs text-primary mt-1 font-medium">Te quedan {10 - monthlyCount} reservas este mes.</p>
            )}
          </div>
        </div>
      )}

      {/* New booking toast */}
      {newBookingToast && (
        <NewBookingToast
          message={newBookingToast}
          onClose={() => setNewBookingToast(null)}
        />
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<CalendarDays className="h-6 w-6 text-primary" />}
          label="Turnos hoy"
          value={loading ? "—" : metrics?.today.total ?? todayBookings.length}
          sub={`${confirmedToday} confirmados`}
          accent="bg-primary-soft"
        />
        <StatCard
          icon={<CheckCircle2 className="h-6 w-6 text-green-600" />}
          label="Esta semana"
          value={loading ? "—" : weekConfirmed}
          sub="Confirmados"
          accent="bg-green-100"
        />
        <StatCard
          icon={<TrendingUp className="h-6 w-6 text-blue-600" />}
          label="Ingresos semana"
          value={loading ? "—" : weekRevenue > 0 ? `$${(weekRevenue / 100).toFixed(0)}` : "$0"}
          sub="Confirmados solamente"
          accent="bg-blue-100"
        />
        <StatCard
          icon={<AlertCircle className="h-6 w-6 text-amber-600" />}
          label="Pendientes"
          value={loading ? "—" : pendingCount}
          sub={pendingCount > 0 ? "Requieren acción" : "Sin pendientes"}
          accent="bg-amber-100"
        />
      </div>

      {/* Main content: 2 columns */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">

        {/* Left: Upcoming bookings */}
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
            <div>
              <h2 className="text-sm font-semibold text-text">Próximos turnos</h2>
              <p className="text-xs text-text-muted">Próximos 14 días</p>
            </div>
            {pendingCount > 0 && (
              <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                <AlertCircle className="h-3.5 w-3.5" />
                {pendingCount} pendiente{pendingCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <div className="p-3">
            {loading && (
              <div className="space-y-2 py-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-background animate-pulse" />
                ))}
              </div>
            )}
            {!loading && upcoming.length === 0 && (
              <div className="py-10 text-center px-4">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft">
                  <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none">
                    <rect x="8" y="14" width="48" height="42" rx="6" fill="#FED7AA"/>
                    <rect x="8" y="14" width="48" height="12" rx="6" fill="#FB923C"/>
                    <rect x="20" y="8" width="6" height="12" rx="3" fill="#F97316"/>
                    <rect x="38" y="8" width="6" height="12" rx="3" fill="#F97316"/>
                    <path d="M22 38h20M22 44h12" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round"/>
                    <circle cx="48" cy="48" r="10" fill="#F0FDF4"/>
                    <path d="M44 48l3 3 5-5" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <p className="text-sm font-semibold text-text">Todo al día</p>
                <p className="text-xs text-text-muted mt-1">No hay turnos en los próximos 14 días</p>
              </div>
            )}
            {!loading && upcoming.length > 0 && (
              <div className="space-y-1.5">
                {upcoming.map((b) => (
                  <BookingRow key={b.id} booking={b} timeZone={businessTimezone} onUpdate={() => { if (professionalId) load(professionalId); }} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Today + Week chart */}
        <div className="flex flex-col gap-5">

          {/* Today's schedule */}
          <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
              <div>
                <h2 className="text-sm font-semibold text-text">Agenda de hoy</h2>
                <p className="text-xs text-text-muted">
                  {new Date().toLocaleDateString("es-AR", { timeZone: businessTimezone, weekday: "long", day: "numeric", month: "long" })}
                </p>
              </div>
            </div>
            <div className="p-3">
              {loading && (
                <div className="space-y-2 py-2">
                  {[0, 1].map((i) => <div key={i} className="h-12 rounded-xl bg-background animate-pulse" />)}
                </div>
              )}
              {!loading && todayBookings.length === 0 && (
                <div className="py-6 text-center px-4">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-50">
                    <svg viewBox="0 0 48 48" className="h-7 w-7" fill="none">
                      <circle cx="24" cy="24" r="18" fill="#F1F5F9"/>
                      <path d="M24 14v10l6 4" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M13 37c2-3 6-5 11-5s9 2 11 5" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <p className="text-xs font-medium text-text-muted">Sin turnos hoy</p>
                  <p className="text-[10px] text-text-muted/60 mt-0.5">Disfrutá el día libre ✌️</p>
                </div>
              )}
              {!loading && todayBookings.length > 0 && (
                <div className="space-y-1.5">
                  {todayBookings
                    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                    .map((b) => {
                      const isPast = new Date(b.endTime) < new Date();
                      return (
                        <div
                          key={b.id}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3 py-2.5",
                            isPast ? "opacity-50 bg-background" : "bg-primary-soft"
                          )}
                        >
                          <div className="flex flex-col items-center w-10 shrink-0">
                            <span className="text-[11px] font-bold text-primary leading-none">
                              {formatTime(b.startTime, businessTimezone)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-text truncate">
                              {b.guestName ?? b.client?.name ?? b.client?.email ?? "Cliente"}
                            </p>
                            <p className="text-[11px] text-text-muted truncate">{b.service.name}</p>
                          </div>
                          <StatusPill status={b.status} />
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>

          {/* Weekly chart */}
          <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border-subtle">
              <h2 className="text-sm font-semibold text-text">Esta semana</h2>
              <p className="text-xs text-text-muted">Reservas por día</p>
            </div>
            <div className="px-5 py-4">
              {loading ? (
                <div className="h-24 rounded-xl bg-background animate-pulse" />
              ) : (
                <WeekBar counts={weekCounts} timeZone={businessTimezone} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
