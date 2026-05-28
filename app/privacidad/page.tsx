import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Política de Privacidad — Citapp",
  description: "Política de privacidad y tratamiento de datos personales de Citapp.",
};

export default function PrivacidadPage() {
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
        <h1 className="text-3xl font-black text-gray-900 mb-2">Política de Privacidad</h1>
        <p className="text-sm text-gray-400 mb-10">Última actualización: marzo de 2026</p>

        <div className="prose prose-gray max-w-none space-y-8 text-sm text-gray-600 leading-relaxed">

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">1. Responsable del tratamiento</h2>
            <p>KodoLabs, con email de contacto <a href="mailto:info@kodo-labs.com" className="text-orange-600 hover:underline">info@kodo-labs.com</a>, es el responsable del tratamiento de los datos personales recopilados a través de la plataforma Citapp, en cumplimiento de la Ley 25.326 de Protección de Datos Personales de la República Argentina.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">2. Datos que recopilamos</h2>
            <p>Recopilamos los siguientes datos según el tipo de usuario:</p>
            <p className="mt-2 font-medium text-gray-800">Propietarios de negocios:</p>
            <ul className="list-disc pl-5 mt-1 space-y-1">
              <li>Nombre y apellido</li>
              <li>Dirección de email</li>
              <li>Nombre e información del negocio (descripción, dirección, teléfono, logo)</li>
              <li>Datos de facturación en caso de suscripción paga</li>
            </ul>
            <p className="mt-3 font-medium text-gray-800">Clientes que reservan turnos:</p>
            <ul className="list-disc pl-5 mt-1 space-y-1">
              <li>Nombre y apellido</li>
              <li>Dirección de email</li>
              <li>Historial de reservas realizadas</li>
            </ul>
            <p className="mt-3 font-medium text-gray-800">Datos técnicos (todos los usuarios):</p>
            <ul className="list-disc pl-5 mt-1 space-y-1">
              <li>Dirección IP</li>
              <li>Tipo de dispositivo y navegador</li>
              <li>Páginas visitadas y tiempo de uso</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">3. Finalidad del tratamiento</h2>
            <p>Utilizamos los datos recopilados para:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Brindar y mantener el Servicio de gestión de turnos.</li>
              <li>Enviar confirmaciones, recordatorios y notificaciones de reservas.</li>
              <li>Gestionar suscripciones y procesar pagos.</li>
              <li>Responder consultas y brindar soporte técnico.</li>
              <li>Mejorar la plataforma en base al comportamiento de uso.</li>
              <li>Cumplir con obligaciones legales vigentes.</li>
            </ul>
            <p className="mt-3">No utilizamos los datos para publicidad de terceros ni los vendemos a otras empresas.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">4. Base legal del tratamiento</h2>
            <p>El tratamiento de datos se basa en:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Ejecución del contrato:</strong> para prestar los servicios contratados.</li>
              <li><strong>Consentimiento:</strong> para el envío de comunicaciones no operativas.</li>
              <li><strong>Interés legítimo:</strong> para mejorar la seguridad y el funcionamiento del Servicio.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">5. Compartición de datos</h2>
            <p>Los datos personales pueden ser compartidos con los siguientes terceros exclusivamente para prestar el Servicio:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Supabase:</strong> base de datos y almacenamiento de archivos (servidores en EE.UU.).</li>
              <li><strong>Vercel:</strong> infraestructura de hosting y despliegue (servidores en EE.UU.).</li>
              <li><strong>Resend:</strong> envío de emails transaccionales.</li>
              <li><strong>MercadoPago:</strong> procesamiento de pagos para el plan Pro.</li>
            </ul>
            <p className="mt-3">Todos los proveedores cuentan con políticas de privacidad propias y mecanismos de transferencia internacional adecuados.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">6. Retención de datos</h2>
            <p>Los datos se conservan mientras la cuenta esté activa. Al eliminar una cuenta, los datos personales son eliminados en un plazo máximo de 30 días, excepto aquellos que deban conservarse por obligaciones legales o fiscales.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">7. Derechos del titular</h2>
            <p>De acuerdo con la Ley 25.326, el titular de los datos tiene derecho a:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Acceso:</strong> conocer qué datos almacenamos sobre usted.</li>
              <li><strong>Rectificación:</strong> corregir datos inexactos o incompletos.</li>
              <li><strong>Supresión:</strong> solicitar la eliminación de sus datos.</li>
              <li><strong>Oposición:</strong> oponerse a determinados tratamientos.</li>
            </ul>
            <p className="mt-3">Para ejercer estos derechos, escribinos a <a href="mailto:info@kodo-labs.com" className="text-orange-600 hover:underline">info@kodo-labs.com</a> con el asunto "Derechos ARSO". La AAIP (Agencia de Acceso a la Información Pública) es el organismo de control competente en la materia.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">8. Seguridad</h2>
            <p>Implementamos medidas técnicas y organizativas para proteger los datos personales frente a accesos no autorizados, pérdida o destrucción, incluyendo cifrado en tránsito (HTTPS), contraseñas hasheadas y autenticación por sesión segura.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">9. Cookies</h2>
            <p>Utilizamos cookies estrictamente necesarias para el funcionamiento de la sesión y la autenticación. No utilizamos cookies de rastreo ni publicidad de terceros.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">10. Menores de edad</h2>
            <p>El Servicio no está dirigido a menores de 18 años. Si tenemos conocimiento de que un menor proporcionó datos personales sin consentimiento parental, eliminaremos dicha información.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">11. Cambios en esta política</h2>
            <p>Podemos actualizar esta Política periódicamente. Notificaremos cambios significativos por email o mediante un aviso en la plataforma. El uso continuado del Servicio implica la aceptación de la política actualizada.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-gray-900 mb-2">12. Contacto</h2>
            <p>Para consultas sobre privacidad o el ejercicio de sus derechos, contactanos en <a href="mailto:info@kodo-labs.com" className="text-orange-600 hover:underline">info@kodo-labs.com</a>.</p>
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
