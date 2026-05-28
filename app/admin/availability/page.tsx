"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Clock, Plus, Trash2, AlertCircle, Check, X, CalendarDays, RefreshCw } from "lucide-react";

type Availability = {
  id: string;
  staffId: string;
  dayOfWeek: number | null;
  date: string | null;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  isActive: boolean;
  staffMember?: { user: { name: string | null } };
};

const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const DAYS_FULL = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function Toast({ message, type, onClose }: { message: string; type: "success" | "error"; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={cn(
      "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-xl text-sm font-medium",
      type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
    )}>
      {type === "success" ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
      {message}
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}

type StaffMember = { id: string; user: { name: string | null } };

type SlotFormProps = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing?: Availability | null;
  isOwner: boolean;
  staffList: StaffMember[];
};

function SlotModal({ open, onClose, onSaved, editing, isOwner, staffList }: SlotFormProps) {
  const [type, setType] = useState<"recurring" | "specific">("recurring");
  const [dayOfWeek, setDayOfWeek] = useState("1");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editing) {
      setType(editing.isRecurring ? "recurring" : "specific");
      setDayOfWeek(editing.dayOfWeek?.toString() ?? "1");
      setDate(editing.date ?? "");
      setStartTime(editing.startTime);
      setEndTime(editing.endTime);
      setSelectedStaffId(editing.staffId);
    } else {
      setType("recurring");
      setDayOfWeek("1");
      setDate("");
      setStartTime("09:00");
      setEndTime("17:00");
      setSelectedStaffId(staffList[0]?.id ?? "");
    }
    setError(null);
  }, [editing, open, staffList]);

  const handleSubmit = async () => {
    setError(null);
    if (type === "specific" && !date) { setError("Seleccioná una fecha."); return; }
    if (startTime >= endTime) { setError("La hora de fin debe ser posterior a la de inicio."); return; }

    setSubmitting(true);
    try {
      const base = type === "recurring"
        ? { dayOfWeek: parseInt(dayOfWeek), isRecurring: true, date: null, startTime, endTime, isActive: true }
        : { date, isRecurring: false, dayOfWeek: null, startTime, endTime, isActive: true };

      const payload = editing
        ? { ...base, ...(isOwner && selectedStaffId ? { staffId: selectedStaffId } : {}) }
        : { ...base, ...(isOwner && selectedStaffId ? { targetStaffId: selectedStaffId } : {}) };

      const url = editing ? `/api/availability/${editing.id}` : "/api/availability";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al guardar.");
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-surface shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
          <h2 className="text-sm font-semibold text-text">{editing ? "Editar horario" : "Nuevo horario"}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-surface-muted transition-colors">
            <X className="h-4 w-4 text-text-muted" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          {/* Selector de profesional (solo owner) */}
          {isOwner && staffList.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Profesional</label>
              <select
                value={selectedStaffId}
                onChange={e => setSelectedStaffId(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
              >
                {staffList.map(s => (
                  <option key={s.id} value={s.id}>{s.user.name ?? "Sin nombre"}</option>
                ))}
              </select>
            </div>
          )}

          {/* Type toggle */}
          <div className="flex rounded-xl bg-background p-1 gap-1">
            <button
              type="button"
              onClick={() => setType("recurring")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors",
                type === "recurring" ? "bg-surface shadow text-text" : "text-text-muted hover:text-text"
              )}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Recurrente
            </button>
            <button
              type="button"
              onClick={() => setType("specific")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors",
                type === "specific" ? "bg-surface shadow text-text" : "text-text-muted hover:text-text"
              )}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Fecha específica
            </button>
          </div>

          {/* Day / date selector */}
          {type === "recurring" ? (
            <div>
              <label className="block text-xs font-medium text-text mb-2">Día de la semana</label>
              <div className="grid grid-cols-7 gap-1">
                {DAYS.map((d, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setDayOfWeek(i.toString())}
                    className={cn(
                      "rounded-lg py-2 text-xs font-medium transition-colors",
                      dayOfWeek === i.toString()
                        ? "bg-primary text-white"
                        : "bg-background text-text-muted hover:bg-primary-soft hover:text-primary"
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Fecha</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
              />
            </div>
          )}

          {/* Time range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Hora inicio</label>
              <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text mb-1.5">Hora fin</label>
              <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-sm text-text outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-border-subtle flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-border-subtle py-2.5 text-sm font-medium text-text-muted hover:bg-surface-muted transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />Guardando...</> : editing ? "Actualizar" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAvailabilityPage() {
  const { data: session } = useSession();
  const isOwner = (session?.user as { role?: string })?.role === "BUSINESS_OWNER";

  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Availability | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/availability");
    const data = await res.json();
    setAvailabilities(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!isOwner) return;
    fetch("/api/staff")
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data)) setStaffList(data); });
  }, [isOwner]);

  const toggleActive = async (a: Availability) => {
    setToggling(a.id);
    try {
      const res = await fetch(`/api/availability/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !a.isActive }),
      });
      if (!res.ok) throw new Error();
      setAvailabilities(prev => prev.map(x => x.id === a.id ? { ...x, isActive: !x.isActive } : x));
    } catch {
      setToast({ message: "Error al cambiar estado.", type: "error" });
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/availability/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setAvailabilities(prev => prev.filter(a => a.id !== id));
      setToast({ message: "Horario eliminado.", type: "success" });
    } catch {
      setToast({ message: "Error al eliminar.", type: "error" });
    } finally {
      setDeleting(null);
    }
  };

  const recurring = availabilities.filter(a => a.isRecurring).sort((a, b) => (a.dayOfWeek ?? 0) - (b.dayOfWeek ?? 0));
  const specific = availabilities.filter(a => !a.isRecurring).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));

  // Group recurring by day
  const recurringByDay: Record<number, Availability[]> = {};
  recurring.forEach(a => {
    const d = a.dayOfWeek ?? 0;
    if (!recurringByDay[d]) recurringByDay[d] = [];
    recurringByDay[d].push(a);
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text">Disponibilidad</h1>
          <p className="text-sm text-text-muted">Configurá tus horarios de atención</p>
        </div>
        <button
          onClick={() => { setEditing(null); setModalOpen(true); }}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-container transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo horario
        </button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[0,1,2].map(i => <div key={i} className="h-20 rounded-2xl bg-surface animate-pulse shadow-card" />)}
        </div>
      )}

      {/* Weekly schedule visual */}
      {!loading && (
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border-subtle">
            <RefreshCw className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-text">Horarios semanales</h2>
          </div>
          <div className="divide-y divide-border-subtle">
            {[1,2,3,4,5,6,0].map(day => {
              const slots = recurringByDay[day] ?? [];
              const hasActive = slots.some(s => s.isActive);
              return (
                <div key={day} className={cn("flex items-start gap-4 px-5 py-3.5", !hasActive && slots.length === 0 && "opacity-50")}>
                  <div className="w-20 shrink-0 pt-0.5">
                    <p className={cn("text-sm font-medium", hasActive ? "text-text" : "text-text-muted")}>{DAYS_FULL[day]}</p>
                  </div>
                  <div className="flex-1 flex flex-wrap gap-2">
                    {slots.length === 0 && (
                      <span className="text-xs text-text-muted italic">Sin horario</span>
                    )}
                    {slots.map(slot => (
                      <div
                        key={slot.id}
                        className={cn(
                          "flex items-center gap-2 rounded-xl border px-3 py-1.5",
                          slot.isActive ? "border-primary/30 bg-primary-soft" : "border-border-subtle bg-background"
                        )}
                      >
                        <Clock className={cn("h-3 w-3 shrink-0", slot.isActive ? "text-primary" : "text-text-muted")} />
                        <span className={cn("text-xs font-medium", slot.isActive ? "text-primary" : "text-text-muted")}>
                          {slot.startTime} – {slot.endTime}
                        </span>
                        {slot.staffMember?.user?.name && (
                          <span className="rounded-full bg-white/70 border border-primary/20 px-2 py-0.5 text-[10px] font-medium text-primary/70 leading-none">
                            {slot.staffMember.user.name.split(" ")[0]}
                          </span>
                        )}
                        <button
                          onClick={() => toggleActive(slot)}
                          disabled={toggling === slot.id}
                          className={cn(
                            "ml-1 rounded-full w-4 h-4 border transition-colors shrink-0",
                            slot.isActive ? "bg-primary border-primary" : "bg-transparent border-border-subtle"
                          )}
                        >
                          {slot.isActive && <Check className="h-2.5 w-2.5 text-white m-auto" />}
                        </button>
                        <button
                          onClick={() => { setEditing(slot); setModalOpen(true); }}
                          className="text-text-muted hover:text-text transition-colors"
                        >
                          <span className="text-[10px]">✎</span>
                        </button>
                        <button
                          onClick={() => handleDelete(slot.id)}
                          disabled={deleting === slot.id}
                          className="text-text-muted hover:text-red-500 transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => { setEditing(null); setModalOpen(true); }}
                      className="flex items-center gap-1 rounded-xl border border-dashed border-border-subtle px-2.5 py-1.5 text-xs text-text-muted hover:border-primary hover:text-primary transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                      Agregar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Specific dates */}
      {!loading && (
        <div className="rounded-2xl bg-surface shadow-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold text-text">Excepciones / fechas específicas</h2>
            </div>
            <span className="text-xs text-text-muted">{specific.length} configuradas</span>
          </div>

          {specific.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-text-muted">No hay fechas específicas configuradas.</p>
              <p className="text-xs text-text-muted mt-1">Usá excepciones para fechas fuera de lo habitual o días no laborables.</p>
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {specific.map(slot => (
                <div key={slot.id} className="flex items-center justify-between px-5 py-3.5 gap-4">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                      slot.isActive ? "bg-primary-soft text-primary" : "bg-surface-muted text-text-muted"
                    )}>
                      {slot.date ? new Date(slot.date + "T00:00:00").getDate() : "?"}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-text">
                        {slot.date
                          ? new Date(slot.date + "T00:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })
                          : "—"}
                      </p>
                      <p className="text-xs text-text-muted">
                        {slot.startTime} – {slot.endTime}
                        {slot.staffMember?.user?.name && (
                          <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary">
                            {slot.staffMember.user.name.split(" ")[0]}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "rounded-full px-2.5 py-1 text-[10px] font-medium",
                      slot.isActive ? "bg-green-100 text-green-700" : "bg-surface-muted text-text-muted"
                    )}>
                      {slot.isActive ? "Activo" : "Inactivo"}
                    </span>
                    <button
                      onClick={() => toggleActive(slot)}
                      disabled={toggling === slot.id}
                      className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text transition-colors"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => { setEditing(slot); setModalOpen(true); }}
                      className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-text transition-colors"
                    >
                      <span className="text-xs">✎</span>
                    </button>
                    <button
                      onClick={() => handleDelete(slot.id)}
                      disabled={deleting === slot.id}
                      className="rounded-lg p-1.5 text-text-muted hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <SlotModal
        open={modalOpen}
        editing={editing}
        isOwner={isOwner}
        staffList={staffList}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onSaved={() => { load(); setToast({ message: editing ? "Horario actualizado." : "Horario guardado.", type: "success" }); }}
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
