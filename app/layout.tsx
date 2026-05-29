import type { Metadata } from "next";
import "../styles/globals.css";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { PostHogProvider } from "@/components/providers/PostHogProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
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
        <SessionProvider>
          <PostHogProvider>{children}</PostHogProvider>
        </SessionProvider>
      </body>
    </html>
  );
}


