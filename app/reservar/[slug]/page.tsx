"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useSession, signIn } from "next-auth/react";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { addDaysToDateString, localDateTimeToUtc, utcToBusinessDateString } from "@/lib/timezone";
import { BusinessReviews } from "@/components/booking/BusinessReviews";
import { Clock, CheckCircle2, ChevronRight, Calendar, ArrowLeft, Building2, MapPin, Phone, Sparkles, Shield, Crown, LogIn, Mail, Lock, UserPlus, Star, ImageIcon, Users, Scissors, X } from "lucide-react";

// ── Tipos ──────────────────────────────────────────────────────────────────────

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
  timezone: string;
  staff: { id: string; role: string; user: { id: string; name: string | null; image: string | null } }[];
  images: { id: string; url: string }[];
  reviewSummary?: { average: number; total: number };
};

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  currency: string;
};

type TimeSlot = { start: string; end: string; available: boolean };
type DaySlots = { date: string; slots: TimeSlot[] };
type StaffOption = { businessStaffId: string; userId: string; name: string; image?: string | null };

type Step = "service" | "staff" | "datetime" | "confirm" | "success";

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  if (h === 0) return `12:${m.toString().padStart(2, "0")} AM`;
  if (h === 12) return `12:${m.toString().padStart(2, "0")} PM`;
  if (h > 12) return `${h - 12}:${m.toString().padStart(2, "0")} PM`;
  return `${h}:${m.toString().padStart(2, "0")} AM`;
}

