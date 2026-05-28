"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { utcToBusinessDateString } from "@/lib/timezone";
import { ChevronLeft, ChevronRight, Calendar, Check, X, Clock, Briefcase, FileText, Users } from "lucide-react";

type StaffMember = {
  id: string;
  userId: string;
  role: string;
  user: { id: string; name: string | null; email: string | null };
};

type Booking = {
  id: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "REJECTED";
  notes: string | null;
  client: { id: string; name: string | null; email: string | null } | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  staff: { id: string; name: string | null } | null;
  service: { name: string; durationMinutes: number; priceCents: number; currency: string };
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
  REJECTED: "Rechazado",
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700 border-amber-200",
  CONFIRMED: "bg-green-100 text-green-700 border-green-200",
  CANCELLED: "bg-red-100 text-red-500 border-red-200",
  REJECTED: "bg-surface-muted text-text-muted border-border-subtle",
};

const STATUS_DOT: Record<string, string> = {
  PENDING: "bg-amber-400",
  CONFIRMED: "bg-green-500",
  CANCELLED: "bg-red-400",
  REJECTED: "bg-gray-400",
};

// Colors for staff members
const STAFF_COLORS = [
  { bg: "bg-blue-50", border: "border-blue-400", text: "text-blue-800", pill: "bg-blue-100 text-blue-700" },
  { bg: "bg-purple-50", border: "border-purple-400", text: "text-purple-800", pill: "bg-purple-100 text-purple-700" },
  { bg: "bg-orange-50", border: "border-orange-400", text: "text-orange-800", pill: "bg-orange-100 text-orange-700" },
  { bg: "bg-pink-50", border: "border-pink-400", text: "text-pink-800", pill: "bg-pink-100 text-pink-700" },
  { bg: "bg-teal-50", border: "border-teal-400", text: "text-teal-800", pill: "bg-teal-100 text-teal-700" },
];

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function startOfWeek(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date, timeZone: string) {
  return utcToBusinessDateString(a, timeZone) === utcToBusinessDateString(b, timeZone);
}

function formatTime(iso: string, timeZone: string) {
  return new Date(iso).toLocaleTimeString("es-AR", { timeZone, hour: "2-digit", minute: "2-digit" });
}

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7);

type BookingDetailProps = {
  booking: Booking;
  staffColorMap: Map<string, typeof STAFF_COLORS[0]>;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
  updating: boolean;
  timeZone: string;
};

