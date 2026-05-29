"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { addDaysToDateString, utcToBusinessDateString } from "@/lib/timezone";
import { TrendingUp, DollarSign, Calendar, CheckCircle2, XCircle, Clock, Briefcase, Users, Crown } from "lucide-react";

type Booking = {
  id: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "REJECTED";
  client: { id: string; name: string | null; email: string | null } | null;
  guestName: string | null;
  guestEmail: string | null;
  service: { id: string; name: string; durationMinutes: number; priceCents: number; currency: string };
};

const MONTH_NAMES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function formatPrice(cents: number, currency = "ARS") {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function getHourInTimeZone(date: Date, timeZone: string) {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      hour: "2-digit",
    }).format(date)
  );
}

function BarChart({ data, max, color }: { data: { label: string; value: number; highlight?: boolean }[]; max: number; color: string }) {
  return (
    <div className="flex items-end gap-2 h-36">
      {data.map(item => {
        const pct = max > 0 ? (item.value / max) * 100 : 0;
        return (
          <div key={item.label} className="flex flex-1 flex-col items-center gap-1 min-w-0">
            <span className="text-[10px] font-medium text-text-muted leading-none">{item.value > 0 ? item.value : ""}</span>
            <div className="w-full flex flex-col justify-end" style={{ height: "80px" }}>
              <div
                className={cn("w-full rounded-t-md transition-all duration-500", item.highlight ? "bg-primary" : color)}
                style={{ height: `${Math.max(pct * 0.8, item.value > 0 ? 4 : 2)}px` }}
              />
            </div>
            <span className={cn("text-[10px] leading-none truncate w-full text-center", item.highlight ? "text-primary font-bold" : "text-text-muted")}>
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function StatCard({ icon, label, value, sub, accent }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; accent: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3 shadow-card flex gap-3 items-start min-w-0 sm:p-4">
      <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl", accent)}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold text-text leading-tight break-words sm:text-2xl">{value}</p>
        <p className="text-xs font-medium text-text leading-snug break-words sm:text-sm">{label}</p>
        {sub && <p className="text-[11px] text-text-muted mt-0.5 leading-snug break-words">{sub}</p>}
      </div>
    </div>
  );
}

type RangePeriod = "1m" | "3m" | "6m" | "12m";

export default function AdminReportsPage() {
  const { data: session } = useSession();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangePeriod>("6m");
  const [plan, setPlan] = useState<string | null>(null);
  const [businessTimezone, setBusinessTimezone] = useState("America/Argentina/Buenos_Aires");

  useEffect(() => {
    fetch("/api/admin/business")
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) return;
        setPlan(d.plan);
        if (d.timezone) setBusinessTimezone(d.timezone);
      });
  }, []);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const load = async () => {
      setLoading(true);
      try {
        const toStr = utcToBusinessDateString(new Date(), businessTimezone);
        const fromYear = Number(toStr.slice(0, 4)) - 1;
        const fromStr = `${fromYear}${toStr.slice(4)}`;
        const res = await fetch(`/api/bookings?professionalId=${userId}&from=${fromStr}&to=${toStr}&limit=500`);
        if (res.ok) setBookings(await res.json());
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [session?.user?.id, businessTimezone]);

  // Filter by range
  const rangeMonths = range === "1m" ? 1 : range === "3m" ? 3 : range === "6m" ? 6 : 12;
  const today = utcToBusinessDateString(new Date(), businessTimezone);
  const cutoff = addDaysToDateString(today, -31 * rangeMonths);

  const filtered = bookings.filter(b => utcToBusinessDateString(new Date(b.startTime), businessTimezone) >= cutoff);
  const confirmed = filtered.filter(b => b.status === "CONFIRMED");
  const cancelled = filtered.filter(b => b.status === "CANCELLED" || b.status === "REJECTED");
  const pending = filtered.filter(b => b.status === "PENDING");

  const totalRevenue = confirmed.reduce((s, b) => s + b.service.priceCents, 0);
  const currency = bookings[0]?.service.currency ?? "ARS";

  // Unique clients
  const uniqueClients = new Set(filtered.map(b => b.client?.id ?? `guest-${b.guestEmail}`)).size;

  // Monthly revenue & bookings
  const months: { label: string; month: number; year: number }[] = [];
  for (let i = rangeMonths - 1; i >= 0; i--) {
    const currentYear = Number(today.slice(0, 4));
    const currentMonth = Number(today.slice(5, 7)) - 1;
    const monthIndex = currentMonth - i;
    const year = currentYear + Math.floor(monthIndex / 12);
    const month = ((monthIndex % 12) + 12) % 12;
    months.push({ label: MONTH_NAMES[month], month, year });
  }

  const nowParts = { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 };
  const monthlyRevenue = months.map(m => {
    const rev = confirmed
      .filter(b => {
        const date = utcToBusinessDateString(new Date(b.startTime), businessTimezone);
        return Number(date.slice(5, 7)) - 1 === m.month && Number(date.slice(0, 4)) === m.year;
      })
      .reduce((s, b) => s + b.service.priceCents / 100, 0);
    return { label: m.label, value: Math.round(rev), highlight: m.month === nowParts.month && m.year === nowParts.year };
  });

  const monthlyCount = months.map(m => {
    const count = filtered.filter(b => {
      const date = utcToBusinessDateString(new Date(b.startTime), businessTimezone);
      return Number(date.slice(5, 7)) - 1 === m.month && Number(date.slice(0, 4)) === m.year && b.status !== "CANCELLED" && b.status !== "REJECTED";
    }).length;
    return { label: m.label, value: count, highlight: m.month === nowParts.month && m.year === nowParts.year };
  });

  // Top services
  const serviceMap: Record<string, { name: string; count: number; revenueCents: number }> = {};
  confirmed.forEach(b => {
    if (!serviceMap[b.service.id]) serviceMap[b.service.id] = { name: b.service.name, count: 0, revenueCents: 0 };
    serviceMap[b.service.id].count++;
    serviceMap[b.service.id].revenueCents += b.service.priceCents;
  });
  const topServices = Object.values(serviceMap).sort((a, b) => b.count - a.count).slice(0, 5);

  // Peak weekdays
  const weekdayCounts = [0, 1, 2, 3, 4, 5, 6].map(d => ({
    label: WEEKDAYS[d],
    value: confirmed.filter(b => new Date(`${utcToBusinessDateString(new Date(b.startTime), businessTimezone)}T12:00:00Z`).getUTCDay() === d).length,
    highlight: false,
  }));

  // Peak hours
  const hourCounts = Array.from({ length: 13 }, (_, i) => {
    const h = i + 7;
    return {
      label: `${h}h`,
      value: confirmed.filter(b => getHourInTimeZone(new Date(b.startTime), businessTimezone) === h).length,
      highlight: false,
    };
  });

  const maxRev = Math.max(...monthlyRevenue.map(m => m.value), 1);
  const maxCount = Math.max(...monthlyCount.map(m => m.value), 1);
  const maxWeekday = Math.max(...weekdayCounts.map(w => w.value), 1);
  const maxHour = Math.max(...hourCounts.map(h => h.value), 1);

  const completionRate = filtered.length > 0 ? Math.round((confirmed.length / filtered.length) * 100) : 0;
  const cancellationRate = filtered.length > 0 ? Math.round((cancelled.length / filtered.length) * 100) : 0;

  // Paywall para plan FREE
  if (plan === "FREE") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary mb-5">
          <Crown className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-text mb-2">Reportes disponibles en el plan Pro</h2>
        <p className="text-sm text-text-muted max-w-sm mb-6">
          Accedé a reportes de ingresos, turnos, clientes y horarios pico actualizando tu plan.
        </p>
        <a
          href="/admin/plans"
          className="inline-flex items-center gap-2 rounded-xl bg-primary-soft0 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-container transition-colors"
        >
          <Crown className="h-4 w-4" />
          Ver plan Pro
        </a>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded-xl bg-surface animate-pulse" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0,1,2,3].map(i => <div key={i} className="h-28 rounded-2xl bg-surface animate-pulse shadow-card" />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {[0,1,2,3].map(i => <div key={i} className="h-56 rounded-2xl bg-surface animate-pulse shadow-card" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-text">Reportes</h1>
          <p className="text-sm text-text-muted">Análisis de rendimiento de tu negocio</p>
        </div>
        {/* Range selector */}
        <div className="grid w-full grid-cols-4 self-start rounded-xl bg-surface border border-border-subtle overflow-hidden sm:w-auto sm:self-auto">
          {(["1m", "3m", "6m", "12m"] as RangePeriod[]).map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                "px-2 py-2 text-xs font-medium transition-colors sm:px-4",
                range === r ? "bg-primary text-white" : "text-text-muted hover:text-text"
              )}
            >
              {r === "1m" ? "1 mes" : r === "3m" ? "3 meses" : r === "6m" ? "6 meses" : "12 meses"}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<DollarSign className="h-5 w-5 text-green-600" />}
          label="Ingresos totales"
          value={formatPrice(totalRevenue, currency)}
          sub={`${confirmed.length} turnos confirmados`}
          accent="bg-green-100"
        />
        <StatCard
          icon={<Calendar className="h-5 w-5 text-primary" />}
          label="Turnos totales"
          value={filtered.length}
          sub={`${pending.length} pendientes`}
          accent="bg-primary-soft"
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5 text-blue-600" />}
          label="Tasa de conversión"
          value={`${completionRate}%`}
          sub="Confirmados / total"
          accent="bg-blue-100"
        />
        <StatCard
          icon={<Users className="h-5 w-5 text-purple-600" />}
          label="Clientes únicos"
          value={uniqueClients}
          sub={`Cancelación: ${cancellationRate}%`}
          accent="bg-purple-100"
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-5 lg:grid-cols-2">

        {/* Revenue by month */}
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
            <TrendingUp className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-sm font-semibold text-text">Ingresos por mes</h2>
              <p className="text-xs text-text-muted">Solo turnos confirmados</p>
            </div>
          </div>
          <div className="px-5 py-4">
            {confirmed.length === 0 ? (
              <div className="h-36 flex items-center justify-center">
                <p className="text-sm text-text-muted">Sin datos en el período</p>
              </div>
            ) : (
              <BarChart data={monthlyRevenue} max={maxRev} color="bg-green-200" />
            )}
          </div>
        </div>

        {/* Bookings by month */}
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
            <Calendar className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-sm font-semibold text-text">Turnos por mes</h2>
              <p className="text-xs text-text-muted">Pendientes y confirmados</p>
            </div>
          </div>
          <div className="px-5 py-4">
            {filtered.length === 0 ? (
              <div className="h-36 flex items-center justify-center">
                <p className="text-sm text-text-muted">Sin datos en el período</p>
              </div>
            ) : (
              <BarChart data={monthlyCount} max={maxCount} color="bg-primary-soft" />
            )}
          </div>
        </div>

        {/* Top services */}
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
            <Briefcase className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-text">Servicios más reservados</h2>
          </div>
          {topServices.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-text-muted">Sin datos en el período</p>
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {topServices.map((svc, i) => {
                const maxSvc = topServices[0].count;
                return (
                  <div key={svc.name} className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                    <span className="text-lg font-bold text-text-muted w-5 shrink-0 text-center">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text truncate">{svc.name}</p>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${(svc.count / maxSvc) * 100}%` }}
                        />
                      </div>
                    </div>
                    <div className="shrink-0 max-w-[42%] text-right sm:max-w-none">
                      <p className="text-sm font-bold text-text">{svc.count}</p>
                      <p className="text-xs text-green-600 break-words leading-tight">{formatPrice(svc.revenueCents, currency)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Peak times */}
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
            <Clock className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-sm font-semibold text-text">Horarios pico</h2>
              <p className="text-xs text-text-muted">Turnos confirmados por hora</p>
            </div>
          </div>
          <div className="px-5 py-4 space-y-5">
            <div>
              <p className="text-xs font-medium text-text-muted mb-2">Por día de la semana</p>
              <BarChart data={weekdayCounts} max={maxWeekday} color="bg-blue-200" />
            </div>
          </div>
        </div>
      </div>

      {/* Status breakdown */}
      <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-text">Estado de reservas</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 p-4 min-[420px]:grid-cols-2 sm:grid-cols-4 sm:gap-4 sm:p-5">
          {[
            { label: "Confirmados", count: confirmed.length, color: "bg-green-100 text-green-700", dot: "bg-green-500" },
            { label: "Pendientes", count: pending.length, color: "bg-amber-100 text-amber-700", dot: "bg-amber-400" },
            { label: "Cancelados", count: cancelled.filter(b => b.status === "CANCELLED").length, color: "bg-red-100 text-red-600", dot: "bg-red-400" },
            { label: "Rechazados", count: cancelled.filter(b => b.status === "REJECTED").length, color: "bg-gray-100 text-gray-500", dot: "bg-gray-400" },
          ].map(item => (
            <div key={item.label} className={cn("rounded-xl p-3 text-center min-w-0 sm:p-4", item.color)}>
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <span className={cn("h-2 w-2 rounded-full", item.dot)} />
                <p className="text-xs font-medium leading-tight break-words">{item.label}</p>
              </div>
              <p className="text-2xl font-bold sm:text-3xl">{item.count}</p>
              <p className="text-xs mt-1 opacity-75">
                {filtered.length > 0 ? `${Math.round((item.count / filtered.length) * 100)}%` : "—"}
              </p>
            </div>
          ))}
        </div>
        {/* Progress bar */}
        {filtered.length > 0 && (
          <div className="px-5 pb-5">
            <div className="h-3 w-full rounded-full overflow-hidden flex gap-0.5">
              {[
                { count: confirmed.length, color: "bg-green-500" },
                { count: pending.length, color: "bg-amber-400" },
                { count: cancelled.filter(b => b.status === "CANCELLED").length, color: "bg-red-400" },
                { count: cancelled.filter(b => b.status === "REJECTED").length, color: "bg-gray-400" },
              ].map((item, i) => item.count > 0 && (
                <div
                  key={i}
                  className={cn("h-full transition-all duration-500", item.color)}
                  style={{ width: `${(item.count / filtered.length) * 100}%` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
