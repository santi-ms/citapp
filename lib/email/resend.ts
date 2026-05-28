import { Resend } from 'resend';

// Inicializar Resend con la API key desde las variables de entorno
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export async function sendEmail({
  to,
  subject,
  html,
  from = process.env.RESEND_FROM_NAME
    ? `${process.env.RESEND_FROM_NAME} <${process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'}>`
    : process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
}: {
  to: string;
  subject: string;
  html: string;
  from?: string;
}) {
  // Si no hay Resend configurado, solo registrar en consola (modo desarrollo)
  if (!resend) {
    console.log('⚠️ Resend no configurado. Email simulado:');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`From: ${from}`);
    console.log(`HTML: ${html.substring(0, 100)}...`);
    return {
      success: true,
      messageId: 'simulated-' + Date.now(),
    };
  }

  try {
    const { data, error } = await resend.emails.send({
      from,
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error('Error enviando email con Resend:', error);
      throw new Error(error.message || 'Error desconocido de Resend');
    }

    return {
      success: true,
      messageId: data?.id || 'unknown',
    };
  } catch (error) {
    console.error('Error en sendEmail:', error);
    throw error;
  }
}
