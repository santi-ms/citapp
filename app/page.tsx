import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  Users,
  CheckCircle,
  Star,
  Bell,
  Shield,
  ArrowRight,
  ChevronDown,
  Sparkles,
  Play,
  Building2,
  BarChart3,
  Smartphone,
  TrendingUp,
  Clock,
  Zap,
  Globe,
} from "lucide-react";
import { PricingSection } from "@/components/home/PricingSection";
import { DemoButton } from "@/components/home/DemoModal";
import { AutoHideNav } from "@/components/home/AutoHideNav";
import { ReservbotShowcase } from "@/components/home/ReservbotShowcase";

export const metadata: Metadata = {
  title: "Citapp — Sistema de turnos online para tu negocio",
  description:
    "Citapp es el sistema de turnos online para peluquerías, psicólogos, nutricionistas y más. Gestioná tu agenda online, recibí reservas 24/7 y automatizá confirmaciones. Gratis hasta 10 turnos/mes.",
  keywords: [
    "sistema de turnos online",
    "agenda online",
    "reservas online",
    "gestión de turnos",
    "software de reservas",
    "turnos online Argentina",
    "reservar turno online",
  ],
  alternates: { canonical: "https://citapp.io" },
  openGraph: {
    title: "Citapp — Sistema de turnos online para tu negocio",
    description:
      "Gestioná tu agenda online y recibí reservas 24/7. Tus clientes eligen servicio, fecha y hora sin llamadas ni WhatsApp. Probalo gratis.",
    url: "https://citapp.io",
    siteName: "Citapp",
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Citapp — Sistema de turnos online",
    description:
      "Recibí reservas 24/7 sin llamadas ni WhatsApp. Sistema de turnos online para profesionales y negocios.",
  },
};

const NICHES = [
  { name: "Peluquerías", icon: "✂️" },
  { name: "Psicólogos", icon: "🧠" },
  { name: "Centros de estética", icon: "💆" },
  { name: "Nutricionistas", icon: "🥗" },
  { name: "Entrenadores", icon: "💪" },
  { name: "Odontólogos", icon: "🦷" },
];

