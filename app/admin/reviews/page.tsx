"use client";

import { useState, useEffect, useCallback } from "react";
import { Star, Eye, EyeOff, Trash2, MessageSquare, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  rating: number;
  authorName: string | null;
  comment: string | null;
  status: "VISIBLE" | "HIDDEN";
  createdAt: string;
};

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={cn(
            "h-3.5 w-3.5",
            s <= rating ? "fill-amber-400 text-amber-400" : "fill-transparent text-border-subtle"
          )}
        />
      ))}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "VISIBLE" | "HIDDEN">("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews");
      const data = res.ok ? await res.json() : { reviews: [] };
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  async function toggleStatus(review: Review) {
    const newStatus = review.status === "VISIBLE" ? "HIDDEN" : "VISIBLE";
    setActionLoading(review.id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: review.id, status: newStatus }),
      });
      if (res.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === review.id ? { ...r, status: newStatus } : r))
        );
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function deleteReview(id: string) {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      }
    } finally {
      setActionLoading(null);
      setConfirmDelete(null);
    }
  }

  const filtered =
    filter === "all" ? reviews : reviews.filter((r) => r.status === filter);

  const visible = reviews.filter((r) => r.status === "VISIBLE");
  const hidden = reviews.filter((r) => r.status === "HIDDEN");
  const avgRating =
    visible.length > 0
      ? Math.round((visible.reduce((s, r) => s + r.rating, 0) / visible.length) * 10) / 10
      : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-text">Reseñas</h1>
        <p className="text-sm text-text-muted">
          Moderá las reseñas de tu negocio. Las ocultas no se muestran a los clientes.
        </p>
      </div>

      {/* Stats */}
      {!loading && reviews.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {
              label: "Total reseñas",
              value: reviews.length,
              icon: <MessageSquare className="h-5 w-5 text-primary" />,
              bg: "bg-primary-soft",
            },
            {
              label: "Visibles",
              value: visible.length,
              icon: <Eye className="h-5 w-5 text-green-600" />,
              bg: "bg-green-100",
            },
            {
              label: "Ocultas",
              value: hidden.length,
              icon: <EyeOff className="h-5 w-5 text-text-muted" />,
              bg: "bg-surface",
            },
            {
              label: "Promedio",
              value: avgRating > 0 ? `${avgRating} ★` : "—",
              icon: <TrendingUp className="h-5 w-5 text-amber-500" />,
              bg: "bg-amber-50",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-surface p-4 shadow-card flex gap-3 items-start"
            >
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  stat.bg
                )}
              >
                {stat.icon}
              </div>
              <div>
                <p className="text-lg font-bold text-text">{stat.value}</p>
                <p className="text-xs text-text-muted">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex items-center gap-2">
        {(["all", "VISIBLE", "HIDDEN"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium transition-colors",
              filter === f
                ? "bg-primary text-white shadow-sm"
                : "bg-surface text-text-muted hover:text-text border border-border-subtle"
            )}
          >
            {f === "all" ? "Todas" : f === "VISIBLE" ? "Visibles" : "Ocultas"}
          </button>
        ))}
        <span className="ml-auto text-xs text-text-muted">
          {filtered.length} reseña{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-surface animate-pulse shadow-card" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && reviews.length === 0 && (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-card">
          <Star className="mx-auto h-12 w-12 text-text-muted mb-3" />
          <p className="font-semibold text-text">Sin reseñas aún</p>
          <p className="text-sm text-text-muted mt-1">
            Cuando tus clientes dejen valoraciones, aparecerán aquí.
          </p>
        </div>
      )}

      {!loading && filtered.length === 0 && reviews.length > 0 && (
        <div className="rounded-2xl bg-surface p-8 text-center shadow-card">
          <p className="text-sm text-text-muted">
            No hay reseñas en esta categoría.
          </p>
        </div>
      )}

      {/* Reviews list */}
      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((review) => (
            <div
              key={review.id}
              className={cn(
                "rounded-2xl bg-surface shadow-card overflow-hidden transition-opacity",
                review.status === "HIDDEN" && "opacity-60",
                actionLoading === review.id && "pointer-events-none opacity-50"
              )}
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  {/* Left: author + rating + comment */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StarRow rating={review.rating} />
                      <span className="text-xs font-semibold text-text">
                        {review.authorName ?? "Anónimo"}
                      </span>
                      <span className="text-xs text-text-muted">
                        · {formatDate(review.createdAt)}
                      </span>
                      <span
                        className={cn(
                          "ml-auto rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                          review.status === "VISIBLE"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        )}
                      >
                        {review.status === "VISIBLE" ? "Visible" : "Oculta"}
                      </span>
                    </div>

                    {review.comment && (
                      <p className="text-sm text-text leading-relaxed">{review.comment}</p>
                    )}
                    {!review.comment && (
                      <p className="text-xs text-text-muted italic">Sin comentario</p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex items-center gap-2 border-t border-border-subtle pt-3">
                  <button
                    onClick={() => toggleStatus(review)}
                    disabled={actionLoading === review.id}
                    className={cn(
                      "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors",
                      review.status === "VISIBLE"
                        ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        : "bg-green-50 text-green-700 hover:bg-green-100"
                    )}
                  >
                    {review.status === "VISIBLE" ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Ocultar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Mostrar
                      </>
                    )}
                  </button>

                  {confirmDelete === review.id ? (
                    <div className="flex items-center gap-2 ml-auto">
                      <span className="text-xs text-text-muted">¿Eliminar definitivamente?</span>
                      <button
                        onClick={() => deleteReview(review.id)}
                        className="rounded-xl bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
                      >
                        Sí, eliminar
                      </button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="rounded-xl bg-surface border border-border-subtle px-3 py-1.5 text-xs font-semibold text-text-muted hover:text-text transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(review.id)}
                      disabled={actionLoading === review.id}
                      className="ml-auto flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