function dateStringToNoonUtc(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function formatDate(dateStr: string) {
  return dateStringToNoonUtc(dateStr).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function buildGoogleCalendarUrl(params: {
  title: string;
  date: string;       // "YYYY-MM-DD"
  time: string;       // "HH:MM"
  durationMinutes: number;
  timeZone?: string | null;
  details?: string;
  location?: string;
}) {
  const start = localDateTimeToUtc(params.date, params.time, params.timeZone);
  const end = new Date(start.getTime() + params.durationMinutes * 60000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: params.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    ...(params.details ? { details: params.details } : {}),
    ...(params.location ? { location: params.location } : {}),
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

type CalendarDay = { iso: string; dayNum: string; dayName: string; monthShort: string };

function getNextDays(n: number, timeZone?: string | null): CalendarDay[] {
  const days: CalendarDay[] = [];
  const today = utcToBusinessDateString(new Date(), timeZone);
  for (let i = 0; i < n; i++) {
    const iso = addDaysToDateString(today, i);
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

function initials(name?: string | null) {
  return (name ?? "?")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";
}

function StaffAvatar({ name, image, fallbackImage, size = "md" }: { name?: string | null; image?: string | null; fallbackImage?: string | null; size?: "sm" | "md" | "lg" }) {
  const sizeClass = size === "lg" ? "h-20 w-20 text-lg" : size === "sm" ? "h-10 w-10 text-xs" : "h-12 w-12 text-sm";
  const displayImage = image || fallbackImage;
  return (
    <div className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-950 text-white font-black ring-1 ring-black/10", sizeClass)}>
      {displayImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={displayImage} alt={name ?? "Profesional"} className="h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </div>
  );
}

function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-xl font-black text-neutral-950">{title}</h2>
      {action}
    </div>
  );
}

function PublicGallery({ business }: { business: Business }) {
  const gallery = business.images ?? [];
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  function openGallery(index: number) {
    setSelectedImageIndex(index);
    setGalleryOpen(true);
  }

  if (gallery.length === 0) {
    return (
      <div className="grid min-h-[280px] place-items-center rounded-xl border border-neutral-200 bg-neutral-100">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-neutral-400 shadow-sm">
            <ImageIcon className="h-7 w-7" />
          </div>
          <p className="text-sm font-bold text-neutral-700">Galería pendiente</p>
          <p className="mt-1 text-xs text-neutral-500">Subí fotos desde Configuración para destacar el negocio.</p>
        </div>
      </div>
    );
  }

  const [main, second, third] = gallery;
  return (
    <>
      <section className="grid gap-3 md:grid-cols-[minmax(0,1.85fr)_minmax(260px,0.95fr)]">
        <button
          type="button"
          onClick={() => openGallery(0)}
          className="group h-[260px] overflow-hidden rounded-xl bg-neutral-100 text-left md:h-[420px]"
          aria-label={`Ver fotos de ${business.name}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={main.url} alt={business.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
        </button>
        <div className="grid h-[260px] grid-cols-2 gap-3 md:h-[420px] md:grid-cols-1">
          {[second, third].map((image, index) => (
            <button
              key={image?.id ?? index}
              type="button"
              onClick={() => image && openGallery(index + 1)}
              disabled={!image}
              className="group relative overflow-hidden rounded-xl bg-neutral-100 text-left disabled:cursor-default"
              aria-label={image ? `Ver foto ${index + 2} de ${business.name}` : "Foto no disponible"}
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image.url} alt={business.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              ) : (
                <div className="grid h-full place-items-center text-neutral-300">
                  <ImageIcon className="h-8 w-8" />
                </div>
              )}
              {index === 1 && gallery.length > 3 && (
                <span className="absolute bottom-4 right-4 rounded-full bg-white/95 px-4 py-2 text-xs font-black text-neutral-900 shadow-lg transition-transform group-hover:scale-105">
                  Ver {gallery.length} fotos
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 p-4 text-white md:p-6" role="dialog" aria-modal="true" aria-label={`Fotos de ${business.name}`}>
          <div className="mx-auto flex h-full max-w-6xl flex-col">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase text-white/60">Galería</p>
                <p className="text-lg font-black">{business.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                aria-label="Cerrar galería"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden rounded-xl bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={gallery[selectedImageIndex]?.url ?? main.url} alt={`${business.name} foto ${selectedImageIndex + 1}`} className="h-full w-full object-contain" />
            </div>

            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {gallery.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  className={cn(
                    "h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-white/10 transition",
                    selectedImageIndex === index ? "border-white" : "border-transparent opacity-60 hover:opacity-100"
                  )}
                  aria-label={`Mostrar foto ${index + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt={`${business.name} miniatura ${index + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Componente principal ───────────────────────────────────────────────────────

export default function PublicBookingPage({ params }: { params: { slug: string } }) {
  const { data: session, update: updateSession } = useSession();
  const slug = params.slug;

  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [slotsByDay, setSlotsByDay] = useState<DaySlots | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<"not_found" | "inactive" | "error" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [planLimitReached, setPlanLimitReached] = useState(false);

  // Modo de confirmación cuando no hay sesión
  const [confirmMode, setConfirmMode] = useState<"guest" | "login">("guest");

  // Formulario de invitado
  const [guestFirstName, setGuestFirstName] = useState("");
  const [guestLastName, setGuestLastName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  // Auth inline (login/registro)
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  async function handleInlineLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await signIn("credentials", { email: authEmail, password: authPassword, redirect: false });
      if (res?.error) {
        const check = await fetch("/api/auth/check-verified", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: authEmail }),
        });
        const data = await check.json();
        setAuthError(data.unverified ? "Verificá tu email antes de ingresar." : "Email o contraseña incorrectos.");
        setAuthLoading(false);
        return;
      }
      await updateSession();
    } catch {
      setAuthError("Error al iniciar sesión. Intentá de nuevo.");
      setAuthLoading(false);
    }
  }

  async function handleInlineRegister(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (authPassword !== authConfirmPassword) {
      setAuthError("Las contraseñas no coinciden.");
      return;
    }
    if (authPassword.length < 8) {
      setAuthError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: authName, email: authEmail, password: authPassword, role: "USER" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "Error al registrar.");
        setAuthLoading(false);
        return;
      }
      // Auto-login after register
      const loginRes = await signIn("credentials", { email: authEmail, password: authPassword, redirect: false });
      if (loginRes?.error) {
        setAuthError("Cuenta creada. Verificá tu email para ingresar.");
        setAuthLoading(false);
        return;
      }
      await updateSession();
    } catch {
      setAuthError("Error de conexión. Intentá de nuevo.");
      setAuthLoading(false);
    }
  }

  const [step, setStep] = useState<Step>("service");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<StaffOption | null>(null); // null = cualquiera
  const [selectedDate, setSelectedDate] = useState(() => utcToBusinessDateString(new Date()));
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Guardar selección en sessionStorage para sobrevivir redirect de OAuth
  useEffect(() => {
    if (!selectedService || step === "success") return;
    try {
      sessionStorage.setItem(`booking_draft_${slug}`, JSON.stringify({
        step, selectedService, selectedStaff, selectedDate, selectedTime,
      }));
    } catch {}
  }, [step, selectedService, selectedStaff, selectedDate, selectedTime, slug]);

  // Restaurar selección al volver del redirect
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(`booking_draft_${slug}`);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.selectedService) setSelectedService(saved.selectedService);
      if (saved.selectedStaff) setSelectedStaff(saved.selectedStaff);
      if (saved.selectedDate) setSelectedDate(saved.selectedDate);
      if (saved.selectedTime) setSelectedTime(saved.selectedTime);
      if (saved.step) setStep(saved.step);
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clientId = (session?.user as { id?: string })?.id ?? null;
  const clientEmail = session?.user?.email ?? null;
  const calendarDays = getNextDays(30, business?.timezone);
  const availableSlots = slotsByDay?.slots.filter((s) => s.available) ?? [];

  // Mostrar paso de selección de profesional solo si hay 2+ miembros
  const showStaffStep = (business?.staff.length ?? 0) >= 2;

  // Steps dinámicos
  const stepKeys = showStaffStep
    ? (["service", "staff", "datetime", "confirm"] as Step[])
    : (["service", "datetime", "confirm"] as Step[]);
  const stepLabels = showStaffStep
    ? ["Servicio", "Profesional", "Fecha y hora", "Confirmar"]
    : ["Servicio", "Fecha y hora", "Confirmar"];
  const reviewAverage = business?.reviewSummary?.average ?? 0;
  const reviewTotal = business?.reviewSummary?.total ?? 0;

  // Cargar negocio y servicios
  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [bizRes, svcRes] = await Promise.all([
          fetch(`/api/businesses/${slug}`),
          fetch(`/api/services?slug=${slug}`),
        ]);

        if (!bizRes.ok) {
          const d = await bizRes.json();
          setError(d.error ?? "Negocio no disponible");
          setErrorType(bizRes.status === 404 ? "not_found" : bizRes.status === 403 ? "inactive" : "error");
          return;
        }

        const [biz, svcs] = await Promise.all([bizRes.json(), svcRes.json()]);
        setBusiness(biz);
        setServices(Array.isArray(svcs) ? svcs : []);
      } catch {
        setError("Error al cargar el negocio");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  // Cargar slots al cambiar fecha, servicio o staff seleccionado
  useEffect(() => {
    if (!business || !selectedService || !selectedDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSlotsByDay(null);
    const staffParam = selectedStaff ? `&staffUserId=${selectedStaff.userId}` : "";
    fetch(`/api/availability?businessId=${business.id}&serviceId=${selectedService.id}&from=${selectedDate}&to=${selectedDate}${staffParam}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((days: DaySlots[]) => {
        if (!cancelled) setSlotsByDay(days.find((d) => d.date === selectedDate) ?? null);
      })
      .catch(() => { if (!cancelled) setSlotsByDay(null); })
      .finally(() => { if (!cancelled) setLoadingSlots(false); });
    return () => { cancelled = true; };
  }, [business, selectedService, selectedDate, selectedStaff]);

  // Confirmar reserva
  async function handleConfirm() {
    if (!business || !selectedService || !selectedDate || !selectedTime) return;

    // Validación de invitado cuando no hay sesión
    if (!clientId) {
      if (!guestFirstName.trim() || !guestLastName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
        setConfirmError("Completá nombre, apellido, celular y email para continuar.");
        return;
      }
    }

    setSubmitting(true);
    setConfirmError(null);
    try {
      const isGuest = !clientId;
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business.id,
          serviceId: selectedService.id,
          date: selectedDate,
          startTime: selectedTime,
          ...(isGuest
            ? {
                guestName: `${guestFirstName.trim()} ${guestLastName.trim()}`,
                guestPhone: guestPhone.trim() || undefined,
                guestEmail: guestEmail.trim(),
              }
            : {
                clientId,
                clientEmail: clientEmail ?? undefined,
              }),
          preferredStaffUserId: selectedStaff?.userId ?? null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg: string = data.error ?? "Error al crear la reserva";
        if (msg.startsWith("PLAN_LIMIT:")) {
          track("plan_limit_reached", { businessId: business.id, businessName: business.name });
          setPlanLimitReached(true);
          return;
        }
        track("booking_failed", { businessId: business.id, error: msg });
        throw new Error(msg);
      }
      track("booking_created", {
        businessId: business.id,
        businessName: business.name,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        date: selectedDate,
        time: selectedTime,
      });
      try { sessionStorage.removeItem(`booking_draft_${slug}`); } catch {}
      setStep("success");
    } catch (e) {
      setConfirmError(e instanceof Error ? e.message : "Error al confirmar");
    } finally {
      setSubmitting(false);
    }
  }

  function goToStaffOrDatetime() {
    setSelectedTime(null);
    if (showStaffStep) {
      setStep("staff");
    } else {
      setStep("datetime");
    }
  }

  // ── Estados ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-text-muted animate-pulse">Cargando negocio...</p>
        </div>
      </div>
    );
  }

  if (error || !business) {
    const isInactive = errorType === "inactive";
    const isNotFound = errorType === "not_found";
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-center">
        <div className={cn(
          "flex h-20 w-20 items-center justify-center rounded-full mb-6 text-4xl",
          isInactive ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger"
        )}>
          {isInactive ? "🔒" : isNotFound ? "🔍" : "✕"}
        </div>
        <h1 className="text-2xl font-bold text-text">
          {isInactive ? "Negocio temporalmente cerrado" : isNotFound ? "Negocio no encontrado" : "No disponible"}
        </h1>
        <p className="mt-3 text-sm text-text-muted max-w-xs">
          {isInactive
            ? "Este negocio no está aceptando reservas en este momento. Intentá de nuevo más tarde o contactá directamente al negocio."
            : isNotFound
            ? "No encontramos ningún negocio con ese nombre. Verificá el link e intentá de nuevo."
            : (error ?? "Ocurrió un error al cargar el negocio.")}
        </p>
        <a
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary/90 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al inicio
        </a>
      </div>
    );
  }

  // ── Success ────────────────────────────────────────────────────────────────

  if (step === "success") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-center">
        <div className="relative">
          <div className="absolute inset-0 animate-ping rounded-full bg-green-100 opacity-30" style={{ animationDuration: "2s" }} />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-green-400 to-emerald-500 mb-6 shadow-lg shadow-green-500/30">
            <CheckCircle2 className="h-12 w-12 text-white" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-text">¡Reserva confirmada!</h2>
        <p className="mt-3 text-sm text-text-muted max-w-sm leading-relaxed">
          Reservaste <strong>{selectedService?.name}</strong> en <strong>{business.name}</strong> el{" "}
          {formatDate(selectedDate)} a las {selectedTime ? formatTime(selectedTime) : ""}.
          {selectedStaff && <> Con <strong>{selectedStaff.name}</strong>.</>}
          {" "}Te enviamos un email de confirmación.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          {selectedService && selectedDate && selectedTime && (
            <a
              href={buildGoogleCalendarUrl({
                title: `${selectedService.name} en ${business.name}`,
                date: selectedDate,
                time: selectedTime,
                durationMinutes: selectedService.durationMinutes,
                timeZone: business.timezone,
                details: `Reserva confirmada en ${business.name}${selectedStaff ? ` con ${selectedStaff.name}` : ""}.`,
                location: business.address ?? undefined,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 hover:shadow-md transition-all"
            >
              <Calendar className="h-4 w-4 text-blue-500" />
              Agregar a Google Calendar
            </a>
          )}
          <div className="flex gap-3">
            <button
              onClick={() => { setStep("service"); setSelectedService(null); setSelectedStaff(null); setSelectedTime(null); }}
              className="rounded-full border border-border-subtle bg-white px-5 py-2.5 text-sm font-semibold text-text shadow-sm hover:bg-primary-soft transition-colors"
            >
              Nueva reserva
            </button>
            {clientId && (
              <a
                href="/mis-reservas"
                className="rounded-full bg-gradient-to-r from-primary to-primary-container px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all"
              >
                Ver mis reservas
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Layout principal ───────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#fbfaf8] text-neutral-950">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-6">
          <p className="mb-4 text-xs font-bold text-neutral-500">
            Inicio <span className="mx-1 text-neutral-300">/</span> Reservas <span className="mx-1 text-neutral-300">/</span>{" "}
            <span className="text-neutral-900">{business.name}</span>
          </p>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="mb-3 flex items-center gap-3">
                {business.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={business.logo} alt={business.name} className="h-14 w-14 rounded-2xl border border-neutral-200 bg-white object-contain p-1.5 shadow-sm" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-950 text-lg font-black text-white shadow-sm">
                    {business.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-xs font-black uppercase text-primary">Reservar en</p>
                  <h1 className="text-4xl font-black text-neutral-950 sm:text-5xl">{business.name}</h1>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-neutral-600">
                {reviewTotal > 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {reviewAverage.toFixed(1)} ({reviewTotal} valoraci{reviewTotal === 1 ? "ón" : "ones"})
                  </span>
                ) : (
                  <span>Aún no hay reseñas</span>
                )}
                <span className="h-1 w-1 rounded-full bg-neutral-300" />
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Aceptando reservas
                </span>
                {business.address && (
                  <>
                    <span className="h-1 w-1 rounded-full bg-neutral-300" />
                    <a href="#ubicacion" className="inline-flex items-center gap-1 hover:text-neutral-950">
                      <MapPin className="h-4 w-4" />
                      {business.address}
                    </a>
                  </>
                )}
                {business.phone && (
                  <>
                    <span className="h-1 w-1 rounded-full bg-neutral-300" />
                    <a href={`tel:${business.phone}`} className="inline-flex items-center gap-1 hover:text-neutral-950">
                      <Phone className="h-4 w-4" />
                      {business.phone}
                    </a>
                  </>
                )}
              </div>
            </div>
            <a
              href="#servicios"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-black text-white shadow-lg shadow-neutral-950/10 transition-transform hover:-translate-y-0.5"
            >
              Reservar ahora
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <PublicGallery business={business} />

      <div id="servicios" className="py-10 space-y-8">
        {/* Step indicator */}
        {step !== "service" && (
        <div className="flex items-center gap-2">
          {stepKeys.map((s, i) => {
            const stepIndex = stepKeys.indexOf(step);
            const isDone = i < stepIndex;
            const isCurrent = s === step;
            return (
              <div key={s} className="flex items-center gap-2">
                {i > 0 && <div className={cn("h-px w-6 sm:w-8 transition-colors", isDone || isCurrent ? "bg-primary" : "bg-border-subtle")} />}
                <div className="flex items-center gap-1.5">
                  <div className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all",
                    isCurrent ? "bg-gradient-to-br from-primary to-primary-container text-white shadow-md shadow-primary/20"
                      : isDone ? "bg-emerald-500 text-white shadow-sm"
                        : "bg-white text-text-muted border border-border-subtle"
                  )}>
                    {isDone ? "✓" : i + 1}
                  </div>
                  <span className={cn("text-xs font-semibold hidden sm:inline", isCurrent ? "text-text" : "text-text-muted")}>
                    {stepLabels[i]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        )}

        {/* ── STEP 1: Servicio ────────────────────────────────────────── */}
        {step === "service" && (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,760px)_minmax(260px,1fr)] lg:items-center">
            <section className="space-y-5">
            <div>
              <h2 className="text-2xl font-black text-neutral-950">Servicios</h2>
              <p className="mt-1 text-sm text-neutral-500">Elegí un servicio para ver horarios disponibles.</p>
            </div>

            {services.length === 0 ? (
              <div className="rounded-lg border border-neutral-200 bg-white p-12 text-center">
                <Building2 className="mx-auto mb-2 h-8 w-8 text-neutral-300" />
                <p className="text-sm text-neutral-500">Este negocio no tiene servicios disponibles aún.</p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 overflow-hidden rounded-lg border border-neutral-200 bg-white">
                {services.map((service) => (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => { setSelectedService(service); setSelectedTime(null); goToStaffOrDatetime(); }}
                    className="group grid w-full grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-neutral-50 sm:grid-cols-[1fr_auto_auto]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-black uppercase text-neutral-900">{service.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                        <span>{service.durationMinutes} min</span>
                        {service.description && <span className="line-clamp-1">{service.description}</span>}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-neutral-950">
                      {formatPrice(service.priceCents, service.currency)}
                    </span>
                    <span className="hidden rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-900 transition-colors group-hover:border-neutral-950 sm:inline-flex">
                      Reservar
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Cómo funciona — versión compacta */}
            </section>

            <aside className="w-full max-w-[300px] justify-self-center rounded-lg border border-neutral-200 bg-white p-5 lg:mt-8 lg:self-center">
              <p className="mb-4 flex items-center gap-2 text-xs font-black uppercase text-neutral-500">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                ¿Cómo funciona?
              </p>
              <div className="space-y-4">
                {[
                  { n: "1", title: "Elegí el servicio", desc: "Seleccioná lo que necesitás" },
                  { n: "2", title: showStaffStep ? "Elegí tu profesional" : "Elegí fecha y hora", desc: showStaffStep ? "O dejá que asignemos el primero disponible" : "Mirá la disponibilidad real" },
                  { n: "3", title: "¡Confirmado!", desc: "Recibís un email con todos los detalles" },
                ].map(({ n, title, desc }) => (
                  <div key={n} className="flex gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-[11px] font-bold text-white">{n}</div>
                    <div>
                      <p className="text-sm font-bold text-neutral-950">{title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}

        {/* ── STEP 2: Profesional ──────────────────────────────────────── */}
        {step === "staff" && selectedService && showStaffStep && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setStep("service")}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-border-subtle shadow-sm hover:bg-primary-soft hover:border-primary/20 transition-all"
              >
                <ArrowLeft className="h-4 w-4 text-text-muted" />
              </button>
              <div>
                <h2 className="text-xl font-bold text-text">¿Con quién querés atenderte?</h2>
                <p className="text-sm text-text-muted mt-0.5">Elegí tu profesional o dejá que lo asignemos</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {/* Opción: cualquier profesional */}
              <button
                type="button"
                onClick={() => { setSelectedStaff(null); setStep("datetime"); }}
                className="group flex items-center gap-4 rounded-2xl bg-white p-5 text-left transition-all shadow-card hover:shadow-lg ring-1 ring-black/[0.04] hover:ring-primary/30"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-container text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-text">Cualquier profesional</p>
                  <p className="text-xs text-text-muted mt-0.5">Te asignamos el primero disponible</p>
                </div>
                <ChevronRight className="h-4 w-4 text-text-muted group-hover:text-primary transition-colors shrink-0" />
              </button>

              {/* Miembros del equipo */}
              {business.staff.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setSelectedStaff({
                      businessStaffId: member.id,
                      userId: member.user.id,
                      name: member.user.name ?? "Profesional",
                      image: member.user.image || business.logo,
                    });
                    setStep("datetime");
                  }}
                  className="group flex items-center gap-4 rounded-2xl bg-white p-5 text-left transition-all shadow-card hover:shadow-lg ring-1 ring-black/[0.04] hover:ring-primary/30"
                >
                  <StaffAvatar name={member.user.name} image={member.user.image} fallbackImage={business.logo} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-text truncate">{member.user.name ?? "Profesional"}</p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {member.role === "OWNER" ? "Dueño" : "Profesional"}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-text-muted group-hover:text-primary transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── STEP 3: Fecha y horario ──────────────────────────────────── */}
        {step === "datetime" && selectedService && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => showStaffStep ? setStep("staff") : setStep("service")}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-border-subtle shadow-sm hover:bg-primary-soft hover:border-primary/20 transition-all"
              >
                <ArrowLeft className="h-4 w-4 text-text-muted" />
              </button>
              <div className="flex-1 flex items-center gap-3 rounded-2xl bg-white border border-border-subtle px-4 py-3 shadow-card">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-container text-white shrink-0 shadow-sm">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-text truncate">{selectedService.name}</p>
                  <p className="text-xs text-text-muted">
                    {selectedService.durationMinutes} min · {formatPrice(selectedService.priceCents, selectedService.currency)}
                    {selectedStaff && <> · <span className="text-primary font-medium">{selectedStaff.name}</span></>}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
              {/* Calendario */}
              <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
                <div className="px-4 py-3.5 border-b border-border-subtle flex items-center gap-2 bg-gray-50/50">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-sm font-bold text-text">Elegí una fecha</span>
                </div>
                <div className="p-3 overflow-x-auto">
                  <div className="flex gap-2 pb-1" style={{ minWidth: "max-content" }}>
                    {calendarDays.map((day) => {
                      const isSelected = selectedDate === day.iso;
                      return (
                        <button
                          key={day.iso}
                          onClick={() => { setSelectedDate(day.iso); setSelectedTime(null); }}
                          className={cn(
                            "flex flex-col items-center rounded-xl px-3 py-2.5 text-center transition-all min-w-[52px]",
                            isSelected ? "bg-gradient-to-b from-primary to-primary-container text-white shadow-md shadow-primary/20"
                              : "bg-white hover:bg-primary-soft text-text hover:text-primary ring-1 ring-gray-100 hover:ring-primary/20"
                          )}
                        >
                          <span className="text-[10px] font-semibold uppercase">{day.dayName}</span>
                          <span className="text-lg font-bold leading-tight mt-0.5">{day.dayNum}</span>
                          <span className="text-[10px] mt-0.5">{day.monthShort}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="px-4 pb-3">
                  <p className="text-xs text-text-muted capitalize">{formatDate(selectedDate)}</p>
                </div>
              </div>

              {/* Horarios */}
              <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
                <div className="px-4 py-3.5 border-b border-border-subtle flex items-center justify-between bg-gray-50/50">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold text-text">Elegí un horario</span>
                  </div>
                  {availableSlots.length > 0 && (
                    <span className="rounded-full bg-emerald-50 text-emerald-600 px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-emerald-200">
                      {availableSlots.length} disponibles
                    </span>
                  )}
                </div>
                <div className="p-4">
                  {loadingSlots && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[0,1,2,3,4,5].map((i) => (
                        <div key={i} className="h-11 rounded-xl bg-gray-50 animate-pulse" />
                      ))}
                    </div>
                  )}
                  {!loadingSlots && (!slotsByDay || slotsByDay.slots.length === 0) && (
                    <div className="py-10 text-center">
                      <Clock className="mx-auto h-8 w-8 text-text-muted mb-2" />
                      <p className="text-sm font-medium text-text-muted">Sin disponibilidad</p>
                      <p className="text-xs text-text-muted mt-1">Probá con otro día</p>
                    </div>
                  )}
                  {!loadingSlots && slotsByDay && slotsByDay.slots.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {slotsByDay.slots.map((slot) => {
                        const active = selectedTime === slot.start;
                        return (
                          <button
                            key={slot.start}
                            disabled={!slot.available}
                            onClick={() => slot.available && setSelectedTime(slot.start)}
                            className={cn(
                              "rounded-xl py-2.5 text-xs font-bold transition-all",
                              !slot.available ? "bg-gray-50 text-text-muted opacity-40 cursor-not-allowed line-through"
                                : active ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-md shadow-primary/20"
                                  : "bg-white text-text hover:bg-primary-soft hover:text-primary ring-1 ring-gray-100 hover:ring-primary/20"
                            )}
                          >
                            {formatTime(slot.start)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                disabled={!selectedTime}
                onClick={() => setStep("confirm")}
                className={cn(
                  "group flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition-all",
                  selectedTime
                    ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
                    : "bg-gray-100 text-text-muted cursor-not-allowed"
                )}
              >
                Revisar reserva
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Confirmar ────────────────────────────────────────── */}
        {step === "confirm" && selectedService && (
          <div className="space-y-5 max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setStep("datetime")}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-border-subtle shadow-sm hover:bg-primary-soft hover:border-primary/20 transition-all"
              >
                <ArrowLeft className="h-4 w-4 text-text-muted" />
              </button>
              <div>
                <h2 className="text-xl font-bold text-text">Confirmá tu reserva</h2>
                <p className="text-sm text-text-muted">Revisá los datos antes de confirmar</p>
              </div>
            </div>

            <div className="rounded-2xl bg-white shadow-card overflow-hidden ring-1 ring-black/[0.04]">
              {/* Service header */}
              <div className="bg-gradient-to-br from-primary-soft to-white p-5 border-b border-border-subtle">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white shadow-md shadow-primary/20 shrink-0">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-text text-base">{selectedService.name}</p>
                    <p className="text-sm text-text-muted">{business.name}</p>
                  </div>
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 divide-x divide-border-subtle border-b border-border-subtle">
                <div className="px-5 py-4">
                  <p className="text-[11px] text-text-muted uppercase font-bold mb-1">Fecha</p>
                  <p className="text-sm font-semibold text-text capitalize">{formatDate(selectedDate)}</p>
                </div>
                <div className="px-5 py-4">
                  <p className="text-[11px] text-text-muted uppercase font-bold mb-1">Horario</p>
                  <p className="text-sm font-semibold text-text">{selectedTime ? formatTime(selectedTime) : "—"}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-border-subtle border-b border-border-subtle">
                <div className="px-5 py-4">
                  <p className="text-[11px] text-text-muted uppercase font-bold mb-1">Duración</p>
                  <p className="text-sm font-semibold text-text">{selectedService.durationMinutes} min</p>
                </div>
                <div className="px-5 py-4">
                  <p className="text-[11px] text-text-muted uppercase font-bold mb-1">Precio</p>
                  <p className="text-sm font-bold text-primary">{formatPrice(selectedService.priceCents, selectedService.currency)}</p>
                </div>
              </div>
              {showStaffStep && (
                <div className="px-5 py-4 flex items-center gap-3">
                  {selectedStaff ? (
                    <StaffAvatar name={selectedStaff.name} image={selectedStaff.image} fallbackImage={business.logo} size="sm" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] text-text-muted uppercase font-bold">Profesional</p>
                    <p className="text-sm font-semibold text-text">{selectedStaff ? selectedStaff.name : "Cualquier profesional disponible"}</p>
                  </div>
                </div>
              )}
            </div>

            {!clientId && (
              <div className="rounded-2xl border border-border-subtle bg-surface shadow-card overflow-hidden">
                {/* Mode selector */}
                <div className="flex border-b border-border-subtle">
                  <button
                    onClick={() => { setConfirmMode("guest"); setConfirmError(null); }}
                    className={cn("flex flex-1 items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 transition-colors -mb-px",
                      confirmMode === "guest" ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text"
                    )}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Reservar como invitado
                  </button>
                  <button
                    onClick={() => { setConfirmMode("login"); setAuthError(null); setConfirmError(null); }}
                    className={cn("flex flex-1 items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 transition-colors -mb-px",
                      confirmMode === "login" ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text"
                    )}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Iniciar sesión
                  </button>
                </div>

                {confirmMode === "guest" ? (
                  /* ── Formulario invitado ── */
                  <div className="px-5 pt-4 pb-5 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-text-muted uppercase mb-1">Nombre</label>
                        <input
                          type="text" required value={guestFirstName}
                          onChange={e => setGuestFirstName(e.target.value)}
                          placeholder="Juan"
                          className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-text-muted uppercase mb-1">Apellido</label>
                        <input
                          type="text" required value={guestLastName}
                          onChange={e => setGuestLastName(e.target.value)}
                          placeholder="Pérez"
                          className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                        />
                      </div>
                    </div>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                      <input
                        type="tel" required value={guestPhone}
                        onChange={e => setGuestPhone(e.target.value)}
                        placeholder="Celular (ej: 1161234567)"
                        className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                      />
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                      <input
                        type="email" required value={guestEmail}
                        onChange={e => setGuestEmail(e.target.value)}
                        placeholder="tu@email.com"
                        className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                      />
                    </div>
                    <p className="text-[11px] text-text-muted">Te enviaremos la confirmación por WhatsApp y email.</p>
                  </div>
                ) : (
                  /* ── Login / Registro ── */
                  <div className="px-5 pt-4 pb-1">
                    {/* Google */}
                    <button
                      type="button"
                      onClick={() => signIn("google", { callbackUrl: `/reservar/${slug}` })}
                      className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-border-subtle bg-background px-4 py-2.5 text-sm font-medium text-text hover:bg-surface-muted transition-colors mb-3"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      Continuar con Google
                    </button>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-px flex-1 bg-border-subtle" />
                      <span className="text-xs text-text-muted">o con email</span>
                      <div className="h-px flex-1 bg-border-subtle" />
                    </div>
                    <div className="flex border-b border-border-subtle mb-3">
                      <button
                        onClick={() => { setAuthTab("login"); setAuthError(null); }}
                        className={cn("flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors -mb-px",
                          authTab === "login" ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text"
                        )}
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Iniciar sesión
                      </button>
                      <button
                        onClick={() => { setAuthTab("register"); setAuthError(null); }}
                        className={cn("flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors -mb-px",
                          authTab === "register" ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-text"
                        )}
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Crear cuenta
                      </button>
                    </div>
                    {authError && (
                      <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
                        {authError}
                      </div>
                    )}
                    {authTab === "login" ? (
                      <form onSubmit={handleInlineLogin} className="space-y-3 pb-5">
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                          <input
                            type="email" required value={authEmail}
                            onChange={e => setAuthEmail(e.target.value)}
                            placeholder="tu@email.com"
                            className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                          />
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                          <input
                            type="password" required value={authPassword}
                            onChange={e => setAuthPassword(e.target.value)}
                            placeholder="Contraseña"
                            className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                          />
                        </div>
                        <button
                          type="submit" disabled={authLoading}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 text-sm font-bold text-white shadow-sm hover:shadow-md transition-all disabled:opacity-60"
                        >
                          {authLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><LogIn className="h-4 w-4" /> Ingresar</>}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleInlineRegister} className="space-y-3 pb-5">
                        <input
                          type="text" required value={authName}
                          onChange={e => setAuthName(e.target.value)}
                          placeholder="Tu nombre"
                          className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                        />
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                          <input
                            type="email" required value={authEmail}
                            onChange={e => setAuthEmail(e.target.value)}
                            placeholder="tu@email.com"
                            className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                          />
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                          <input
                            type="password" required value={authPassword}
                            onChange={e => setAuthPassword(e.target.value)}
                            placeholder="Contraseña (mín. 8 caracteres)"
                            className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                          />
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                          <input
                            type="password" required value={authConfirmPassword}
                            onChange={e => setAuthConfirmPassword(e.target.value)}
                            placeholder="Repetir contraseña"
                            className="w-full rounded-xl border border-border-subtle bg-background pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                          />
                        </div>
                        <button
                          type="submit" disabled={authLoading}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 text-sm font-bold text-white shadow-sm hover:shadow-md transition-all disabled:opacity-60"
                        >
                          {authLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><UserPlus className="h-4 w-4" /> Crear cuenta</>}
                        </button>
                        <p className="text-center text-[11px] text-text-muted">
                          Al registrarte aceptás los <a href="/terminos" target="_blank" className="underline hover:text-text">Términos</a> y la <a href="/privacidad" target="_blank" className="underline hover:text-text">Privacidad</a>
                        </p>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}

            {planLimitReached && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex gap-4 items-start">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100">
                  <Crown className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="font-bold text-amber-900 text-sm">Negocio sin disponibilidad este mes</p>
                  <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                    Este negocio alcanzó su límite de reservas del plan gratuito. Comunicate directamente con <strong>{business?.name}</strong> para coordinar un turno.
                  </p>
                </div>
              </div>
            )}

            {confirmError && !planLimitReached && (
              <div className="rounded-xl bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger">
                {confirmError}
              </div>
            )}

            <button
              disabled={submitting || planLimitReached || (!clientId && (!guestFirstName.trim() || !guestLastName.trim() || !guestEmail.trim()))}
              onClick={handleConfirm}
              className={cn(
                "group w-full rounded-2xl py-4 text-base font-bold transition-all",
                submitting || (!clientId && (!guestFirstName.trim() || !guestLastName.trim() || !guestEmail.trim()))
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-primary to-primary-container text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:scale-[1.01] active:scale-[0.99]"
              )}
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Creando reserva...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  Confirmar reserva
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* ── Mapa de ubicación ── */}
      {step === "service" && (
        <div className="space-y-12 border-t border-neutral-100 pt-10">
          <section>
            <SectionTitle
              title="Equipo"
              action={
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500">
                  <Users className="h-4 w-4" />
                  {business.staff.length} profesional{business.staff.length !== 1 ? "es" : ""}
                </span>
              }
            />
            {business.staff.length > 0 ? (
              <div className="flex gap-8 overflow-x-auto pb-2">
                {business.staff.map((member) => (
                  <div key={member.id} className="w-28 shrink-0 text-center">
                    <div className="flex justify-center">
                      <StaffAvatar name={member.user.name} image={member.user.image} fallbackImage={business.logo} size="lg" />
                    </div>
                    <p className="mt-3 truncate text-sm font-bold text-neutral-950">{member.user.name ?? "Profesional"}</p>
                    <p className="mt-1 text-xs text-neutral-500">{member.role === "OWNER" ? "Dueño" : "Profesional"}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">El equipo todavía no tiene profesionales visibles.</p>
            )}
          </section>

          <section className="grid gap-8 lg:grid-cols-[minmax(0,760px)_minmax(260px,1fr)]">
            <div>
              <SectionTitle title="Acerca de" />
              <p className="max-w-3xl text-sm leading-7 text-neutral-700">
                {business.description?.trim() || `${business.name} ofrece reservas online para que puedas elegir servicio, profesional y horario sin vueltas.`}
              </p>
            </div>

            <aside className="rounded-lg border border-neutral-200 bg-white p-5">
              <p className="mb-4 flex items-center gap-2 text-sm font-black text-neutral-950">
                <Shield className="h-4 w-4 text-emerald-500" />
                Información adicional
              </p>
              <div className="space-y-3 text-sm text-neutral-600">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Confirmación por email
                </div>
                <div className="flex items-center gap-3">
                  <Scissors className="h-4 w-4 text-neutral-400" />
                  {services.length} servicio{services.length !== 1 ? "s" : ""} disponible{services.length !== 1 ? "s" : ""}
                </div>
                {business.address && (
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-neutral-400" />
                    <span className="min-w-0 truncate">{business.address}</span>
                  </div>
                )}
              </div>
            </aside>
          </section>
        </div>
      )}

      {business.lat && business.lng && (
        <section id="ubicacion" className="pt-2">
          <div className="mb-3 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-neutral-400" />
            <span className="text-xl font-black text-neutral-950">Cómo llegar</span>
          </div>
          {business.address && (
            <p className="mb-3 text-sm text-neutral-600">{business.address}</p>
          )}
          <div className="h-72 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
            <iframe
              title="Ubicación del negocio"
              src={`https://maps.google.com/maps?q=${business.lat},${business.lng}&z=16&output=embed`}
              width="100%"
              height="100%"
              className="border-0"
            />
          </div>
          <a
            href={`https://www.google.com/maps?q=${business.lat},${business.lng}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
          >
            <MapPin className="h-3 w-3" />
            Ver en Google Maps
          </a>
        </section>
      )}

      <BusinessReviews slug={slug} />
      </main>
    </div>
  );
}
