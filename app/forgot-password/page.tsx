"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, ArrowRight, CheckCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al enviar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Link href="/"><Image src="/LogoCitalo.png" alt="Citalo" width={140} height={56} className="object-contain" /></Link>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-container shadow-md shadow-primary/20">
            <Mail className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text">Olvidé mi contraseña</h1>
            <p className="text-sm text-text-muted">Te enviamos un enlace de recuperación</p>
          </div>
        </div>

        {done ? (
          <div className="rounded-2xl bg-green-50 border border-green-200 px-6 py-8 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-3" />
            <p className="font-semibold text-green-800 text-lg">¡Email enviado!</p>
            <p className="mt-1 text-sm text-green-600">
              Si tu email está registrado, recibirás un enlace para restablecer tu contraseña. Revisá también la carpeta de spam.
            </p>
            <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
              Volver al login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-text-muted leading-relaxed">
              Ingresá tu email y te enviamos un enlace para restablecer tu contraseña.
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  className="w-full rounded-xl border border-border-subtle bg-background pl-10 pr-3.5 py-3 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  placeholder="tu@email.com"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/20 hover:shadow-xl transition-all disabled:opacity-60"
            >
              {loading ? (
                <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Enviando...</>
              ) : (
                <><ArrowRight className="h-4 w-4" />Enviar enlace</>
              )}
            </button>

            <p className="text-center text-sm text-text-muted">
              <Link href="/login" className="font-semibold text-primary hover:underline">Volver al login</Link>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}

