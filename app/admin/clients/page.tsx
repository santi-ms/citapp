"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Users, Search, ChevronDown, ChevronUp, Calendar, DollarSign, Clock, X } from "lucide-react";

type ClientSummary = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  createdAt: string;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalSpentCents: number;
  currency: string;
  lastBooking: string;
  firstBooking: string;
  services: string[];
};

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(cents / 100);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

function initials(name: string | null, email: string | null) {
  const n = name ?? email ?? "?";
  return n.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function ClientRow({ client }: { client: ClientSummary }) {
  const [expanded, setExpanded] = useState(false);
  const cancelRate = client.totalBookings > 0
    ? Math.round((client.cancelledBookings / client.totalBookings) * 100)
    : 0;

  return (
    <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
      {/* Main row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-4 px-5 py-4 hover:bg-primary-soft/30 transition-colors text-left"
      >
        {/* Avatar */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700 text-sm font-bold">
          {initials(client.name, client.email)}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text truncate">{client.name ?? "Sin nombre"}</p>
          <p className="text-xs text-text-muted truncate">{client.email}</p>
          {client.phone && <p className="text-xs text-text-muted">{client.phone}</p>}
        </div>

        {/* Stats */}
        <div className="hidden sm:flex items-center gap-6 shrink-0">
          <div className="text-center">
            <p className="text-lg font-bold text-text">{client.confirmedBookings}</p>
            <p className="text-[10px] text-text-muted">Confirmados</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-green-600">{formatPrice(client.totalSpentCents, client.currency)}</p>
            <p className="text-[10px] text-text-muted">Total gastado</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-medium text-text-muted">{formatDate(client.lastBooking)}</p>
            <p className="text-[10px] text-text-muted">Última reserva</p>
          </div>
        </div>

        <ChevronDown className={cn("h-4 w-4 text-text-muted shrink-0 transition-transform", expanded && "rotate-180")} />
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-border-subtle px-5 py-4 space-y-4">
          {/* Stats cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-background p-3">
              <p className="text-xs text-text-muted">Total turnos</p>
              <p className="text-xl font-bold text-text">{client.totalBookings}</p>
            </div>
            <div className="rounded-xl bg-background p-3">
              <p className="text-xs text-text-muted">Confirmados</p>
              <p className="text-xl font-bold text-green-600">{client.confirmedBookings}</p>
            </div>
            <div className="rounded-xl bg-background p-3">
              <p className="text-xs text-text-muted">Cancelados</p>
              <p className="text-xl font-bold text-red-500">{client.cancelledBookings}</p>
            </div>
            <div className="rounded-xl bg-background p-3">
              <p className="text-xs text-text-muted">Total gastado</p>
              <p className="text-base font-bold text-green-600">{formatPrice(client.totalSpentCents, client.currency)}</p>
            </div>
          </div>

          {/* Info extra */}
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="flex items-center gap-2 text-text-muted">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>Primera reserva: <strong className="text-text">{formatDate(client.firstBooking)}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-text-muted">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>Última reserva: <strong className="text-text">{formatDate(client.lastBooking)}</strong></span>
            </div>
            {cancelRate > 0 && (
              <div className="flex items-center gap-2 text-text-muted">
                <X className="h-3.5 w-3.5 shrink-0" />
                <span>Tasa de cancelación: <strong className={cancelRate > 30 ? "text-red-500" : "text-text"}>{cancelRate}%</strong></span>
              </div>
            )}
          </div>

          {/* Servicios usados */}
          {client.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-text-muted mb-2">Servicios contratados</p>
              <div className="flex flex-wrap gap-2">
                {client.services.map(s => (
                  <span key={s} className="rounded-full bg-orange-100 text-orange-700 px-3 py-1 text-xs font-medium">{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminClientsPage() {
  const { data: session } = useSession();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"lastBooking" | "totalSpent" | "totalBookings">("lastBooking");

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch(`/api/clients?professionalId=${session.user.id}`)
      .then(r => r.ok ? r.json() : [])
      .then(data => setClients(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [session?.user?.id]);

  const filtered = clients
    .filter(c => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === "lastBooking") return new Date(b.lastBooking).getTime() - new Date(a.lastBooking).getTime();
      if (sortBy === "totalSpent") return b.totalSpentCents - a.totalSpentCents;
      return b.totalBookings - a.totalBookings;
    });

  const totalRevenue = clients.reduce((s, c) => s + c.totalSpentCents, 0);
  const currency = clients[0]?.currency ?? "ARS";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-text">Gestión de Clientes</h1>
        <p className="text-sm text-text-muted">Historial y estadísticas de tus clientes</p>
      </div>

      {/* Stats */}
      {!loading && clients.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "Total clientes", value: clients.length, icon: <Users className="h-5 w-5 text-blue-600" />, bg: "bg-blue-100" },
            { label: "Turnos totales", value: clients.reduce((s,c) => s+c.totalBookings, 0), icon: <Calendar className="h-5 w-5 text-orange-600" />, bg: "bg-orange-100" },
            { label: "Confirmados", value: clients.reduce((s,c) => s+c.confirmedBookings, 0), icon: <Calendar className="h-5 w-5 text-green-600" />, bg: "bg-green-100" },
            { label: "Ingresos totales", value: formatPrice(totalRevenue, currency), icon: <DollarSign className="h-5 w-5 text-emerald-600" />, bg: "bg-emerald-100" },
          ].map(stat => (
            <div key={stat.label} className="rounded-2xl bg-surface p-4 shadow-card flex gap-3 items-start">
              <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", stat.bg)}>{stat.icon}</div>
              <div>
                <p className="text-lg font-bold text-text">{stat.value}</p>
                <p className="text-xs text-text-muted">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por nombre, email o teléfono..."
            className="w-full rounded-xl border border-border-subtle bg-surface pl-9 pr-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted shrink-0">Ordenar por:</span>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
          >
            <option value="lastBooking">Última reserva</option>
            <option value="totalSpent">Mayor gasto</option>
            <option value="totalBookings">Más turnos</option>
          </select>
        </div>
      </div>

      {/* List */}
      {loading && (
        <div className="space-y-3">
          {[0,1,2,3].map(i => <div key={i} className="h-20 rounded-2xl bg-surface animate-pulse shadow-card" />)}
        </div>
      )}

      {!loading && clients.length === 0 && (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-card">
          <Users className="mx-auto h-12 w-12 text-text-muted mb-3" />
          <p className="font-semibold text-text">Sin clientes aún</p>
          <p className="text-sm text-text-muted mt-1">Cuando recibas reservas, tus clientes aparecerán aquí.</p>
        </div>
      )}

      {!loading && filtered.length === 0 && clients.length > 0 && (
        <div className="rounded-2xl bg-surface p-8 text-center shadow-card">
          <p className="text-sm text-text-muted">No se encontraron clientes con "{search}"</p>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs text-text-muted">{filtered.length} cliente{filtered.length !== 1 ? "s" : ""}</p>
          {filtered.map(c => <ClientRow key={c.id} client={c} />)}
        </div>
      )}
    </div>
  );
}
