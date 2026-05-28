"use client";

import { useEffect, useState } from "react";
import { Building2, CalendarCheck, Users, TrendingUp } from "lucide-react";
import Link from "next/link";

type Metrics = {
  totalBusinesses: number;
  activeBusinesses: number;
  inactiveBusinesses: number;
  totalBookings: number;
  totalUsers: number;
  recentBusinesses: {
    id: string;
    name: string;
    slug: string;
    status: string;
    plan: string;
    createdAt: string;
    owner: { name: string | null; email: string | null };
    _count: { bookings: number };
  }[];
};

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-bold text-text">{value}</p>
    </div>
  );
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Activo", cls: "bg-success-soft text-success" },
  INACTIVE: { label: "Inactivo", cls: "bg-warning-soft text-warning" },
  SUSPENDED: { label: "Suspendido", cls: "bg-danger-soft text-danger" },
};

const PLAN_LABELS: Record<string, string> = {
  FREE: "Free",
  BASIC: "Basic",
  PRO: "Pro",
};

export default function SuperAdminDashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/super-admin/metrics")
      .then((r) => r.json())
      .then((data) => { if (data?.totalBusinesses !== undefined) setMetrics(data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!metrics) return <p className="text-text-muted">Error al cargar métricas.</p>;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-text">Plataforma Citalo</h2>
        <p className="mt-1 text-sm text-text-muted">Resumen general de todos los negocios</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Negocios totales"
          value={metrics.totalBusinesses}
          icon={Building2}
          color="bg-primary-soft text-primary"
        />
        <StatCard
          label="Negocios activos"
          value={metrics.activeBusinesses}
          icon={TrendingUp}
          color="bg-success-soft text-success"
        />
        <StatCard
          label="Reservas totales"
          value={metrics.totalBookings}
          icon={CalendarCheck}
          color="bg-info-soft text-info"
        />
        <StatCard
          label="Clientes registrados"
          value={metrics.totalUsers}
          icon={Users}
          color="bg-warning-soft text-warning"
        />
      </div>

      {/* Negocios recientes */}
      <div className="rounded-2xl border border-border-subtle bg-surface shadow-card">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h3 className="font-semibold text-text">Negocios recientes</h3>
          <Link
            href="/super-admin/businesses"
            className="text-sm text-primary hover:underline"
          >
            Ver todos →
          </Link>
        </div>
        <div className="divide-y divide-border-subtle">
          {metrics.recentBusinesses.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-text-muted">
              No hay negocios registrados aún.
            </p>
          )}
          {metrics.recentBusinesses.map((b) => {
            const status = STATUS_LABELS[b.status] ?? { label: b.status, cls: "bg-surface text-text-muted" };
            return (
              <div key={b.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text">{b.name}</p>
                  <p className="text-xs text-text-muted">{b.owner.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs text-text-muted">{b._count.bookings} reservas</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.cls}`}>
                    {status.label}
                  </span>
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                    {PLAN_LABELS[b.plan] ?? b.plan}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

