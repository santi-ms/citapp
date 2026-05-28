import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Términos y Condiciones — Citapp",
  description: "Términos y condiciones de uso de la plataforma Citapp.",
};

export default function TerminosPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100 px-5 py-4">
        <div className="mx-auto max-w-3xl flex items-center justify-between">
          <Link href="/">
            <Image src="/LogoCitapp.png" alt="Citapp" width={110} height={44} className="object-contain" />
          </Link>
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">← Volver al inicio</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-3xl font-black text-gray-900 mb-2">Términos y Condiciones</h1>
        <p className="text-sm text-gray-400 mb-10">Última actualización: marzo de 2026</p>

        <div className="prose prose-gray max-w-none space-y-8 text-sm text-gray-600 leading-relaxed">

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">1. Aceptación de los términos</h2>
            <p>Al acceder o utilizar la plataforma Citapp (en adelante "el Servicio"), operada por KodoLabs, usted acepta estar sujeto a los presentes Términos y Condiciones. Si no está de acuerdo con alguna parte de estos términos, no podrá acceder al Servicio.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">2. Descripción del servicio</h2>
            <p>Citapp es una plataforma de gestión de turnos y reservas online que permite a negocios y profesionales recibir reservas de sus clientes. KodoLabs actúa como proveedor tecnológico y no es parte de la relación entre el negocio y sus clientes.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">3. Registro y cuentas</h2>
            <p>Para utilizar el Servicio, el usuario debe registrarse con información veraz y actualizada. Cada cuenta es personal e intransferible. El usuario es responsable de mantener la confidencialidad de sus credenciales y de todas las actividades realizadas desde su cuenta.</p>
            <p className="mt-2">KodoLabs se reserva el derecho de suspender o cancelar cuentas que incumplan estos términos, proporcionen información falsa, o realicen prácticas abusivas como la creación de múltiples cuentas para evadir los límites del plan gratuito.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">4. Planes y facturación</h2>
            <p><strong>Plan Gratuito:</strong> Permite hasta 10 reservas por mes calendario sin costo. Al alcanzar este límite, el negocio no podrá recibir nuevas reservas hasta el mes siguiente o hasta actualizar su plan.</p>
            <p className="mt-2"><strong>Plan Pro:</strong> Acceso ilimitado a reservas y funciones avanzadas, sujeto al precio vigente al momento de la contratación. El cobro se realiza de forma mensual a través de los medios de pago disponibles en la plataforma.</p>
            <p className="mt-2">KodoLabs se reserva el derecho de modificar los precios con un aviso previo de 30 días. Los cambios no afectarán los períodos ya abonados.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">5. Uso permitido</h2>
            <p>El usuario se compromete a utilizar el Servicio únicamente para fines lícitos y de acuerdo con estos términos. Queda expresamente prohibido:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Usar el Servicio para actividades ilegales o fraudulentas.</li>
              <li>Intentar acceder de forma no autorizada a sistemas o datos de terceros.</li>
              <li>Crear cuentas múltiples para evadir restricciones del plan gratuito.</li>
              <li>Interferir con el funcionamiento normal de la plataforma.</li>
              <li>Recopilar datos de otros usuarios sin su consentimiento.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">6. Propiedad intelectual</h2>
            <p>La plataforma, su diseño, código, marcas y contenidos son propiedad de KodoLabs y están protegidos por las leyes de propiedad intelectual vigentes en la República Argentina. Queda prohibida su reproducción total o parcial sin autorización expresa.</p>
            <p className="mt-2">El usuario conserva la propiedad de los datos y contenidos que carga en la plataforma (nombre del negocio, servicios, imágenes). Al hacerlo, otorga a KodoLabs una licencia limitada para mostrarlos dentro del Servicio.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">7. Limitación de responsabilidad</h2>
            <p>KodoLabs no garantiza la disponibilidad continua del Servicio y no será responsable por interrupciones temporales por mantenimiento, fallas técnicas o causas de fuerza mayor.</p>
            <p className="mt-2">KodoLabs no es responsable por las reservas acordadas entre negocios y sus clientes, ni por incumplimientos de ninguna de las partes en dichas relaciones.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">8. Cancelación del servicio</h2>
            <p>El usuario puede cancelar su cuenta en cualquier momento desde la configuración de su perfil o enviando un email a <a href="mailto:info@kodo-labs.com" className="text-orange-600 hover:underline">info@kodo-labs.com</a>. Al cancelar, los datos serán eliminados conforme a nuestra Política de Privacidad.</p>
            <p className="mt-2">KodoLabs puede dar de baja el Servicio con un aviso previo de 30 días a los usuarios registrados.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">9. Modificaciones</h2>
            <p>KodoLabs puede modificar estos Términos en cualquier momento. Las modificaciones serán comunicadas por email o mediante un aviso en la plataforma. El uso continuado del Servicio tras la notificación implica la aceptación de los nuevos términos.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">10. Ley aplicable y jurisdicción</h2>
            <p>Estos Términos se rigen por las leyes de la República Argentina. Ante cualquier controversia, las partes se someten a la jurisdicción de los tribunales ordinarios de la Ciudad Autónoma de Buenos Aires, renunciando a cualquier otro fuero que pudiera corresponder.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">11. Contacto</h2>
            <p>Para consultas sobre estos Términos, escribinos a <a href="mailto:info@kodo-labs.com" className="text-orange-600 hover:underline">info@kodo-labs.com</a>.</p>
          </section>

        </div>
      </main>

      <footer className="border-t border-gray-100 px-5 py-6 mt-8">
        <div className="mx-auto max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} Citapp · Desarrollado por KodoLabs</p>
          <div className="flex gap-4">
            <Link href="/terminos" className="hover:text-gray-700 transition-colors">Términos</Link>
            <Link href="/privacidad" className="hover:text-gray-700 transition-colors">Privacidad</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
