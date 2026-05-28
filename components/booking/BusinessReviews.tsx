"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageSquare, Send, Star } from "lucide-react";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  rating: number;
  authorName: string | null;
  comment: string | null;
  createdAt: string;
};

type ReviewSummary = {
  average: number;
  total: number;
  reviews: Review[];
};

const EMPTY_SUMMARY: ReviewSummary = {
  average: 0,
  total: 0,
  reviews: [],
};

function Stars({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const rounded = Math.round(rating);
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn(
            size === "md" ? "h-5 w-5" : "h-3.5 w-3.5",
            value <= rounded ? "fill-amber-400 text-amber-400" : "fill-transparent text-gray-300"
          )}
        />
      ))}
    </div>
  );
}

function formatReviewDate(value: string) {
  return new Date(value).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
}

export function BusinessReviews({ slug }: { slug: string }) {
  const [summary, setSummary] = useState<ReviewSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeRating = hoverRating || rating;
  const averageLabel = useMemo(() => summary.average.toFixed(1), [summary.average]);

  async function loadReviews() {
    setLoading(true);
    try {
      const res = await fetch(`/api/businesses/${slug}/reviews`);
      if (!res.ok) return;
      const data = await res.json();
      setSummary({
        average: typeof data.average === "number" ? data.average : 0,
        total: typeof data.total === "number" ? data.total : 0,
        reviews: Array.isArray(data.reviews) ? data.reviews : [],
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (rating < 1 || rating > 5) {
      setError("Elegí una cantidad de estrellas.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/businesses/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          authorName,
          comment,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo guardar la valoración.");
      }

      setRating(0);
      setHoverRating(0);
      setAuthorName("");
      setComment("");
      setWebsite("");
      setSuccess("Gracias por tu valoración.");
      await loadReviews();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la valoración.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-5 rounded-2xl bg-white p-5 shadow-card ring-1 ring-black/[0.04]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text">Valoraciones</h2>
              <p className="text-xs text-text-muted">
                {loading
                  ? "Cargando reseñas..."
                  : summary.total > 0
                    ? `${summary.total} valoración${summary.total === 1 ? "" : "es"}`
                    : "Sé el primero en valorar"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3">
          <div className="text-right">
            <p className="text-2xl font-black leading-none text-amber-600">{averageLabel}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">promedio</p>
          </div>
          <Stars rating={summary.average} size="md" />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          {loading ? (
            [0, 1].map((item) => (
              <div key={item} className="h-20 animate-pulse rounded-xl bg-background" />
            ))
          ) : summary.reviews.length > 0 ? (
            summary.reviews.map((review) => (
              <article key={review.id} className="rounded-xl border border-border-subtle bg-background px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text">
                      {review.authorName ?? "Cliente"}
                    </p>
                    <Stars rating={review.rating} />
                  </div>
                  <span className="shrink-0 text-[11px] text-text-muted">
                    {formatReviewDate(review.createdAt)}
                  </span>
                </div>
                {review.comment && (
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">{review.comment}</p>
                )}
              </article>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-border-subtle bg-background px-4 py-8 text-center">
              <MessageSquare className="mx-auto mb-2 h-7 w-7 text-text-muted" />
              <p className="text-sm font-semibold text-text">Todavía no hay valoraciones</p>
              <p className="mt-1 text-xs text-text-muted">Tu experiencia puede ayudar a otros clientes.</p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border border-border-subtle bg-background p-4">
          <p className="text-sm font-bold text-text">Dejá tu valoración</p>

          <div className="mt-3 flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                onMouseEnter={() => setHoverRating(value)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-amber-400 transition-colors hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
                aria-label={`${value} estrella${value === 1 ? "" : "s"}`}
              >
                <Star
                  className={cn(
                    "h-6 w-6",
                    value <= activeRating ? "fill-amber-400 text-amber-400" : "fill-transparent text-gray-300"
                  )}
                />
              </button>
            ))}
          </div>

          <input
            value={authorName}
            onChange={(event) => setAuthorName(event.target.value)}
            maxLength={80}
            placeholder="Tu nombre (opcional)"
            className="mt-3 w-full rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-sm text-text outline-none transition-colors focus:border-primary"
          />

          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={300}
            placeholder="Comentario (opcional)"
            rows={3}
            className="mt-2 w-full resize-none rounded-xl border border-border-subtle bg-white px-3 py-2.5 text-sm text-text outline-none transition-colors focus:border-primary"
          />

          <input
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {error && (
            <div className="mt-3 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Enviar valoración
          </button>
        </form>
      </div>
    </section>
  );
}
