import type { Metadata } from "next";
import Script from "next/script";
import "../styles/globals.css";
import localFont from "next/font/local";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { PostHogProvider } from "@/components/providers/PostHogProvider";

// Fuentes servidas desde el repo para que el build no dependa de Google Fonts.
const inter = localFont({
  src: "./fonts/inter-latin-variable.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});
const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin-variable.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Citalo — Sistema de turnos online",
    template: "%s | Citalo",
  },
  description:
    "Citalo: gestioná tu agenda online y recibí reservas 24/7. Sistema de turnos para peluquerías, psicólogos, nutricionistas y más. Gratis hasta 10 turnos/mes.",
  keywords: [
    "sistema de turnos online",
    "agenda online",
    "reservas online",
    "gestión de turnos",
    "software de reservas",
    "turnos online Argentina",
  ],
  metadataBase: new URL("https://citalo.ar"),
  verification: {
    google: "C-O3WmRZILMrzD64mTODBygLsvSDoklGUYm_5buu24g",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Citalo — Sistema de turnos online",
    description:
      "Tus clientes reservan 24/7 desde su celular. Vos controlás todo desde un panel simple y profesional.",
    siteName: "Citalo",
    locale: "es_AR",
    type: "website",
    url: "https://citalo.ar",
  },
  twitter: {
    card: "summary_large_image",
    title: "Citalo — Sistema de turnos online",
    description:
      "Recibí reservas 24/7 con confirmaciones automáticas por WhatsApp. Sistema de turnos online para profesionales y negocios.",
  },
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-background font-sans text-text antialiased">
        {/* Meta Pixel */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1704171183852141');fbq('track','PageView');`}
        </Script>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img height="1" width="1" style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1704171183852141&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        <SessionProvider>
          <PostHogProvider>{children}</PostHogProvider>
        </SessionProvider>
      </body>
    </html>
  );
}


