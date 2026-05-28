"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type ServiceFromApi = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  currency: string;
};

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export function ServicesGrid() {
  const [services, setServices] = useState<ServiceFromApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/services");
        if (!res.ok) throw new Error("No se pudieron cargar los servicios.");
        const data = await res.json();
        if (!cancelled && Array.isArray(data)) {
          setServices(
            data.map((s: any) => ({
              id: s.id,
              name: s.name,
              description: s.description,
              durationMinutes: s.durationMinutes,
              priceCents: s.priceCents,
              currency: s.currency,
            }))
          );
        }
      } catch (e) {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Error al cargar servicios."
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl bg-surface p-6 text-sm text-text-muted shadow-card">
        Cargando servicios...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-danger-soft p-6 text-sm text-danger shadow-card">
        {error}
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="rounded-2xl bg-surface p-6 text-sm text-text-muted shadow-card">
        No hay servicios disponibles por el momento.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-text">
          1. Seleccioná un servicio
        </h2>
        <p className="text-xs text-text-muted">
          Elegí qué querés reservar. Después vas a elegir fecha y horario.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {services.map((service) => (
          <Link
            key={service.id}
            href={`/reservar?serviceId=${service.id}`}
            className={cn(
              "flex flex-col rounded-2xl border border-border-subtle bg-surface px-3 py-3 text-left text-xs shadow-card transition-colors hover:border-primary-soft hover:bg-primary-soft/40"
            )}
          >
            <span className="text-sm font-semibold text-text">
              {service.name}
            </span>
            {service.description && (
              <span className="mt-1 line-clamp-2 text-[11px] text-text-muted">
                {service.description}
              </span>
            )}
            <div className="mt-3 flex items-center justify-between text-[11px]">
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-text-muted">
                {service.durationMinutes} min
              </span>
              <span className="font-semibold text-text">
                {formatPrice(service.priceCents, service.currency)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

