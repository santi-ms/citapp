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
  title: "Citalo — Sistema de turnos online para tu negocio",
  description:
    "Citalo es el sistema de turnos online para peluquerías, psicólogos, nutricionistas y más. Gestioná tu agenda online, recibí reservas 24/7 y automatizá confirmaciones. Gratis hasta 10 turnos/mes.",
  keywords: [
    "sistema de turnos online",
    "agenda online",
    "reservas online",
    "gestión de turnos",
    "software de reservas",
    "turnos online Argentina",
    "reservar turno online",
  ],
  alternates: { canonical: "https://citalo.ar" },
  openGraph: {
    title: "Citalo — Sistema de turnos online para tu negocio",
    description:
      "Gestioná tu agenda online y recibí reservas 24/7. Tus clientes eligen servicio, fecha y hora sin llamadas ni WhatsApp. Probalo gratis.",
    url: "https://citalo.ar",
    siteName: "Citalo",
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Citalo — Sistema de turnos online",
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
    q: "¿Necesito conocimientos técnicos para configurar Citalo?",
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
  name: "Citalo",
  url: "https://citalo.ar",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Citalo es un sistema de gestión de turnos online para profesionales y negocios. Permite recibir reservas 24/7, gestionar la agenda y enviar confirmaciones automáticas.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "ARS",
    description: "Plan gratuito hasta 10 turnos por mes",
  },
};

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col bg-white overflow-x-hidden">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        .animate-float { animation: float 4s ease-in-out infinite; }
        .animate-float-delayed { animation: float-delayed 5s ease-in-out infinite 1s; }
      `}</style>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AutoHideNav />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden px-5 pt-28 pb-16 md:pt-36 md:pb-24">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-0 right-0 h-[700px] w-[700px] rounded-full bg-gradient-to-bl from-blue-50 via-blue-50/30 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="grid items-center gap-12 lg:grid-cols-2">

            {/* Left — copy */}
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-600">
                <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                500+ turnos gestionados por negocios reales
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl leading-[1.1]">
                Tu negocio recibiendo turnos online,{" "}
                <span className="text-primary">sin llamadas ni WhatsApp</span>
              </h1>

              <p className="mt-6 text-lg text-gray-500 leading-relaxed max-w-lg">
                Tus clientes reservan cuando quieran, vos controlás todo desde un panel simple. Sin llamadas, sin papel, sin complicaciones.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/registro/negocio"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary-container hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Building2 className="h-4 w-4" />
                  Crear mi negocio gratis
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <DemoButton />
              </div>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {["Sin tarjeta de crédito", "Configuración en 5 min", "Cancelá cuando quieras"].map(item => (
                  <div key={item} className="flex items-center gap-1.5 text-sm text-gray-400">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Right — dashboard mockup */}
            <div className="relative">
              <div className="animate-float absolute -left-6 top-8 z-10 hidden lg:block">
                <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-xl w-52">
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

              <div className="animate-float-delayed absolute -right-4 top-6 z-10 hidden lg:block">
                <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-xl w-44">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Esta semana</p>
                  <p className="text-2xl font-extrabold text-gray-900">$312.5k</p>
                  <div className="mt-1 flex items-center gap-1 text-emerald-600">
                    <TrendingUp className="h-3 w-3" />
                    <span className="text-[11px] font-semibold">+8% vs anterior</span>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-gray-200/60">
                <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-red-400" />
                    <div className="h-3 w-3 rounded-full bg-yellow-400" />
                    <div className="h-3 w-3 rounded-full bg-green-400" />
                  </div>
                  <div className="mx-4 flex-1">
                    <div className="mx-auto max-w-xs rounded-md bg-gray-100 px-3 py-1 text-xs text-gray-400 font-mono text-center">
                      citalo.ar/admin/dashboard
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50/50 p-5">
                  <div className="mb-4">
                    <p className="text-base font-bold text-gray-900">Hola, María 👋</p>
                    <p className="text-xs text-gray-400">Así va tu día en tu negocio</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 mb-4 sm:grid-cols-4">
                    {[
                      { label: "Hoy", value: "$45.000", sub: "+12% vs ayer", color: "text-gray-900", bg: "bg-white border-gray-100" },
                      { label: "Turnos hoy", value: "8", sub: "3 confirmados", color: "text-primary", bg: "bg-blue-50 border-blue-100" },
                      { label: "Esta semana", value: "$312k", sub: "+8%", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
                      { label: "Clientes nuevos", value: "12", sub: "Este mes", color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-100" },
                    ].map(stat => (
                      <div key={stat.label} className={`rounded-xl border p-3 ${stat.bg}`}>
                        <p className={`text-lg font-extrabold ${stat.color}`}>{stat.value}</p>
                        <p className="text-[10px] text-gray-500 font-medium mt-0.5">{stat.label}</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">{stat.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-white p-4 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-bold text-gray-800">Próximos turnos</p>
                      <span className="text-[10px] text-primary font-semibold">Ver todos</span>
                    </div>
                    <div className="space-y-2">
                      {[
                        { name: "María García", time: "09:00", service: "Corte y color", status: "Confirmado", sc: "bg-emerald-100 text-emerald-700" },
                        { name: "Juan López", time: "10:30", service: "Consulta", status: "Pendiente", sc: "bg-amber-100 text-amber-700" },
                        { name: "Ana Martínez", time: "11:00", service: "Tratamiento", status: "Confirmado", sc: "bg-emerald-100 text-emerald-700" },
                      ].map(b => (
                        <div key={b.name} className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-gray-50 transition-colors">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold">
                            {b.name.split(" ").map(n => n[0]).join("")}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-800 truncate">{b.name}</p>
                            <p className="text-[10px] text-gray-400">{b.time} · {b.service}</p>
                          </div>
                          <span className={`text-[9px] rounded-full px-2 py-0.5 font-semibold ${b.sc}`}>{b.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Social proof bar ── */}
      <section className="border-y border-gray-100 bg-white px-5 py-5">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
            {[
              { value: "200+", label: "Negocios registrados", emoji: "🏪" },
              { value: "10.000+", label: "Turnos gestionados", emoji: "📅" },
              { value: "1.000+", label: "Seguidores en Instagram", emoji: "📱" },
              { value: "4.9★", label: "Valoración promedio", emoji: "⭐" },
            ].map(stat => (
              <div key={stat.label} className="flex items-center gap-3">
                <span className="text-2xl">{stat.emoji}</span>
                <div>
                  <p className="text-lg font-extrabold text-gray-900 leading-none">{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Niches ── */}
      <section className="border-y border-gray-100 bg-gray-50 px-5 py-8">
        <div className="mx-auto max-w-4xl">
          <p className="mb-5 text-center text-xs font-semibold uppercase tracking-widest text-gray-400">
            Ideal para todo tipo de profesionales
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {NICHES.map(niche => (
              <div key={niche.name} className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm transition-all hover:border-blue-200 hover:text-gray-900 hover:shadow-md">
                <span>{niche.icon}</span>
                {niche.name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="px-5 py-16">
        <div className="mx-auto max-w-4xl">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {[
              { value: "500+", label: "Turnos gestionados", icon: <Calendar className="h-5 w-5" />, color: "text-primary bg-primary/10" },
              { value: "24/7", label: "Reservas abiertas", icon: <Clock className="h-5 w-5" />, color: "text-blue-600 bg-blue-50" },
              { value: "5 min", label: "Para configurar", icon: <Zap className="h-5 w-5" />, color: "text-amber-600 bg-amber-50" },
              { value: "100%", label: "Gratis para empezar", icon: <Globe className="h-5 w-5" />, color: "text-emerald-600 bg-emerald-50" },
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <div className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl ${stat.color}`}>
                  {stat.icon}
                </div>
                <p className="text-3xl font-extrabold text-gray-900">{stat.value}</p>
                <p className="mt-1 text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="bg-gray-50 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
              <Sparkles className="h-3.5 w-3.5" />
              Funcionalidades
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Todo lo que necesitás para{" "}
              <span className="text-primary">estar organizado</span>
            </h2>
            <p className="mt-4 text-gray-500 text-lg max-w-2xl mx-auto">
              Sin configuraciones complejas. Todo funciona de entrada.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-8 transition-all hover:shadow-lg hover:-translate-y-0.5">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/30">
                <Calendar className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">Panel de control centralizado</h3>
              <p className="text-gray-500 leading-relaxed">
                Vista completa de tu día: turnos confirmados, pendientes, ingresos y clientes nuevos. Todo en un solo lugar, sin cambiar de pantalla.
              </p>
              <div className="mt-6 rounded-xl bg-gray-50 p-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Hoy", value: "8", color: "text-primary bg-blue-50" },
                    { label: "Semana", value: "34", color: "text-emerald-600 bg-emerald-50" },
                    { label: "Ingresos", value: "$12.4k", color: "text-gray-900 bg-white border border-gray-100" },
                  ].map(s => (
                    <div key={s.label} className={`rounded-lg p-3 text-center ${s.color}`}>
                      <p className="text-lg font-extrabold">{s.value}</p>
                      <p className="text-[10px] font-medium opacity-70">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-8 transition-all hover:shadow-lg hover:-translate-y-0.5">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-md shadow-indigo-500/30">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900">Trabajo en equipo</h3>
              <p className="text-gray-500 leading-relaxed">
                Agregá empleados, asignales servicios y horarios propios. Cada profesional gestiona su agenda y tus clientes eligen con quién reservar.
              </p>
              <div className="mt-6 rounded-xl bg-gray-50 p-4 space-y-2">
                {[
                  { name: "Sofía R.", role: "Estilista", bookings: "5 turnos hoy", color: "bg-purple-100 text-purple-700" },
                  { name: "Martín G.", role: "Barbero", bookings: "3 turnos hoy", color: "bg-blue-100 text-blue-700" },
                ].map(m => (
                  <div key={m.name} className="flex items-center gap-3 rounded-lg bg-white p-3 border border-gray-100">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${m.color}`}>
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

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mt-6">
            {[
              { icon: <Bell className="h-5 w-5" />, color: "bg-amber-500", title: "Emails automáticos", desc: "Confirmaciones y recordatorios se envían solos." },
              { icon: <Shield className="h-5 w-5" />, color: "bg-red-500", title: "Política de cancelación", desc: "Definí horas de anticipación mínima para cambios." },
              { icon: <BarChart3 className="h-5 w-5" />, color: "bg-emerald-500", title: "Reportes y métricas", desc: "Ingresos, servicios populares y horarios pico." },
              { icon: <Smartphone className="h-5 w-5" />, color: "bg-purple-500", title: "100% mobile", desc: "Tus clientes reservan desde cualquier dispositivo." },
            ].map(f => (
              <div key={f.title} className="rounded-2xl border border-gray-200 bg-white p-6 transition-all hover:shadow-md hover:-translate-y-0.5">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${f.color} text-white shadow-sm`}>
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

      {/* ── SEO Content ── */}
      <section aria-label="Qué es Citalo" className="bg-gray-50 px-5 py-16">
        <div className="mx-auto max-w-4xl">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: "¿Qué es Citalo?",
                icon: <Sparkles className="h-5 w-5" />,
                color: "bg-primary/10 text-primary",
                text: <>Citalo es un <strong>sistema de turnos online</strong> pensado para profesionales y pequeños negocios que atienden por cita. Peluquerías, psicólogos, nutricionistas, odontólogos y más usan Citalo para gestionar su agenda sin llamadas ni WhatsApp. Tus clientes reservan directamente desde su celular las 24 horas del día.</>,
              },
              {
                title: "Sistema de reservas para tu negocio",
                icon: <Building2 className="h-5 w-5" />,
                color: "bg-blue-50 text-blue-600",
                text: <>Con Citalo creás tu perfil en minutos: configurás tus servicios, horarios y generás tu link para compartir. Cada reserva dispara una confirmación automática por email. La solución de <strong>gestión de turnos</strong> más simple para profesionales independientes.</>,
              },
              {
                title: "Beneficios de digitalizar tu agenda",
                icon: <TrendingUp className="h-5 w-5" />,
                color: "bg-emerald-50 text-emerald-600",
                text: <>Digitalizar tu <strong>agenda online</strong> reduce el tiempo perdido coordinando horarios y minimiza las cancelaciones de último momento. Empezá gratis con hasta 10 <strong>reservas online</strong> por mes. Sin contratos, sin tarjeta de crédito.</>,
              },
            ].map(item => (
              <div key={item.title} className="rounded-2xl border border-gray-200 bg-white p-6">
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

      {/* ── How it works ── */}
      <section id="how" className="px-5 py-24">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
              <Play className="h-3.5 w-3.5" />
              Cómo funciona
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Tres pasos y ya estás recibiendo reservas
            </h2>
            <p className="mt-4 text-gray-500 text-lg">Configurá tu cuenta y empezá a recibir turnos hoy</p>
          </div>

          <div className="relative grid gap-8 sm:grid-cols-3">
            <div className="pointer-events-none absolute top-8 left-[calc(16.7%)] right-[calc(16.7%)] hidden sm:block h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

            {[
              { step: "1", title: "Creás tu cuenta", desc: "Registrate en segundos. Cargá tus servicios, horarios de atención y listo.", color: "bg-primary shadow-primary/30", icon: <Building2 className="h-6 w-6" /> },
              { step: "2", title: "Compartís el link", desc: "Tus clientes entran, eligen servicio, fecha y hora. Sin apps ni complicaciones.", color: "bg-indigo-500 shadow-indigo-500/30", icon: <Globe className="h-6 w-6" /> },
              { step: "3", title: "Gestionás todo", desc: "Ves y controlás tus turnos desde el panel. Confirmá, cancelá, dejá notas.", color: "bg-emerald-500 shadow-emerald-500/30", icon: <BarChart3 className="h-6 w-6" /> },
            ].map(s => (
              <div key={s.step} className="group relative text-center">
                <div className={`relative mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl ${s.color} text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-1`}>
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
              className="group inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-base font-bold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary-container hover:scale-[1.02] active:scale-[0.98]"
            >
              <Calendar className="h-5 w-5" />
              Empezar ahora — es gratis
            </Link>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section id="testimonials" className="bg-gray-50 px-5 py-24">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-600">
              <Star className="h-3.5 w-3.5 fill-amber-500" />
              Testimonios
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Lo que dicen nuestros usuarios</h2>
            <p className="mt-4 text-gray-500 text-lg">Negocios reales que ya gestionan sus turnos con Citalo</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { name: "Sofía Rodríguez", role: "Psicóloga · Buenos Aires", text: "Antes pasaba horas coordinando turnos por WhatsApp. Ahora mis pacientes reservan solos y yo solo confirmo. Un cambio enorme para mi consultorio.", stars: 5, initials: "SR", color: "bg-purple-100 text-purple-700" },
              { name: "Martín González", role: "Peluquería · Córdoba", text: "La vista de calendario está buenísima. Veo todos mis turnos del día de un vistazo y puedo confirmar o cancelar al toque. Mis clientes también lo aman.", stars: 5, initials: "MG", color: "bg-blue-100 text-blue-700" },
              { name: "Laura Martínez", role: "Nutricionista · Rosario", text: "El historial de cada paciente me permite ver todos sus turnos y el seguimiento completo. Muy útil para trabajar con pacientes crónicos.", stars: 5, initials: "LM", color: "bg-emerald-100 text-emerald-700" },
            ].map(t => (
              <div key={t.name} className="relative rounded-2xl border border-gray-200 bg-white p-6 transition-all hover:shadow-lg hover:-translate-y-0.5">
                <div className="mb-4 flex gap-0.5">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="mb-6 text-sm text-gray-600 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${t.color}`}>
                    {t.initials}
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

      {/* ── Pricing ── */}
      <PricingSection />

      {/* ── FAQ ── */}
      <section className="px-5 py-24">
        <div className="mx-auto max-w-2xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900">Preguntas frecuentes</h2>
            <p className="mt-3 text-gray-500">Todo lo que necesitás saber antes de empezar</p>
          </div>
          <div className="space-y-3">
            {FAQS.map(faq => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-gray-200 bg-white px-6 py-5 transition-all open:border-blue-200 open:shadow-sm open:bg-blue-50/20 hover:border-gray-300"
              >
                <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-4 font-semibold text-gray-900 text-[15px]">
                  {faq.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-gray-400 transition-transform duration-300 group-open:rotate-180 group-open:text-primary" />
                </summary>
                <p className="mt-3 text-sm text-gray-500 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="px-5 py-24 bg-primary">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Empezá a recibir reservas hoy
          </h2>
          <p className="mt-4 text-lg text-blue-100 max-w-xl mx-auto">
            Creá tu cuenta en 5 minutos y compartí tu link. Tus clientes hacen el resto.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/registro/negocio"
              className="group inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-bold text-primary shadow-xl transition-all hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98]"
            >
              Crear mi negocio gratis
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/registro/usuario"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
            >
              Quiero reservar turnos
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-200 px-5 py-12">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="flex flex-col items-center sm:items-start gap-2">
              <Image src="/LogoCitalo.png" alt="Citalo" width={100} height={40} className="object-contain" />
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
              <p className="text-xs text-gray-400">© {new Date().getFullYear()} Citalo · Todos los derechos reservados</p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
