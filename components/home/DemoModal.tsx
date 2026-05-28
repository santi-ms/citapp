"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Play, Calendar, Clock, CheckCircle2, ChevronRight, ChevronLeft, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    number: 1,
    title: "Tu cliente elige el servicio",
    description: "Entra a tu link personalizado y ve todos tus servicios con precio y duración.",
    mockup: "service",
  },
  {
    number: 2,
    title: "Elige fecha y horario",
    description: "Ve tu disponibilidad real y selecciona el día y hora que prefiera.",
    mockup: "datetime",
  },
  {
    number: 3,
    title: "¡Reserva confirmada!",
    description: "Recibe confirmación por email al instante. Vos lo ves en tu panel.",
    mockup: "success",
  },
];

function ServiceMockup() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white font-bold text-sm">M</div>
        <div>
          <p className="text-sm font-bold text-gray-800">Mi Negocio</p>
          <p className="text-[10px] text-gray-400">citalo.ar/mi-negocio</p>
        </div>
      </div>
      {[
        { name: "Corte de pelo", duration: "30 min", price: "$5.000" },
        { name: "Corte y barba", duration: "45 min", price: "$7.500" },
        { name: "Tintura completa", duration: "90 min", price: "$15.000" },
      ].map((s, i) => (
        <div
          key={s.name}
          className={cn(
            "flex items-center justify-between rounded-xl p-3 transition-all",
            i === 0 ? "bg-primary-soft ring-2 ring-primary shadow-sm" : "bg-gray-50 hover:bg-gray-100"
          )}
        >
          <div>
            <p className="text-xs font-bold text-gray-800">{s.name}</p>
            <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
              <Clock className="h-2.5 w-2.5" /> {s.duration}
            </p>
          </div>
          <div className="text-right flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-600">{s.price}</span>
            {i === 0 && <ChevronRight className="h-3.5 w-3.5 text-primary" />}
          </div>
        </div>
      ))}
    </div>
  );
}

