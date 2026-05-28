"use client";

import { useEffect, useState, useMemo } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Search, Building2, MapPin, Phone, Sparkles, Star } from "lucide-react";

type Business = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  phone: string | null;
  address: string | null;
  reviewSummary?: {
    average: number;
    total: number;
  };
};

const GRADIENTS = [
  { from: "from-orange-400", to: "to-red-500",     dot: "bg-orange-300" },
  { from: "from-blue-500",   to: "to-indigo-600",  dot: "bg-blue-300" },
  { from: "from-emerald-400",to: "to-teal-600",    dot: "bg-emerald-300" },
  { from: "from-purple-500", to: "to-pink-600",    dot: "bg-purple-300" },
  { from: "from-amber-400",  to: "to-orange-600",  dot: "bg-amber-300" },
  { from: "from-cyan-400",   to: "to-blue-600",    dot: "bg-cyan-300" },
];

function getGradient(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return GRADIENTS[Math.abs(h) % GRADIENTS.length];
}

function RatingStars({ average, total }: { average: number; total: number }) {
  const rounded = Math.round(average);
  return (
    <div className="mt-2 flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`${average.toFixed(1)} de 5 estrellas`}>
        {[1, 2, 3, 4, 5].map((value) => (
          <Star
            key={value}
            className={
              value <= rounded
                ? "h-3.5 w-3.5 fill-amber-400 text-amber-400"
                : "h-3.5 w-3.5 fill-transparent text-gray-300"
            }
          />
        ))}
      </div>
      <span className="text-[11px] font-semibold text-text-muted">
        {total > 0 ? `${average.toFixed(1)} (${total})` : "Sin valoraciones"}
      </span>
    </div>
  );
}

function BusinessCard({ business: b, badge }: { business: Business; badge?: string }) {
  const g = getGradient(b.name);
  const reviewSummary = b.reviewSummary ?? { average: 0, total: 0 };
  return (
    <Link
      href={`/reservar/${b.slug}`}
      className="group flex flex-col rounded-3xl bg-white overflow-hidden shadow-card ring-1 ring-black/[0.05] transition-all duration-200 hover:shadow-xl hover:-translate-y-1"
    >
      {/* Image / gradient area */}
      <div className={`relative h-32 sm:h-44 overflow-hidden ${b.logo ? "bg-white" : `bg-gradient-to-br ${g.from} ${g.to}`}`}>
        {b.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.logo} alt={b.name} className="w-full h-full object-contain p-4" />
        ) : (
          <>
            {/* Decorative circles */}
            <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10" />
            <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-black/10" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[7rem] font-black text-white/20 leading-none select-none">
              {b.name.charAt(0).toUpperCase()}
            </div>
          </>
        )}
        {/* Badge */}
        {badge && (
          <span className="absolute top-3 left-3 rounded-full bg-white/90 backdrop-blur-sm px-3 py-1 text-[10px] font-bold text-text uppercase tracking-wider shadow-sm">
            {badge}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 p-4 sm:p-5 gap-2 sm:gap-3">
        <div className="flex-1">
          <h3 className="text-base sm:text-lg font-bold text-text leading-tight">{b.name}</h3>
          <RatingStars average={reviewSummary.average} total={reviewSummary.total} />
          {b.description ? (
            <p className="text-xs sm:text-sm text-text-muted mt-1 line-clamp-2 leading-relaxed">{b.description}</p>
          ) : (
            <p className="text-xs sm:text-sm text-text-muted/50 italic mt-1">Consultá disponibilidad</p>
          )}
        </div>

        {/* Contact */}
        {(b.address || b.phone) && (
          <div className="flex flex-col gap-1 pt-1">
            {b.address && (
              <span className="flex items-center gap-1.5 text-[11px] text-text-muted">
                <MapPin className="h-3 w-3 shrink-0 text-primary/60" />
                <span className="truncate">{b.address}</span>
              </span>
            )}
            {b.phone && (
              <span className="flex items-center gap-1.5 text-[11px] text-text-muted">
                <Phone className="h-3 w-3 shrink-0 text-primary/60" />
                {b.phone}
              </span>
            )}
          </div>
        )}

        {/* CTA button */}
        <div className="w-full rounded-xl bg-gradient-to-r from-primary to-primary-container py-2.5 sm:py-3 text-center text-sm font-bold text-white shadow-md shadow-primary/20 group-hover:shadow-lg group-hover:opacity-95 transition-all">
          Reservar turno
        </div>
      </div>
    </Link>
  );
}

