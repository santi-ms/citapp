import Image from "next/image";
import Link from "next/link";
import { Building2, User, ArrowRight, Calendar, CheckCircle } from "lucide-react";

export default function RegistroSelectorPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex justify-center">
          <Link href="/"><Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain" /></Link>
        </div>

        <h1 className="text-2xl font-bold text-text text-center">¿Cómo querés usar Citalo?</h1>
        <p className="mt-2 text-sm text-text-muted text-center max-w-sm mx-auto">
          Elegí el tipo de cuenta según lo que necesités
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {/* Opción Negocio */}
          <Link
            href="/registro/negocio"
            className="group relative overflow-hidden rounded-2xl border-2 border-orange-200 bg-white p-6 shadow-card transition-all hover:border-orange-400 hover:shadow-lg hover:-translate-y-0.5"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-primary-container" />
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white shadow-md shadow-primary/20 mb-4">
              <Building2 className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-text">Tengo un negocio</h2>
            <p className="mt-1.5 text-xs text-text-muted leading-relaxed">
              Quiero recibir reservas de mis clientes y gestionar mi agenda online.
            </p>
            <ul className="mt-4 space-y-1.5">
              {["Página de reservas propia", "Panel de administración", "Gratis hasta 10 turnos/mes"].map(f => (
                <li key={f} className="flex items-center gap-2 text-xs text-text-muted">
                  <CheckCircle className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-primary group-hover:gap-2.5 transition-all">
              Crear mi negocio
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>

          {/* Opción Usuario */}
          <Link
            href="/registro/usuario"
            className="group relative overflow-hidden rounded-2xl border-2 border-gray-200 bg-white p-6 shadow-card transition-all hover:border-gray-300 hover:shadow-lg hover:-translate-y-0.5"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-gray-300 to-gray-400" />
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-600 mb-4">
              <User className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-text">Quiero reservar turnos</h2>
            <p className="mt-1.5 text-xs text-text-muted leading-relaxed">
              Quiero reservar turnos en negocios que usen Citalo.
            </p>
            <ul className="mt-4 space-y-1.5">
              {["Reservar en cualquier negocio", "Ver y gestionar mis turnos", "Cancelar o reprogramar"].map(f => (
                <li key={f} className="flex items-center gap-2 text-xs text-text-muted">
                  <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-text-muted group-hover:text-text group-hover:gap-2.5 transition-all">
              Crear cuenta
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>

        <p className="mt-6 text-center text-sm text-text-muted">
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Iniciá sesión
          </Link>
        </p>
      </div>
    </main>
  );
}

