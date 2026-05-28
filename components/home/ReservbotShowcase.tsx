import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Check,
  Clock3,
  MessageSquareText,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const chatSteps = [
  {
    role: "user",
    text: "Reservbot, que turnos tengo hoy?",
  },
  {
    role: "assistant",
    text: "Tenes 4 turnos: 10:00 Corte, 12:00 Barba, 15:00 Tratamiento y 17:30 Color.",
  },
  {
    role: "user",
    text: "Cancelame el de las 15.",
  },
  {
    role: "assistant",
    text: "Necesito tu confirmacion antes de cancelar el turno de las 15:00.",
  },
];

const capabilities = [
  { icon: <CalendarCheck className="h-4 w-4" />, label: "Agenda del dia" },
  { icon: <Users className="h-4 w-4" />, label: "Turnos por empleado" },
  { icon: <Clock3 className="h-4 w-4" />, label: "Pendientes y huecos" },
  { icon: <ShieldCheck className="h-4 w-4" />, label: "Acciones con confirmacion" },
];

export function ReservbotShowcase() {
  return (
    <section id="reservbot" className="relative overflow-hidden px-5 py-24">
      <style>{`
        @keyframes reservbot-step-1 {
          0%, 4% { opacity: 0; transform: translateY(10px); }
          8%, 98% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(10px); }
        }
        @keyframes reservbot-step-2 {
          0%, 18% { opacity: 0; transform: translateY(10px); }
          22%, 98% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(10px); }
        }
        @keyframes reservbot-step-3 {
          0%, 36% { opacity: 0; transform: translateY(10px); }
          40%, 98% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(10px); }
        }
        @keyframes reservbot-step-4 {
          0%, 54% { opacity: 0; transform: translateY(10px); }
          58%, 98% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(10px); }
        }
        @keyframes reservbot-step-5 {
          0%, 70% { opacity: 0; transform: translateY(10px); }
          74%, 98% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(10px); }
        }
        @keyframes reservbot-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .reservbot-message {
          opacity: 0;
          animation-duration: 9s;
          animation-timing-function: ease-out;
          animation-iteration-count: infinite;
          animation-fill-mode: both;
        }
        .reservbot-step-1 { animation-name: reservbot-step-1; }
        .reservbot-step-2 { animation-name: reservbot-step-2; }
        .reservbot-step-3 { animation-name: reservbot-step-3; }
        .reservbot-step-4 { animation-name: reservbot-step-4; }
        .reservbot-step-5 { animation-name: reservbot-step-5; }
        .reservbot-progress {
          transform-origin: left;
          animation: reservbot-progress 9s linear infinite;
        }
      `}</style>

      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
            <Sparkles className="h-3.5 w-3.5" />
            Nuevo en Pro
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Reservbot entiende tu agenda y te ayuda a operar mas rapido
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-500">
            El asistente interno de Citalo responde preguntas del negocio, resume turnos por empleado y prepara acciones como cancelar o reprogramar, siempre con confirmacion antes de tocar datos sensibles.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {capabilities.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {item.icon}
                </div>
                <span className="text-sm font-semibold text-gray-700">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/registro/negocio"
              className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary-container"
            >
              Probar Citalo
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#precios"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-bold text-gray-700 shadow-sm transition-all hover:border-gray-300 hover:bg-gray-50"
            >
              Ver plan Pro
            </a>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-blue-100/80 via-white to-blue-100/50 blur-2xl" />
          <div className="relative overflow-hidden rounded-[1.75rem] border border-gray-200 bg-gray-950 shadow-2xl shadow-gray-300/60">
            <div className="flex items-center justify-between border-b border-white/10 bg-gray-900 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
                </div>
                <span className="ml-2 text-xs font-medium text-white/45">citalo.ar/admin</span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white">
                <Play className="h-3 w-3 fill-white" />
                Demo
              </div>
            </div>

            <div className="grid gap-0 bg-[#fff7f1] md:min-h-[430px] md:grid-cols-[1fr_0.92fr]">
              <div className="p-4 sm:p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">Hoy</p>
                    <h3 className="text-xl font-extrabold text-gray-900">Agenda del negocio</h3>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                    4 turnos
                  </span>
                </div>

                <div className="space-y-2.5 sm:space-y-3">
                  {[
                    { time: "10:00", client: "Santiago", service: "Corte de pelo", status: "Confirmado" },
                    { time: "12:00", client: "Julieta", service: "Barba completa", status: "Pendiente" },
                    { time: "15:00", client: "Martina", service: "Tratamiento", status: "Por cancelar" },
                    { time: "17:30", client: "Tomas", service: "Color", status: "Confirmado" },
                  ].map((booking, index) => (
                    <div
                      key={booking.time}
                      className={`items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-gray-100 ${index === 3 ? "hidden sm:flex" : "flex"}`}
                    >
                      <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-sm font-extrabold text-gray-800">
                        {booking.time}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-gray-900">{booking.client}</p>
                        <p className="truncate text-xs text-gray-500">{booking.service}</p>
                      </div>
                      <span
                        className={`hidden rounded-full px-2.5 py-1 text-[10px] font-bold sm:inline-flex ${
                          index === 2 ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex min-h-[360px] flex-col border-t border-gray-200 bg-white md:border-l md:border-t-0">
                <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">Reservbot</p>
                    <p className="text-xs text-gray-400">Asistente interno Pro</p>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 p-4 sm:space-y-3">
                  {chatSteps.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={`reservbot-message reservbot-step-${index + 1} flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          message.role === "user"
                            ? "bg-primary text-white"
                            : "bg-gray-100 text-gray-700 ring-1 ring-gray-200"
                        }`}
                      >
                        {message.role === "assistant" && index === 1 && (
                          <MessageSquareText className="mb-1 h-3.5 w-3.5 text-primary" />
                        )}
                        {message.text}
                      </div>
                    </div>
                  ))}

                  <div className="reservbot-message reservbot-step-5 rounded-2xl border border-red-100 bg-red-50 p-3">
                    <p className="text-xs font-bold text-red-700">Confirmar accion</p>
                    <p className="mt-1 text-xs text-red-600">Cancelar turno de Martina a las 15:00.</p>
                    <button className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white">
                      <Check className="h-3.5 w-3.5" />
                      Confirmar
                    </button>
                  </div>
                </div>

                <div className="border-t border-gray-100 p-4">
                  <div className="h-1 overflow-hidden rounded-full bg-gray-100">
                    <div className="reservbot-progress h-full rounded-full bg-primary" />
                  </div>
                  <p className="mt-2 text-center text-[11px] font-semibold text-gray-400">
                    Demo visual: Reservbot consulta, interpreta y pide confirmacion.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