export default function ReservarPage() {
  const { data: session } = useSession();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [previousSlugs, setPreviousSlugs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const clientId = (session?.user as { id?: string })?.id;
    const fetchAll = fetch("/api/businesses").then((r) => (r.ok ? r.json() : []));
    const fetchPrev = clientId
      ? fetch(`/api/bookings?clientId=${encodeURIComponent(clientId)}`)
          .then((r) => (r.ok ? r.json() : []))
          .then((bookings: { business?: { slug: string } }[]) =>
            new Set(bookings.map((bk) => bk.business?.slug).filter(Boolean) as string[])
          )
      : Promise.resolve(new Set<string>());

    Promise.all([fetchAll, fetchPrev])
      .then(([all, prev]) => {
        setBusinesses(Array.isArray(all) ? all : []);
        setPreviousSlugs(prev);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.user]);

  const filtered = useMemo(() => {
    if (!search.trim()) return businesses;
    const q = search.toLowerCase();
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q) ||
        b.description?.toLowerCase().includes(q) ||
        b.address?.toLowerCase().includes(q)
    );
  }, [businesses, search]);

  const previous = filtered.filter((b) => previousSlugs.has(b.slug));
  const others = filtered.filter((b) => !previousSlugs.has(b.slug));
  const allCards = [...previous, ...others];

  return (
    <div className="w-full space-y-6">

      {/* Search bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscá por negocio, servicio o dirección..."
            className="w-full rounded-2xl bg-white pl-11 pr-4 py-3.5 text-sm text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary shadow-card ring-1 ring-black/[0.04] transition-shadow"
          />
        </div>
        <button className="shrink-0 rounded-2xl bg-gradient-to-r from-primary to-primary-container px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:opacity-90 transition-opacity">
          Buscar
        </button>
      </div>

      {/* Section header */}
      {!loading && allCards.length > 0 && (
        <div>
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1 flex items-center gap-1.5">
            <Sparkles className="h-3 w-3" />
            SELECCIÓN DISPONIBLE
          </p>
          <h2 className="text-2xl font-black text-text">
            {search ? `Resultados para "${search}"` : "Negocios para vos"}
          </h2>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid sm:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-3xl bg-white overflow-hidden shadow-card animate-pulse ring-1 ring-black/[0.04]">
              <div className="h-44 bg-gray-100" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-2/3 rounded-full bg-gray-100" />
                <div className="h-3 w-full rounded-full bg-gray-100" />
                <div className="h-3 w-4/5 rounded-full bg-gray-100" />
                <div className="h-11 w-full rounded-xl bg-gray-100 mt-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sin resultados */}
      {!loading && filtered.length === 0 && (
        <div className="rounded-3xl bg-white shadow-card p-12 text-center ring-1 ring-black/[0.04]">
          <Building2 className="mx-auto h-10 w-10 text-text-muted mb-3" />
          <p className="text-base font-bold text-text">
            {search ? `Sin resultados para "${search}"` : "No hay negocios disponibles"}
          </p>
          {search && (
            <button onClick={() => setSearch("")} className="mt-3 text-sm text-primary hover:underline font-semibold">
              Limpiar búsqueda
            </button>
          )}
        </div>
      )}

      {/* Grid de negocios */}
      {!loading && allCards.length > 0 && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {previous.map((b) => (
            <BusinessCard key={b.id} business={b} badge="Visitado" />
          ))}
          {others.map((b) => (
            <BusinessCard key={b.id} business={b} />
          ))}
        </div>
      )}

    </div>
  );
}