function BookingDetail({ booking, staffColorMap, onClose, onStatusChange, updating, timeZone }: BookingDetailProps) {
  const color = booking.staff ? staffColorMap.get(booking.staff.id) : undefined;
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
          <h3 className="text-sm font-semibold text-text">Detalle de turno</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-surface-muted transition-colors">
            <X className="h-4 w-4 text-text-muted" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium", STATUS_COLORS[booking.status])}>
              <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[booking.status])} />
              {STATUS_LABELS[booking.status]}
            </span>
            {booking.staff && (
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", color?.pill ?? "bg-gray-100 text-gray-600")}>
                <Users className="h-3 w-3" />
                {booking.staff.name ?? "Sin nombre"}
              </span>
            )}
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600 text-xs font-bold">
              {(booking.guestName ?? booking.client?.name ?? booking.client?.email ?? "?")[0].toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-text">
                {booking.guestName ?? booking.client?.name ?? "Sin nombre"}
                {booking.guestName && <span className="ml-1.5 text-[10px] font-semibold bg-amber-100 text-amber-700 rounded-full px-1.5 py-0.5">Invitado</span>}
              </p>
              <p className="text-xs text-text-muted">{booking.guestEmail ?? booking.client?.email}</p>
              {booking.guestPhone && <p className="text-xs text-text-muted">{booking.guestPhone}</p>}
            </div>
          </div>

          <div className="rounded-xl bg-background p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span className="font-medium text-text">{booking.service.name}</span>
              <span>·</span>
              <span>{formatPrice(booking.service.priceCents, booking.service.currency)}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>
                {new Date(booking.startTime).toLocaleDateString("es-AR", { timeZone, weekday: "short", day: "numeric", month: "short" })}
                {" · "}
                {formatTime(booking.startTime, timeZone)} – {formatTime(booking.endTime, timeZone)}
              </span>
            </div>
          </div>

          {booking.notes && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <FileText className="h-3.5 w-3.5 text-amber-600" />
                <span className="text-xs font-medium text-amber-700">Notas</span>
              </div>
              <p className="text-xs text-amber-800">{booking.notes}</p>
            </div>
          )}

          {(booking.status === "PENDING" || booking.status === "CONFIRMED") && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {booking.status === "PENDING" && (
                <button
                  onClick={() => onStatusChange(booking.id, "CONFIRMED")}
                  disabled={updating}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2.5 text-xs font-semibold text-white hover:bg-green-700 transition-colors disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirmar
                </button>
              )}
              <button
                onClick={() => onStatusChange(booking.id, "CANCELLED")}
                disabled={updating}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-60 col-span-1"
              >
                <X className="h-3.5 w-3.5" />
                Cancelar
              </button>
              {booking.status === "PENDING" && (
                <button
                  onClick={() => onStatusChange(booking.id, "REJECTED")}
                  disabled={updating}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-border-subtle py-2.5 text-xs font-medium text-text-muted hover:bg-surface-muted transition-colors disabled:opacity-60"
                >
                  Rechazar
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminCalendarPage() {
  const { data: session } = useSession();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [businessTimezone, setBusinessTimezone] = useState("America/Argentina/Buenos_Aires");
  const [selectedStaffUserId, setSelectedStaffUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [view, setView] = useState<"week" | "day">(() =>
    typeof window !== "undefined" && window.innerWidth < 768 ? "day" : "week"
  );
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [updating, setUpdating] = useState(false);

  // Build a color map: staffUserId → color
  const staffColorMap = new Map<string, typeof STAFF_COLORS[0]>();
  staffList.forEach((s, i) => {
    staffColorMap.set(s.user.id, STAFF_COLORS[i % STAFF_COLORS.length]);
  });

  useEffect(() => {
    fetch("/api/staff").then(r => r.ok ? r.json() : []).then(setStaffList);
    fetch("/api/admin/business")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.timezone) setBusinessTimezone(data.timezone);
      });
  }, []);

  useEffect(() => {
    if (session?.user?.id) loadBookings();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart, session?.user?.id, businessTimezone]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const from = utcToBusinessDateString(weekStart, businessTimezone);
      const to = utcToBusinessDateString(addDays(weekStart, 6), businessTimezone);
      const res = await fetch(`/api/bookings?from=${from}&to=${to}&limit=200`);
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: status as Booking["status"] } : b));
      if (selectedBooking?.id === id) setSelectedBooking(b => b ? { ...b, status: status as Booking["status"] } : b);
    } finally {
      setUpdating(false);
    }
  };

  // Filter bookings by selected staff
  const filteredBookings = selectedStaffUserId
    ? bookings.filter(b => b.staff?.id === selectedStaffUserId)
    : bookings;

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = new Date();

  const prevWeek = () => setWeekStart(d => addDays(d, -7));
  const nextWeek = () => setWeekStart(d => addDays(d, 7));
  const goToday = () => { setWeekStart(startOfWeek(new Date())); setSelectedDay(new Date()); };

  const bookingsForDay = (day: Date) => filteredBookings.filter(b => isSameDay(new Date(b.startTime), day, businessTimezone));

  const HOUR_PX = 60;
  const getTopPx = (iso: string) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: businessTimezone,
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(new Date(iso));
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    return (hour - 7) * HOUR_PX + (minute / 60) * HOUR_PX;
  };
  const getHeightPx = (startIso: string, endIso: string) => {
    const mins = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000;
    return Math.max((mins / 60) * HOUR_PX, 24);
  };

  const activeDayBookings = view === "day" ? bookingsForDay(selectedDay) : [];
  const MONTH_YEAR = weekStart.toLocaleDateString("es-AR", { timeZone: businessTimezone, month: "long", year: "numeric" });

  const getBookingColor = (b: Booking) => {
    if (b.status === "CANCELLED") return "bg-red-50 border-red-500 text-red-800";
    if (b.status === "REJECTED") return "bg-gray-50 border-gray-300 text-gray-500";
    if (b.status === "PENDING") return "bg-amber-50 border-amber-400 text-amber-800";
    if (b.staff) {
      const color = staffColorMap.get(b.staff.id);
      if (color) return `${color.bg} ${color.border} ${color.text}`;
    }
    if (b.status === "CONFIRMED") return "bg-green-50 border-green-500 text-green-800";
    return "bg-gray-50 border-gray-300 text-gray-500";
  };

  const getBookingAccentColor = (b: Booking, staffColor?: typeof STAFF_COLORS[0]) => {
    if (b.status === "CANCELLED") return "bg-red-500";
    if (b.status === "REJECTED") return "bg-gray-400";
    if (b.status === "PENDING") return "bg-amber-400";
    return staffColor ? staffColor.border.replace("border-", "bg-") : STATUS_DOT[b.status];
  };

  const getDayBookingCardColor = (b: Booking) => {
    if (b.status === "CANCELLED") return "border-red-200 bg-red-50 hover:border-red-300 hover:bg-red-100/60";
    if (b.status === "REJECTED") return "border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100/60";
    return "border-border-subtle bg-background hover:border-primary/30 hover:bg-primary-soft/10";
  };

  const showStaffSelector = staffList.length >= 2;

  return (
    <div className="space-y-4 h-[calc(100vh-7rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold text-text">Calendario</h1>
          <p className="text-sm text-text-muted capitalize">{MONTH_YEAR}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-surface border border-border-subtle overflow-hidden">
            <button
              onClick={() => setView("day")}
              className={cn("px-4 py-2 text-xs font-medium transition-colors", view === "day" ? "bg-primary text-white" : "text-text-muted hover:text-text")}
            >
              Día
            </button>
            <button
              onClick={() => setView("week")}
              className={cn("hidden sm:block px-4 py-2 text-xs font-medium transition-colors", view === "week" ? "bg-primary text-white" : "text-text-muted hover:text-text")}
            >
              Semana
            </button>
          </div>
          <button onClick={goToday} className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-text-muted hover:text-text hover:bg-surface-muted transition-colors">
            Hoy
          </button>
          <div className="flex items-center gap-1">
            <button onClick={prevWeek} className="rounded-lg p-2 hover:bg-surface transition-colors">
              <ChevronLeft className="h-4 w-4 text-text-muted" />
            </button>
            <button onClick={nextWeek} className="rounded-lg p-2 hover:bg-surface transition-colors">
              <ChevronRight className="h-4 w-4 text-text-muted" />
            </button>
          </div>
        </div>
      </div>

      {/* Staff selector */}
      {showStaffSelector && (
        <div className="flex gap-2 flex-wrap shrink-0">
          <button
            onClick={() => setSelectedStaffUserId(null)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors",
              selectedStaffUserId === null
                ? "bg-text text-white border-text"
                : "bg-surface border-border-subtle text-text-muted hover:text-text"
            )}
          >
            <Users className="h-3 w-3" />
            Todos
          </button>
          {staffList.map((s, i) => {
            const color = STAFF_COLORS[i % STAFF_COLORS.length];
            const isSelected = selectedStaffUserId === s.user.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedStaffUserId(isSelected ? null : s.user.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors",
                  isSelected ? `${color.bg} ${color.border} ${color.text}` : "bg-surface border-border-subtle text-text-muted hover:text-text"
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", isSelected ? color.border.replace("border-", "bg-") : "bg-gray-300")} />
                {s.user.name ?? s.user.email ?? "Staff"}
                {isSelected && (
                  <span className="ml-1 rounded-full bg-black/10 px-1.5 py-0.5 text-[10px]">
                    {bookings.filter(b => b.staff?.id === s.user.id).length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {loading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}

      {/* Week view */}
      {!loading && view === "week" && (
        <div className="flex-1 rounded-2xl bg-surface shadow-card overflow-hidden flex flex-col">
          <div className="flex border-b border-border-subtle shrink-0 bg-surface">
            <div className="w-[52px] shrink-0" />
            {days.map(day => {
              const isToday = isSameDay(day, today, businessTimezone);
              const dayBookings = bookingsForDay(day);
              return (
                <div
                  key={day.toISOString()}
                  className={cn("flex-1 border-l border-border-subtle px-1 py-3 text-center cursor-pointer transition-colors", isToday ? "bg-primary-soft" : "hover:bg-background")}
                  onClick={() => { setSelectedDay(day); setView("day"); }}
                >
                  <p className={cn("text-[10px] font-semibold uppercase tracking-wide", isToday ? "text-primary" : "text-text-muted")}>
                    {day.toLocaleDateString("es-AR", { timeZone: businessTimezone, weekday: "short" })}
                  </p>
                  <div className={cn("mx-auto mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold", isToday ? "bg-primary text-white" : "text-text")}>
                    {day.toLocaleDateString("es-AR", { timeZone: businessTimezone, day: "numeric" })}
                  </div>
                  {dayBookings.length > 0 && (
                    <div className="mt-1 flex justify-center">
                      <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-semibold", isToday ? "bg-primary/20 text-primary" : "bg-background text-text-muted")}>
                        {dayBookings.length}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="flex">
              <div className="w-[52px] shrink-0">
                {HOURS.map(hour => (
                  <div key={hour} className="border-b border-border-subtle/60 flex items-start justify-end pr-2 pt-1.5" style={{ minHeight: "60px" }}>
                    <span className="text-[10px] font-medium text-text-muted">{hour}:00</span>
                  </div>
                ))}
              </div>

              {days.map((day) => {
                const isToday = isSameDay(day, today, businessTimezone);
                const dayBookings = bookingsForDay(day);
                const totalHeight = HOURS.length * HOUR_PX;
                return (
                  <div
                    key={day.toISOString()}
                    className={cn("flex-1 border-l border-border-subtle/60 relative", isToday && "bg-primary-soft/20")}
                    style={{ minHeight: `${totalHeight}px` }}
                  >
                    {HOURS.map(hour => (
                      <div key={hour} className="border-b border-border-subtle/60" style={{ height: "60px" }} />
                    ))}
                    {dayBookings.map(b => {
                      const top = getTopPx(b.startTime);
                      const height = getHeightPx(b.startTime, b.endTime);
                      return (
                        <div
                          key={b.id}
                          onClick={() => setSelectedBooking(b)}
                          className={cn(
                            "absolute inset-x-1 rounded-lg px-2 py-1 text-[10px] font-medium cursor-pointer hover:opacity-80 transition-opacity border-l-2 overflow-hidden z-10 shadow-sm",
                            getBookingColor(b)
                          )}
                          style={{ top: `${top}px`, height: `${height}px` }}
                        >
                          <p className="truncate font-semibold leading-tight">{b.guestName ?? b.client?.name ?? b.client?.email ?? "Invitado"}</p>
                          <p className="truncate opacity-70 leading-tight">{b.service.name}</p>
                          {!selectedStaffUserId && b.staff && (
                            <p className="truncate opacity-60 leading-tight">{b.staff.name}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Day view */}
      {!loading && view === "day" && (
        <div className="flex-1 rounded-2xl bg-surface shadow-card overflow-hidden flex flex-col">
          <div className="border-b border-border-subtle shrink-0 px-3 py-3">
            <div className="overflow-x-auto">
              <div className="flex gap-1 pb-0.5" style={{ minWidth: "max-content" }}>
                {days.map(day => (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDay(day)}
                    className={cn(
                      "flex flex-col items-center rounded-xl px-3 py-2 transition-colors min-w-[44px]",
                      isSameDay(day, selectedDay, businessTimezone) ? "bg-primary text-white" : isSameDay(day, today, businessTimezone) ? "bg-primary-soft text-primary" : "hover:bg-surface-muted text-text-muted"
                    )}
                  >
                    <span className="text-[10px] font-medium uppercase">{day.toLocaleDateString("es-AR", { timeZone: businessTimezone, weekday: "short" })}</span>
                    <span className="text-sm font-bold">{day.toLocaleDateString("es-AR", { timeZone: businessTimezone, day: "numeric" })}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {activeDayBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Calendar className="h-10 w-10 text-text-muted mb-3" />
                <p className="text-sm font-medium text-text">Sin turnos</p>
                <p className="text-xs text-text-muted mt-1">
                  {selectedDay.toLocaleDateString("es-AR", { timeZone: businessTimezone, weekday: "long", day: "numeric", month: "long" })}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-text-muted">
                  {selectedDay.toLocaleDateString("es-AR", { timeZone: businessTimezone, weekday: "long", day: "numeric", month: "long" })} · {activeDayBookings.length} turno{activeDayBookings.length !== 1 ? "s" : ""}
                </p>
                {activeDayBookings
                  .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                  .map(b => {
                    const staffColor = b.staff ? staffColorMap.get(b.staff.id) : undefined;
                    return (
                      <div
                        key={b.id}
                        onClick={() => setSelectedBooking(b)}
                        className={cn(
                          "flex items-center gap-4 rounded-2xl border px-4 py-3.5 cursor-pointer transition-colors",
                          getDayBookingCardColor(b)
                        )}
                      >
                        <div className="shrink-0 text-center w-14">
                          <p className="text-sm font-bold text-text">{formatTime(b.startTime, businessTimezone)}</p>
                          <p className="text-[10px] text-text-muted">{formatTime(b.endTime, businessTimezone)}</p>
                        </div>
                        <div className={cn("w-1 rounded-full self-stretch", getBookingAccentColor(b, staffColor))} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-text truncate">{b.guestName ?? b.client?.name ?? "Sin nombre"}</p>
                            <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium", STATUS_COLORS[b.status])}>
                              {STATUS_LABELS[b.status]}
                            </span>
                          </div>
                          <p className="text-xs text-text-muted truncate mt-0.5">{b.service.name} · {b.service.durationMinutes} min</p>
                          {!selectedStaffUserId && b.staff && (
                            <span className={cn("inline-flex items-center gap-1 mt-1 rounded-full px-2 py-0.5 text-[10px] font-medium", staffColor?.pill ?? "bg-gray-100 text-gray-600")}>
                              <Users className="h-2.5 w-2.5" />
                              {b.staff.name}
                            </span>
                          )}
                        </div>
                        <div className="shrink-0">
                          <p className="text-xs font-semibold text-green-600">{formatPrice(b.service.priceCents, b.service.currency)}</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          staffColorMap={staffColorMap}
          onClose={() => setSelectedBooking(null)}
          onStatusChange={handleStatusChange}
          updating={updating}
          timeZone={businessTimezone}
        />
      )}
    </div>
  );
}
