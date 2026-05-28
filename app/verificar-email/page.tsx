"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle, ArrowRight } from "lucide-react";

function VerifyForm() {
  const params = useSearchParams();
  const initialEmail = params.get("email") ?? "";
  const callbackUrl = params.get("callbackUrl") ?? "";
  const router = useRouter();

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [showEmailFix, setShowEmailFix] = useState(false);
  const [currentEmail, setCurrentEmail] = useState(initialEmail);
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fixLoading, setFixLoading] = useState(false);
  const [fixError, setFixError] = useState<string | null>(null);
  const [fixSuccess, setFixSuccess] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  function handleChange(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    setError(null);
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    const next = [...digits];
    for (let i = 0; i < 6; i++) next[i] = text[i] ?? "";
    setDigits(next);
    inputRefs.current[Math.min(text.length, 5)]?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < 6) {
      setError("Ingresá los 6 dígitos del código");
      return;
    }
    setError(null);
    setLoading(true);

    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Código incorrecto");
      setLoading(false);
      return;
    }

    setVerified(true);
  }

  async function handleContinue() {
    const loginUrl = callbackUrl ? `/login?verified=1&callbackUrl=${encodeURIComponent(callbackUrl)}` : "/login?verified=1";
    router.push(loginUrl);
  }

  async function handleEmailFix(e: React.FormEvent) {
    e.preventDefault();
    setFixError(null);
    setFixSuccess(null);
    setFixLoading(true);

    try {
      const res = await fetch("/api/auth/change-unverified-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentEmail, newEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo cambiar el email.");

      setEmail(data.email);
      setCurrentEmail(data.email);
      setNewEmail("");
      setPassword("");
      setDigits(["", "", "", "", "", ""]);
      setShowEmailFix(false);
      setFixSuccess("Listo. Enviamos un nuevo codigo al email corregido.");
    } catch (e) {
      setFixError(e instanceof Error ? e.message : "No se pudo cambiar el email.");
    } finally {
      setFixLoading(false);
    }
  }

  if (!email) {
    return (
      <div className="text-center">
        <p className="text-sm text-text-muted">Enlace inválido.</p>
        <Link href="/registro" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
          Volver al registro
        </Link>
      </div>
    );
  }

  if (verified) {
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle className="h-9 w-9 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-black text-text">¡Cuenta verificada!</h1>
          <p className="mt-2 text-sm text-text-muted">Tu email fue confirmado. Ya podés ingresar.</p>
        </div>
        <button
          onClick={handleContinue}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container px-6 py-3 text-sm font-bold text-white shadow-card transition-opacity hover:opacity-90"
        >
          Ir a iniciar sesión
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <h1 className="text-xl font-black text-text">Verificá tu email</h1>
        <p className="mt-2 text-sm text-text-muted">
          Enviamos un código de 6 dígitos a<br />
          <span className="font-semibold text-text">{email}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* 6-digit inputs */}
        <div className="flex justify-center gap-2" onPaste={handlePaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`h-14 w-11 rounded-xl border-2 bg-background text-center text-xl font-black text-text outline-none transition-all
                ${d ? "border-primary" : "border-border-subtle"}
                ${error ? "border-red-400" : ""}
                focus:border-primary focus:ring-2 focus:ring-primary/10`}
            />
          ))}
        </div>

        {error && (
          <p className="text-center text-sm text-red-500">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading || digits.join("").length < 6}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container py-3.5 text-sm font-bold text-white shadow-card transition-all disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Verificando...
            </>
          ) : (
            "Verificar cuenta"
          )}
        </button>
      </form>

      <p className="text-center text-xs text-text-muted">
        El código expira en 15 minutos. ¿No llegó?{" "}
        <Link href="/registro" className="font-semibold text-primary hover:underline">
          Registrate de nuevo
        </Link>
      </p>

      {fixSuccess && (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-center text-xs font-medium text-green-700">
          {fixSuccess}
        </p>
      )}

      <div className="border-t border-border-subtle pt-4">
        <button
          type="button"
          onClick={() => {
            setShowEmailFix((v) => !v);
            setFixError(null);
            setFixSuccess(null);
          }}
          className="w-full text-center text-xs font-semibold text-primary hover:underline"
        >
          Escribi mal mi correo
        </button>

        {showEmailFix && (
          <form onSubmit={handleEmailFix} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-text-muted">Email escrito en el registro</label>
              <input
                type="email"
                value={currentEmail}
                onChange={(e) => setCurrentEmail(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-text-muted">Nuevo email correcto</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-text-muted">Contrasena</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contrasena"
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>

            {fixError && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-xs font-medium text-red-600">
                {fixError}
              </p>
            )}

            <button
              type="submit"
              disabled={fixLoading}
              className="w-full rounded-xl border border-primary/20 bg-primary-soft py-3 text-sm font-bold text-primary transition-all hover:bg-primary hover:text-white disabled:opacity-50"
            >
              {fixLoading ? "Enviando..." : "Corregir email y reenviar codigo"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function VerificarEmailPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Image src="/LogoCitalo.png" alt="Citalo" width={130} height={52} className="object-contain" />
        </div>
        <div className="rounded-2xl bg-surface p-8 shadow-card">
          <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-primary-soft" />}>
            <VerifyForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

