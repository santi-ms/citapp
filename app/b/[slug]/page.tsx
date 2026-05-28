"use client";

import { useState, useEffect } from "react";
import { Calendar, MapPin, Phone, ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";

type Business = {
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  images: { id: string; url: string }[];
  reviewSummary?: {
    average: number;
    total: number;
  };
};

function RatingStars({ average, total }: { average: number; total: number }) {
  const rounded = Math.round(average);

  return (
    <div className="mt-2 flex items-center justify-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`${average.toFixed(1)} de 5 estrellas`}>
        {[1, 2, 3, 4, 5].map((value) => (
          <Star
            key={value}
            className={cn(
              "h-4 w-4",
              value <= rounded ? "fill-amber-400 text-amber-400" : "fill-transparent text-gray-300"
            )}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-gray-500">
        {total > 0 ? `${average.toFixed(1)} (${total})` : "Sin valoraciones"}
      </span>
    </div>
  );
}

export default function BusinessProfilePage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/businesses/${slug}`)
      .then(r => {
        if (!r.ok) { setNotFound(true); return null; }
        return r.json();
      })
      .then(d => { if (d) setBusiness(d); })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (notFound || !business) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-center">
        <p className="text-4xl mb-4">🔍</p>
        <h1 className="text-xl font-bold text-text">Negocio no encontrado</h1>
        <p className="text-sm text-text-muted mt-2">Verificá el link e intentá de nuevo.</p>
        <a href="/" className="mt-6 text-sm text-primary font-semibold hover:underline">Ir al inicio</a>
      </div>
    );
  }

  const coverImage = business.images?.[0]?.url ?? null;
  const mapsUrl = business.lat && business.lng
    ? `https://www.google.com/maps/search/?api=1&query=${business.lat},${business.lng}`
    : business.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`
    : null;

  // Generar color de avatar basado en el nombre
  const avatarColor = (() => {
    const colors = ["from-orange-400 to-red-400", "from-violet-400 to-purple-500", "from-blue-400 to-cyan-500", "from-emerald-400 to-teal-500", "from-pink-400 to-rose-500"];
    const idx = business.name.charCodeAt(0) % colors.length;
    return colors[idx];
  })();
  const initials = business.name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const reviewSummary = business.reviewSummary ?? { average: 0, total: 0 };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-orange-50 to-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden">

        {/* Cover + Logo/Avatar */}
        <div className="relative">
          {coverImage ? (
            <img src={coverImage} alt={business.name} className="w-full h-44 object-cover" />
          ) : (
            <div className={cn("w-full h-44 bg-gradient-to-br flex items-end justify-start p-5", avatarColor)}>
              <span className="text-white/25 text-7xl font-black leading-none select-none">{initials}</span>
            </div>
          )}
          {/* Logo o avatar encima del cover */}
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2">
            {business.logo ? (
              <div className="h-16 w-16 rounded-full border-4 border-white overflow-hidden bg-white shadow-md">
                <img src={business.logo} alt="logo" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className={cn("h-16 w-16 rounded-full border-4 border-white flex items-center justify-center shadow-md bg-gradient-to-br", avatarColor)}>
                <span className="text-white font-bold text-xl">{initials}</span>
              </div>
            )}
          </div>
        </div>

        {/* Nombre y descripción */}
        <div className="pt-12 pb-5 px-6 text-center">
          <h1 className="text-xl font-bold text-gray-900">{business.name}</h1>
          <RatingStars average={reviewSummary.average} total={reviewSummary.total} />
          {business.description && (
            <p className="text-sm text-gray-500 mt-1">{business.description}</p>
          )}
        </div>

        {/* Botones de acción */}
        <div className="flex flex-col gap-3 px-6 pb-7">
          <a
            href={`/reservar/${slug}`}
            className="w-full flex items-center gap-3 rounded-2xl bg-primary px-5 py-4 text-left text-white font-semibold shadow-md shadow-primary/20 hover:bg-primary/90 transition-colors"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 shrink-0">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Agendar tu próxima cita</p>
              <p className="text-xs text-white/70">Reservá online en segundos</p>
            </div>
            <ChevronRight className="h-5 w-5 ml-auto shrink-0 opacity-70" />
          </a>

          {mapsUrl ? (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center gap-3 rounded-2xl bg-gray-50 border border-gray-100 px-5 py-4 text-left hover:bg-gray-100 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm shrink-0">
                <MapPin className="h-5 w-5 text-gray-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">Nuestra ubicación</p>
                {business.address && <p className="text-xs text-gray-400 truncate">{business.address}</p>}
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
            </a>
          ) : (
            <div className="w-full flex items-center gap-3 rounded-2xl bg-gray-50 border border-gray-100 px-5 py-4 opacity-50 cursor-not-allowed">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm shrink-0">
                <MapPin className="h-5 w-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700">Nuestra ubicación</p>
                <p className="text-xs text-gray-400">No configurada</p>
              </div>
            </div>
          )}

          {business.phone ? (
            <a
              href={`https://wa.me/${business.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center gap-3 rounded-2xl bg-gray-50 border border-gray-100 px-5 py-4 text-left hover:bg-green-50 hover:border-green-200 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm shrink-0">
                <Phone className="h-5 w-5 text-gray-500" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800">Contactar por WhatsApp</p>
                <p className="text-xs text-gray-400">{business.phone}</p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-gray-400 ml-auto" />
            </a>
          ) : (
            <div className="w-full flex items-center gap-3 rounded-2xl bg-gray-50 border border-gray-100 px-5 py-4 opacity-50 cursor-not-allowed">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm shrink-0">
                <Phone className="h-5 w-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700">Contactar por WhatsApp</p>
                <p className="text-xs text-gray-400">No configurado</p>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 py-4 text-center">
          <p className="text-xs text-gray-400">
            Powered by{" "}
            <a href="/" className="font-semibold text-primary hover:underline">Citapp</a>
          </p>
        </div>
      </div>
    </div>
  );
}