const FAQS = [
  {
    q: "¿Necesito conocimientos técnicos para configurar Citapp?",
    a: "No. El proceso tarda menos de 5 minutos: creás tu cuenta, cargás tus servicios y horarios, y ya tenés tu link de reservas listo para compartir. Sin código, sin instalaciones.",
  },
  {
    q: "¿Mis clientes necesitan descargar alguna app?",
    a: "No. Tus clientes reservan directamente desde el navegador de su celular o computadora. No necesitan registrarse ni instalar nada.",
  },
  {
    q: "¿Qué pasa cuando llego al límite de 10 reservas del plan gratis?",
    a: "Cuando alcanzás las 10 reservas del mes, tus clientes no podrán hacer nuevas reservas hasta el mes siguiente o hasta que actualices al plan Pro. Tu cuenta no se bloquea ni perdés tu información.",
  },
  {
    q: "¿Puedo cancelar mi suscripción en cualquier momento?",
    a: "Sí. Podés cancelar cuando quieras desde tu panel de configuración. No hay contratos ni penalidades.",
  },
  {
    q: "¿Mis datos y los de mis clientes están seguros?",
    a: "Sí. Toda la información se almacena de forma segura y nunca compartimos tus datos con terceros. Los pagos son procesados por MercadoPago, que cumple con los más altos estándares de seguridad.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Citapp",
  url: "https://citapp.io",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Citapp es un sistema de gestión de turnos online para profesionales y negocios. Permite recibir reservas 24/7, gestionar la agenda y enviar confirmaciones automáticas.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "ARS",
    description: "Plan gratuito hasta 10 turnos por mes",
  },
};

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-[#FAFAF9] overflow-x-hidden">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes fade-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-float { animation: float 4s ease-in-out infinite; }
        .animate-float-delayed { animation: float-delayed 5s ease-in-out infinite 1s; }
        .animate-float-slow { animation: float-slow 6s ease-in-out infinite 0.5s; }
        .animate-fade-up { animation: fade-up 0.6s ease-out forwards; }
        .fade-up-1 { animation: fade-up 0.6s ease-out 0.1s both; }
        .fade-up-2 { animation: fade-up 0.6s ease-out 0.2s both; }
        .fade-up-3 { animation: fade-up 0.6s ease-out 0.3s both; }
        .fade-up-4 { animation: fade-up 0.6s ease-out 0.4s both; }
      `}</style>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <AutoHideNav />

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-5 pt-20 pb-4 text-center md:pt-36 md:pb-8">
        {/* Layered gradient bg */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-0 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-b from-blue-100/30 via-blue-50/10 to-transparent blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-3xl">
          {/* Badge */}
          <div className="fade-up-1 mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200/60 bg-white px-4 py-2 text-sm font-medium text-blue-600 shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            500+ turnos gestionados por negocios reales
          </div>

          <h1 className="fade-up-2 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl md:text-6xl md:leading-[1.08]">
            Un sistema de turnos que mantiene tu negocio{" "}
            <span className="relative">
              <span className="bg-gradient-to-r from-primary via-primary-container to-blue-400 bg-clip-text text-transparent">
                en orden
              </span>
              <svg className="absolute -bottom-1.5 left-0 w-full" viewBox="0 0 200 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M1 5.5C47 2 153 2 199 5.5" stroke="url(#underline-gradient)" strokeWidth="3" strokeLinecap="round" />
                <defs>
                  <linearGradient id="underline-gradient" x1="1" y1="4" x2="199" y2="4">
                    <stop stopColor="#c94400" />
                    <stop offset="1" stopColor="#e88a5a" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
          </h1>

          <p className="fade-up-3 mx-auto mt-6 max-w-xl text-lg leading-relaxed text-gray-500">
            Tus clientes reservan cuando quieran, vos controlás todo desde un panel simple. Sin llamadas, sin papel, sin complicaciones.
          </p>

          {/* CTAs */}
          <div className="fade-up-4 mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center sm:items-center">
            <Link
              href="/registro/negocio"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-4 text-base font-bold text-white shadow-xl shadow-primary/25 transition-all hover:bg-primary-container hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] sm:w-auto"
            >
              <Building2 className="h-5 w-5" />
              Crear mi negocio gratis
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <DemoButton />
          </div>

          <div className="fade-up-4 mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-gray-400">
            {["Sin tarjeta de crédito", "Configuración en 5 min", "Cancelá cuando quieras"].map(item => (
              <div key={item} className="flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dashboard Preview with floating cards */}
        <div className="relative mx-auto mt-16 max-w-4xl">
          {/* Glow behind */}
          <div className="absolute inset-0 -inset-x-8 top-8 bg-gradient-to-b from-blue-200/40 via-blue-100/20 to-transparent rounded-3xl blur-3xl" />

          {/* Floating card — top left: notification */}
          <div className="animate-float absolute -left-4 top-12 z-10 hidden md:block">
            <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-xl shadow-gray-200/60 w-52">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-800">Nueva reserva</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">María García · 09:00 hs</p>
                  <p className="text-[10px] text-emerald-600 font-semibold mt-1">Corte y color · $8.500</p>
                </div>
              </div>
            </div>
          </div>

          {/* Floating card — top right: stats */}
          <div className="animate-float-delayed absolute -right-4 top-8 z-10 hidden md:block">
            <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-xl shadow-gray-200/60 w-44">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Esta semana</p>
              <p className="text-2xl font-extrabold text-gray-900">$312.5k</p>
              <div className="mt-1.5 flex items-center gap-1 text-emerald-600">
                <TrendingUp className="h-3 w-3" />
                <span className="text-[11px] font-semibold">+8% vs anterior</span>
              </div>
            </div>
          </div>

          {/* Floating card — bottom right: confirmed */}
          <div className="animate-float-slow absolute -right-2 bottom-12 z-10 hidden md:block">
            <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-xl shadow-gray-200/60 w-48">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CheckCircle className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-800">¡Confirmado!</p>
                  <p className="text-[11px] text-gray-400">Juan López · 10:30 hs</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xl shadow-gray-200/50 ring-1 ring-gray-900/5">
            {/* Browser bar */}
            <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3 bg-gray-50/80">
              <div className="flex gap-1.5">
                <div className="h-3 w-3 rounded-full bg-red-400" />
                <div className="h-3 w-3 rounded-full bg-yellow-400" />
                <div className="h-3 w-3 rounded-full bg-green-400" />
              </div>
              <div className="flex-1 mx-4">
                <div className="mx-auto max-w-xs rounded-lg bg-gray-100 px-3 py-1.5 text-xs text-gray-400 font-mono text-center">
                  citapp.io/admin/dashboard
                </div>
              </div>
            </div>

            {/* Dashboard mock */}
            <div className="bg-[#FFFAF7] p-6 md:p-8">
              {/* Greeting */}
              <div className="mb-6">
                <p className="text-lg font-bold text-gray-900">Hola, María</p>
                <p className="text-sm text-gray-400">Así va tu día en tu negocio</p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                  { label: "Hoy", value: "$45.000", sub: "+12% vs ayer", color: "text-gray-900", bg: "bg-white", border: "border-gray-100" },
                  { label: "Turnos hoy", value: "8", sub: "3 confirmados", color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-100" },
                  { label: "Esta semana", value: "$312.500", sub: "+8% vs anterior", color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100" },
                  { label: "Clientes nuevos", value: "12", sub: "Este mes", color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-100" },
                ].map(stat => (
                  <div key={stat.label} className={`rounded-2xl ${stat.bg} border ${stat.border} p-4`}>
                    <p className={`text-xl font-extrabold ${stat.color}`}>{stat.value}</p>
                    <p className="text-xs text-gray-500 font-medium mt-0.5">{stat.label}</p>
                    <p className="text-[10px] text-gray-400 mt-1">{stat.sub}</p>
                  </div>
                ))}
              </div>

              {/* Upcoming bookings */}
              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-bold text-gray-800">Próximos turnos</p>
                  <span className="text-xs text-orange-500 font-semibold">Ver todos</span>
                </div>
                <div className="space-y-1">
                  {[
                    { name: "María García", time: "09:00", service: "Corte y color", price: "$8.500", status: "Confirmado", statusColor: "bg-emerald-100 text-emerald-700" },
                    { name: "Juan López", time: "10:30", service: "Consulta", price: "$6.000", status: "Pendiente", statusColor: "bg-amber-100 text-amber-700" },
                    { name: "Ana Martínez", time: "11:00", service: "Tratamiento facial", price: "$12.000", status: "Confirmado", statusColor: "bg-emerald-100 text-emerald-700" },
                  ].map(b => (
                    <div key={b.name} className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-gray-50">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700 text-sm font-bold">
                        {b.name.split(" ").map(n => n[0]).join("")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800">{b.name}</p>
                        <p className="text-xs text-gray-400">{b.time} · {b.service}</p>
                      </div>
                      <span className="hidden sm:block text-sm font-semibold text-gray-700">{b.price}</span>
                      <span className={`text-[11px] rounded-full px-2.5 py-1 font-semibold ${b.statusColor}`}>{b.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trusted by / Niches ──────────────────────────────────────────── */}
      <section className="px-5 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <p className="mb-8 text-sm font-medium text-gray-400">
            Ideal para profesionales y negocios de todos los rubros
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {NICHES.map(niche => (
              <div
                key={niche.name}
                className="flex items-center gap-2 rounded-full border border-gray-100 bg-white px-5 py-2.5 text-sm font-medium text-gray-600 shadow-sm transition-all hover:shadow-md hover:border-orange-200 hover:text-gray-900 hover:-translate-y-0.5"
              >
                <span>{niche.icon}</span>
                {niche.name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats strip ─────────────────────────────────────────────────── */}
      <section className="relative px-5 py-14 overflow-hidden">
        <div className="relative mx-auto max-w-4xl">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {[
              { value: "500+", label: "Turnos gestionados", icon: <Calendar className="h-5 w-5" />, color: "text-primary bg-primary/10" },
              { value: "24/7", label: "Reservas abiertas", icon: <Clock className="h-5 w-5" />, color: "text-blue-600 bg-blue-50" },
              { value: "5 min", label: "Para configurar", icon: <Zap className="h-5 w-5" />, color: "text-amber-600 bg-amber-50" },
              { value: "100%", label: "Gratis para empezar", icon: <Globe className="h-5 w-5" />, color: "text-emerald-600 bg-emerald-50" },
            ].map(stat => (
              <div key={stat.label} className="group text-center">
                <div className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl ${stat.color} transition-transform group-hover:scale-110`}>
                  {stat.icon}
                </div>
                <p className="text-3xl sm:text-4xl font-extrabold text-gray-900">{stat.value}</p>
                <p className="mt-1 text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features — "Todo lo que necesitás" ──────────────────────────── */}
      <section id="features" className="relative px-5 py-24 overflow-hidden">
        {/* Background decoration */}
        <div className="relative mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-orange-600">
              <Sparkles className="h-3.5 w-3.5" />
              Funcionalidades
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Todo lo que necesitás para{" "}
              <span className="bg-gradient-to-r from-primary to-primary-container bg-clip-text text-transparent">
                estar organizado
              </span>
            </h2>
            <p className="mt-4 text-gray-500 text-lg max-w-2xl mx-auto">
              Sin configuraciones complejas ni integraciones externas. Todo funciona de entrada.
            </p>
          </div>

          {/* Feature cards — 2 columns */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Big feature 1 */}
            <div className="group rounded-3xl border border-gray-100 bg-gradient-to-br from-orange-50/60 to-white p-8 transition-all duration-300 hover:shadow-xl hover:shadow-orange-100/50 hover:border-orange-200 hover:-translate-y-1">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white shadow-md shadow-primary/30">
                <Calendar className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">Panel de control centralizado</h3>
              <p className="text-gray-500 leading-relaxed">
                Vista completa de tu día: turnos confirmados, pendientes, ingresos y clientes nuevos. Todo en un solo lugar, sin cambiar de pantalla.
              </p>
              {/* Mini preview */}
              <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-gray-100 shadow-sm">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Hoy", value: "8", color: "text-orange-600 bg-orange-50" },
                    { label: "Semana", value: "34", color: "text-emerald-600 bg-emerald-50" },
                    { label: "Ingresos", value: "$12.4k", color: "text-blue-600 bg-blue-50" },
                  ].map(s => (
                    <div key={s.label} className={`rounded-xl p-3 text-center ${s.color}`}>
                      <p className="text-lg font-extrabold">{s.value}</p>
                      <p className="text-[10px] font-medium opacity-70">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Big feature 2 */}
            <div className="group rounded-3xl border border-gray-100 bg-gradient-to-br from-blue-50/60 to-white p-8 transition-all duration-300 hover:shadow-xl hover:shadow-blue-100/50 hover:border-blue-200 hover:-translate-y-1">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white shadow-md shadow-blue-500/30">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">Trabajo en equipo</h3>
              <p className="text-gray-500 leading-relaxed">
                Agregá empleados, asignales servicios y horarios propios. Cada profesional gestiona su agenda y tus clientes eligen con quién reservar.
              </p>
              {/* Mini preview */}
              <div className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-gray-100 shadow-sm">
                <div className="space-y-2">
                  {[
                    { name: "Sofía R.", role: "Estilista", bookings: "5 turnos hoy", gradient: "from-purple-400 to-pink-400" },
                    { name: "Martín G.", role: "Barbero", bookings: "3 turnos hoy", gradient: "from-blue-400 to-indigo-400" },
                  ].map(m => (
                    <div key={m.name} className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${m.gradient} text-white text-xs font-bold`}>
                        {m.name[0]}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-gray-800">{m.name} · <span className="font-normal text-gray-400">{m.role}</span></p>
                      </div>
                      <span className="text-[10px] text-gray-400 font-medium">{m.bookings}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Smaller feature cards */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mt-6">
            {[
              {
                icon: <Bell className="h-5 w-5" />,
                gradient: "from-amber-500 to-orange-500",
                title: "Emails automáticos",
                desc: "Confirmaciones y recordatorios se envían solos.",
              },
              {
                icon: <Shield className="h-5 w-5" />,
                gradient: "from-red-500 to-rose-500",
                title: "Política de cancelación",
                desc: "Definí horas de anticipación mínima para cambios.",
              },
              {
                icon: <BarChart3 className="h-5 w-5" />,
                gradient: "from-emerald-500 to-teal-500",
                title: "Reportes y métricas",
                desc: "Ingresos, servicios populares y horarios pico.",
              },
              {
                icon: <Smartphone className="h-5 w-5" />,
                gradient: "from-purple-500 to-pink-500",
                title: "100% mobile",
                desc: "Tus clientes reservan desde cualquier dispositivo.",
              },
            ].map(f => (
              <div key={f.title} className="group rounded-2xl border border-gray-100 bg-white p-6 transition-all duration-300 hover:shadow-xl hover:border-gray-200 hover:-translate-y-1">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${f.gradient} text-white shadow-md transition-transform group-hover:scale-110`}>
                  {f.icon}
                </div>
                <h3 className="mb-1.5 text-sm font-bold text-gray-900">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ReservbotShowcase />

      {/* ── SEO Content ─────────────────────────────────────────────────── */}
      <section aria-label="Qué es Citapp" className="relative px-5 py-16 overflow-hidden">
        <div className="relative mx-auto max-w-4xl">
          <div className="grid gap-10 md:grid-cols-3">
            {[
              {
                title: "¿Qué es Citapp?",
                icon: <Sparkles className="h-5 w-5" />,
                color: "bg-primary/10 text-primary",
                text: <>Citapp es un <strong>sistema de turnos online</strong> pensado para profesionales y pequeños negocios que atienden por cita. Peluquerías, psicólogos, nutricionistas, odontólogos, fisioterapeutas y muchos más usan Citapp para gestionar su agenda sin llamadas, sin mensajes de WhatsApp y sin papel. Tus clientes reservan directamente desde su celular las 24 horas del día, y vos recibís una notificación al instante.</>,
              },
              {
                title: "Sistema de reservas online para tu negocio",
                icon: <Building2 className="h-5 w-5" />,
                color: "bg-blue-50 text-blue-600",
                text: <>Con Citapp creás tu perfil de negocio en minutos: configurás tus servicios, tus horarios de atención y generás tu link personalizado para compartir con tus clientes. Cada reserva dispara una confirmación automática por email. Vos podés confirmar, rechazar o cancelar turnos desde tu panel, sin depender de nadie. Es la solución de <strong>gestión de turnos</strong> más simple del mercado para profesionales independientes.</>,
              },
              {
                title: "Beneficios de digitalizar tu agenda",
                icon: <TrendingUp className="h-5 w-5" />,
                color: "bg-emerald-50 text-emerald-600",
                text: <>Digitalizar tu <strong>agenda online</strong> reduce el tiempo que perdés coordinando horarios y minimiza los turnos cancelados de último momento. Con una política de cancelación configurable, tus clientes solo pueden cancelar o reprogramar con la anticipación que vos definas. Empezá gratis con hasta 10 <strong>reservas online</strong> por mes, y pasá al plan Pro cuando lo necesites. Sin contratos, sin tarjeta de crédito.</>,
              },
            ].map(item => (
              <div key={item.title} className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all hover:shadow-md">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                  {item.icon}
                </div>
                <h2 className="text-base font-extrabold text-gray-900 mb-3">{item.title}</h2>
                <p className="text-sm text-gray-600 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────── */}
      <section id="how" className="relative overflow-hidden px-5 py-24">
        <div className="relative mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-orange-600">
              <Play className="h-3.5 w-3.5" />
              Cómo funciona
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Tres pasos y ya estás recibiendo reservas</h2>
            <p className="mt-4 text-gray-500 text-lg">Configurá tu cuenta y empezá a recibir turnos hoy</p>
          </div>

          <div className="relative grid gap-8 sm:grid-cols-3">
            {/* Connecting line desktop */}
            <div className="pointer-events-none absolute top-8 left-[calc(16.7%)] right-[calc(16.7%)] hidden sm:block h-px bg-gradient-to-r from-transparent via-orange-200 to-transparent" />

            {[
              {
                step: "1",
                title: "Creás tu cuenta",
                desc: "Registrate en segundos. Cargá tus servicios, horarios de atención y listo.",
                gradient: "from-primary to-primary-container",
                shadow: "shadow-primary/30",
                icon: <Building2 className="h-6 w-6" />,
              },
              {
                step: "2",
                title: "Compartís el link",
                desc: "Tus clientes entran, eligen servicio, fecha y hora. Sin apps ni complicaciones.",
                gradient: "from-orange-500 to-primary-container",
                shadow: "shadow-orange-400/30",
                icon: <Globe className="h-6 w-6" />,
              },
              {
                step: "3",
                title: "Gestionás todo",
                desc: "Ves y controlás tus turnos desde el panel. Confirmá, cancelá, dejá notas.",
                gradient: "from-amber-500 to-yellow-500",
                shadow: "shadow-amber-400/30",
                icon: <BarChart3 className="h-6 w-6" />,
              },
            ].map(s => (
              <div key={s.step} className="group relative text-center">
                <div className={`relative mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${s.gradient} text-white text-2xl font-extrabold shadow-lg ${s.shadow} transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-1`}>
                  {s.icon}
                  <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-extrabold text-gray-700 shadow-md ring-1 ring-gray-100">
                    {s.step}
                  </span>
                </div>
                <h3 className="mb-2 font-bold text-gray-900 text-lg">{s.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              href="/registro/negocio"
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-bold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary-container hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/30 active:scale-[0.98]"
            >
              <Calendar className="h-5 w-5 transition-transform group-hover:-rotate-12" />
              Empezar ahora — es gratis
            </Link>
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────────────────── */}
      <section id="testimonials" className="relative px-5 py-24 overflow-hidden">
        <div className="relative mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-600">
              <Star className="h-3.5 w-3.5 fill-amber-500" />
              Testimonios
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Lo que dicen nuestros usuarios</h2>
            <p className="mt-4 text-gray-500 text-lg">Negocios reales que ya gestionan sus turnos con Citapp</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                name: "Sofía Rodríguez",
                role: "Psicóloga · Buenos Aires",
                text: "Antes pasaba horas coordinando turnos por WhatsApp. Ahora mis pacientes reservan solos y yo solo confirmo. Un cambio enorme para mi consultorio.",
                stars: 5,
                gradient: "from-purple-400 to-pink-400",
              },
              {
                name: "Martín González",
                role: "Dueño de peluquería · Córdoba",
                text: "La vista de calendario está buenísima. Veo todos mis turnos del día de un vistazo y puedo confirmar o cancelar al toque. Mis clientes también lo aman.",
                stars: 5,
                gradient: "from-blue-400 to-indigo-400",
              },
              {
                name: "Laura Martínez",
                role: "Nutricionista · Rosario",
                text: "El historial de cada paciente me permite ver todos sus turnos y el seguimiento completo. Muy útil para trabajar con pacientes crónicos.",
                stars: 5,
                gradient: "from-emerald-400 to-teal-400",
              },
            ].map(t => (
              <div key={t.name} className="group relative rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-xl hover:shadow-gray-200/60 hover:-translate-y-1 hover:border-gray-200">
                {/* Quote decoration */}
                <div className="absolute top-5 right-5 text-4xl leading-none text-gray-100 font-serif select-none">&ldquo;</div>
                <div className="mb-4 flex gap-0.5">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="mb-6 text-sm text-gray-600 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${t.gradient} text-white text-sm font-bold shadow-md`}>
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────────── */}
      <PricingSection />

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <section className="relative px-5 py-24 overflow-hidden">
        <div className="relative mx-auto max-w-2xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900">Preguntas frecuentes</h2>
            <p className="mt-3 text-gray-500">Todo lo que necesitás saber antes de empezar</p>
          </div>
          <div className="space-y-3">
            {FAQS.map(faq => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-gray-100 bg-white px-6 py-5 transition-all duration-200 open:border-orange-200 open:shadow-md open:bg-orange-50/20 hover:border-gray-200"
              >
                <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-4 font-semibold text-gray-900 text-[15px]">
                  {faq.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-gray-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-500" />
                </summary>
                <p className="mt-3 text-sm text-gray-500 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────── */}
      <section className="relative px-5 py-24 overflow-hidden">

        <div className="relative mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Empezá a recibir reservas hoy
          </h2>
          <p className="mt-4 text-lg text-gray-500 max-w-xl mx-auto">
            Creá tu cuenta en 5 minutos y compartí tu link. Tus clientes hacen el resto.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            {/* Glow behind button */}
            <div className="relative">
              <div className="absolute inset-0 rounded-2xl bg-primary/30 blur-xl scale-110" />
              <Link
                href="/registro/negocio"
                className="relative group inline-flex items-center gap-2 rounded-2xl bg-primary px-8 py-4 text-base font-bold text-white shadow-xl shadow-primary/25 transition-all hover:bg-primary-container hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98]"
              >
                Crear mi negocio gratis
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <Link
              href="/registro/usuario"
              className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white/80 px-8 py-4 text-base font-semibold text-gray-700 shadow-sm backdrop-blur-sm transition-all hover:border-gray-300 hover:shadow-md hover:bg-white"
            >
              Quiero reservar turnos
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-200/60 px-5 py-14">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="flex flex-col items-center sm:items-start gap-2">
              <Image src="/LogoCitapp.png" alt="Citapp" width={100} height={40} className="object-contain" />
              <p className="text-xs text-gray-400 max-w-xs text-center sm:text-left">
                El sistema de turnos online más simple para profesionales y negocios.
              </p>
            </div>
            <div className="flex flex-col items-center sm:items-end gap-3">
              <div className="flex flex-wrap justify-center sm:justify-end gap-x-5 gap-y-2 text-sm font-medium text-gray-500">
                <Link href="/login" className="hover:text-gray-900 transition-colors">Ingresar</Link>
                <Link href="/registro/negocio" className="hover:text-gray-900 transition-colors">Registrarse</Link>
                <a href="#features" className="hover:text-gray-900 transition-colors">Funciones</a>
                <a href="#precios" className="hover:text-gray-900 transition-colors">Precios</a>
                <Link href="/terminos" className="hover:text-gray-900 transition-colors">Términos</Link>
                <Link href="/privacidad" className="hover:text-gray-900 transition-colors">Privacidad</Link>
              </div>
              <p className="text-xs text-gray-400">© {new Date().getFullYear()} Citapp · Desarrollado por <a href="https://kodo-labs.com" target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">KodoLabs</a></p>
            </div>
          </div>
        </div>
      </footer>


    </main>
  );
}
