"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Bot, Check, Send, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

type PendingAction = {
  toolName: string;
  args: unknown;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  pendingAction?: PendingAction;
};

function renderMessage(content: string) {
  return content.split("\n").map((line, index) => (
    <span key={`${line}-${index}`}>
      {line}
      {index < content.split("\n").length - 1 && <br />}
    </span>
  ));
}

export function ReservbotDrawer() {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Soy Reservbot. Puedo ayudarte con turnos, servicios, clientes, disponibilidad y métricas del negocio.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const send = async (message: string, pendingActionConfirmation?: PendingAction) => {
    const trimmed = message.trim();
    if (!trimmed && !pendingActionConfirmation) return;

    setError(null);
    setLoading(true);
    if (trimmed) {
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", content: trimmed }]);
    }

    try {
      const res = await fetch("/api/admin/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          message: trimmed,
          pendingActionConfirmation,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Reservbot no pudo responder.");
      setConversationId(data.conversationId ?? conversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.message ?? "Listo.",
          pendingAction: data.pendingAction,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error en Reservbot.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = input;
    setInput("");
    send(value);
  };

  const quickPrompts = [
    "Mostrame los turnos de hoy",
    "Qué pendientes tengo?",
    "Resumen de la semana",
  ];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 hidden items-center gap-2 rounded-full bg-text px-4 py-3 text-sm font-semibold text-white shadow-2xl transition-transform hover:-translate-y-0.5 hover:bg-gray-800 lg:flex"
      >
        <Bot className="h-4 w-4" />
        Reservbot
      </button>

      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-text text-white shadow-2xl lg:hidden"
        aria-label="Abrir Reservbot"
      >
        <Bot className="h-5 w-5" />
      </button>

      <div
        className={cn(
          "fixed inset-0 z-50 bg-black/40 transition-opacity",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setOpen(false)}
      />
      <aside
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-surface shadow-2xl transition-transform duration-300",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-text">Reservbot</h2>
              <p className="text-xs text-text-muted">Asistente interno PRO</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-text-muted hover:bg-surface-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((message) => (
            <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-primary text-white"
                    : "bg-background text-text ring-1 ring-border-subtle"
                )}
              >
                {renderMessage(message.content)}
                {message.pendingAction && (
                  <div className="mt-3 flex gap-2">
                    <button
                      disabled={loading}
                      onClick={() => send("Confirmo la acción.", message.pendingAction)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Confirmar
                    </button>
                    <button
                      disabled={loading}
                      onClick={() =>
                        setMessages((prev) => [
                          ...prev,
                          { id: crypto.randomUUID(), role: "assistant", content: "Acción cancelada. No hice cambios." },
                        ])
                      }
                      className="rounded-xl border border-border-subtle px-3 py-1.5 text-xs font-semibold text-text-muted hover:bg-surface-muted disabled:opacity-60"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-background px-3.5 py-2.5 text-sm text-text-muted ring-1 ring-border-subtle">
                Pensando...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 ring-1 ring-red-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="border-t border-border-subtle p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => send(prompt)}
                disabled={loading}
                className="rounded-full bg-background px-3 py-1.5 text-xs font-medium text-text-muted ring-1 ring-border-subtle hover:text-text disabled:opacity-60"
              >
                {prompt}
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Preguntale algo a Reservbot..."
              className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary"
            />
            <button
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white hover:bg-primary-container disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