function DateTimeMockup() {
  const days = ["Lun", "Mar", "Mié", "Jue", "Vie"];
  const nums = ["24", "25", "26", "27", "28"];
  return (
    <div className="space-y-3">
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
        <Calendar className="h-3 w-3 text-primary" /> Elegí fecha y hora
      </p>
      <div className="flex gap-1.5">
        {days.map((d, i) => (
          <div
            key={d}
            className={cn(
              "flex-1 flex flex-col items-center rounded-lg py-1.5 text-center transition-all",
              i === 2
                ? "bg-gradient-to-b from-primary to-primary-container text-white shadow-md"
                : "bg-gray-50 text-gray-600"
            )}
          >
            <span className="text-[8px] font-semibold uppercase">{d}</span>
            <span className="text-sm font-bold leading-tight">{nums[i]}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {["9:00", "9:30", "10:00", "10:30", "11:00", "11:30"].map((t, i) => (
          <div
            key={t}
            className={cn(
              "rounded-lg py-1.5 text-center text-[10px] font-bold transition-all",
              i === 1
                ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-md"
                : i === 3
                  ? "bg-gray-100 text-gray-300 line-through"
                  : "bg-gray-50 text-gray-600"
            )}
          >
            {t} AM
          </div>
        ))}
      </div>
    </div>
  );
}

function SuccessMockup() {
  return (
    <div className="flex flex-col items-center text-center py-2">
      <div className="relative mb-3">
        <div className="absolute inset-0 animate-ping rounded-full bg-emerald-100 opacity-40" style={{ animationDuration: "2s" }} />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/30">
          <CheckCircle2 className="h-7 w-7 text-white" />
        </div>
      </div>
      <p className="text-sm font-bold text-gray-800">¡Turno confirmado!</p>
      <p className="text-[10px] text-gray-400 mt-1">Miércoles 26 · 9:30 AM</p>
      <div className="mt-3 w-full rounded-xl bg-emerald-50 ring-1 ring-emerald-200 p-3">
        <div className="flex items-center justify-between">
          <div className="text-left">
            <p className="text-[10px] font-bold text-emerald-700">Corte de pelo</p>
            <p className="text-[9px] text-emerald-600">Mi Negocio · 30 min</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-700">$5.000</span>
        </div>
      </div>
      <p className="mt-2.5 text-[9px] text-gray-400">📧 Confirmación enviada por email</p>
    </div>
  );
}

export function DemoButton() {
  const [open, setOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [animating, setAnimating] = useState(false);

  // Auto-advance steps
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => {
      setAnimating(true);
      setTimeout(() => {
        setActiveStep((prev) => (prev + 1) % STEPS.length);
        setAnimating(false);
      }, 200);
    }, 4000);
    return () => clearInterval(timer);
  }, [open, activeStep]);

  const goTo = (i: number) => {
    setAnimating(true);
    setTimeout(() => {
      setActiveStep(i);
      setAnimating(false);
    }, 200);
  };

  return (
    <>
      <button
        onClick={() => { setOpen(true); setActiveStep(0); }}
        className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:border-gray-300 hover:bg-gray-50 hover:shadow-md"
      >
        <Play className="h-4 w-4 text-orange-500" />
        Ver cómo funciona
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90dvh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-orange-50 to-white">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-container shadow-sm">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                </div>
                <span className="text-sm font-bold text-gray-800">Así funciona Citalo</span>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step indicator */}
            <div className="px-5 pt-4 pb-2">
              <div className="flex items-center gap-2">
                {STEPS.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => goTo(i)}
                    className="flex items-center gap-2 flex-1"
                  >
                    <div className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all",
                      i === activeStep
                        ? "bg-gradient-to-br from-primary to-primary-container text-white shadow-md scale-110"
                        : i < activeStep
                          ? "bg-emerald-500 text-white"
                          : "bg-gray-100 text-gray-400"
                    )}>
                      {i < activeStep ? "✓" : s.number}
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={cn(
                        "h-0.5 flex-1 rounded-full transition-colors",
                        i < activeStep ? "bg-emerald-300" : "bg-gray-100"
                      )} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="px-5 py-4">
              <div className="mb-4">
                <h3 className="text-base font-bold text-gray-900">
                  {STEPS[activeStep].title}
                </h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  {STEPS[activeStep].description}
                </p>
              </div>

              {/* Phone mockup */}
              <div className={cn(
                "rounded-2xl bg-white ring-1 ring-gray-200 shadow-lg p-4 transition-all duration-200",
                animating ? "opacity-0 scale-95" : "opacity-100 scale-100"
              )}>
                <div className="flex items-center gap-1 mb-3">
                  <div className="h-1.5 w-1.5 rounded-full bg-red-400" />
                  <div className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
                  <div className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  <span className="ml-2 text-[8px] text-gray-300 font-mono">citalo.ar/mi-negocio</span>
                </div>
                {activeStep === 0 && <ServiceMockup />}
                {activeStep === 1 && <DateTimeMockup />}
                {activeStep === 2 && <SuccessMockup />}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={() => goTo(Math.max(0, activeStep - 1))}
                disabled={activeStep === 0}
                className={cn(
                  "flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold transition-all",
                  activeStep === 0
                    ? "text-gray-300 cursor-not-allowed"
                    : "text-gray-600 hover:bg-gray-100"
                )}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Anterior
              </button>

              {activeStep < STEPS.length - 1 ? (
                <button
                  onClick={() => goTo(activeStep + 1)}
                  className="flex items-center gap-1 rounded-full bg-gradient-to-r from-primary to-primary-container px-5 py-2 text-xs font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all"
                >
                  Siguiente
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <a
                  href="/registro/negocio"
                  className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-primary-container px-5 py-2 text-xs font-bold text-white shadow-md shadow-primary/20 hover:shadow-lg transition-all"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Crear mi cuenta gratis
                </a>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

