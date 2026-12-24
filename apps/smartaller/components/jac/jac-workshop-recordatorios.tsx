"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Phone,
  Search,
  X,
} from "lucide-react";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import {
  confirmarRecordatorioAction,
  updateRecordatorioEstadoAction,
} from "@/app/actions/recordatorios";
import {
  JAC_RECORDATORIO_ESTADO_META,
  JAC_RECORDATORIO_GRUPOS,
  addMonths,
  computeKpis,
  countPills,
  filterRecordatoriosBase,
  formatDiaMesCorto,
  formatDiaSemanaCorto,
  formatFechaCortaVe,
  formatMesAnio,
  formatRelativoRecordatorio,
  matchesPill,
  monthGrid,
  type JacRecordatorioEstado,
  type JacRecordatorioFiltro,
  type JacRecordatorioItem,
  type JacRecordatoriosData,
} from "@/lib/brand/jac-taller-recordatorios";
import { toCaracasDateKey } from "@/lib/brand/jac-taller-inicio";

type ViewMode = "agenda" | "calendario";

const VIEW_STORAGE_KEY = "jac-recordatorios-vista";
const CARD = "rounded-[18px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

type Props = {
  data: JacRecordatoriosData;
  previewMode?: boolean;
};

function isViewMode(value: unknown): value is ViewMode {
  return value === "agenda" || value === "calendario";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0 || name === "Sin propietario registrado") return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTelefono(tel: string | null): string {
  if (!tel) return "Sin teléfono registrado";
  const d = tel.replace(/\D/g, "");
  if (d.length === 11) return d.slice(0, 4) + " " + d.slice(4, 7) + " " + d.slice(7);
  return tel;
}

function kmLabel(km: number | null): string {
  if (km == null) return "Sin registrar";
  return Math.round(km).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " km";
}

function Chip({ label, bg, fg }: { label: string; bg: string; fg: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-none"
      style={{ backgroundColor: bg, color: fg }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: fg }} />
      {label}
    </span>
  );
}

function EstadoChip({ estado }: { estado: JacRecordatorioEstado }) {
  const m = JAC_RECORDATORIO_ESTADO_META[estado];
  return <Chip label={m.label} bg={m.bg} fg={m.fg} />;
}

function ConfirmacionChip({ item, disponible }: { item: JacRecordatorioItem; disponible: boolean }) {
  if (!disponible) return <Chip label="Sin información" bg="#eef0f5" fg="#5b5b66" />;
  return item.confirmadoAt ? (
    <Chip label="Confirmada" bg="#e6f6ec" fg="#1f8a4c" />
  ) : (
    <Chip label="Sin confirmar" bg="#eef0f5" fg="#5b5b66" />
  );
}

function PlateBadge({ placa }: { placa: string }) {
  return (
    <span className="inline-block shrink-0 rounded-md border border-[#dde0e8] bg-white px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#1c1c22]">
      {placa}
    </span>
  );
}

function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={
        "inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.6px] transition " +
        (checked ? "border-[#1c1c22] bg-[#1c1c22] text-white" : "border-[#c9ccd6] bg-white text-transparent")
      }
    >
      <Check className="h-3 w-3" strokeWidth={3} />
    </button>
  );
}

/* Iconos duotono */
function DuoBell({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3a6 6 0 0 0-6 6v3.4l-1.6 3.1A1 1 0 0 0 5.3 17h13.4a1 1 0 0 0 .9-1.5L18 12.4V9a6 6 0 0 0-6-6z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9.6 19.2a2.5 2.5 0 0 0 4.8 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function DuoClock({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function DuoCalendar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="17" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" />
      <path d="M8 2.5v3M16 2.5v3M3 9.5h18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}
function DuoAlert({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M10.3 4.2 2.9 17.3A2 2 0 0 0 4.6 20.3h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 9.5v4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="16.6" r="1" fill="currentColor" />
    </svg>
  );
}
function DuoSend({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8 21 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
function DuoCheck({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" />
      <path d="m8 12.3 2.7 2.7L16.2 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function DuoWrench({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3.2a8.6 8.6 0 0 0-7.4 13l-1.1 4.1 4.2-1.1A8.6 8.6 0 1 0 12 3.2z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9.3 7.9c.3-.1.6 0 .8.3l.8 1.6c.1.3.1.5-.1.7l-.5.6c.6 1.2 1.5 2.1 2.7 2.7l.6-.5c.2-.2.5-.2.7-.1l1.6.8c.3.2.4.5.3.8-.3.9-1.1 1.4-2 1.3-2.9-.4-5.3-2.8-5.7-5.7-.1-.9.4-1.7.8-2.5z" fill="currentColor" />
    </svg>
  );
}

const GRUPO_TONO: Record<string, { bg: string; fg: string }> = {
  vencidos: { bg: "#fde8ea", fg: "#c8141c" },
  hoy: { bg: "#fff3d8", fg: "#c48412" },
  semana: { bg: "#e5f5f6", fg: "#0e7c86" },
  proximos: { bg: "#e8eefe", fg: "#3b5bdb" },
};

const SIN_TELEFONO =
  "Este vehículo no tiene un teléfono registrado para su propietario. Regístrelo en la ficha del vehículo para poder enviar el recordatorio.";
const PREVIEW_AVISO = "En la vista previa los cambios no se guardan.";

export function JacWorkshopRecordatorios({ data, previewMode = false }: Props) {
  const router = useRouter();
  const [view, setView] = useState<ViewMode>("agenda");
  const [query, setQuery] = useState("");
  const [estado, setEstado] = useState<"todos" | JacRecordatorioEstado>("todos");
  const [confirmacion, setConfirmacion] = useState<"todas" | "confirmadas" | "sin">("todas");
  const [pill, setPill] = useState<JacRecordatorioFiltro>("todos");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [queue, setQueue] = useState<JacRecordatorioItem[] | null>(null);
  const [queueIndex, setQueueIndex] = useState(0);
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const [pending, startTransition] = useTransition();
  const hoyYear = Number(data.hoy.slice(0, 4));
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>({
    year: hoyYear,
    month: Number(data.hoy.slice(5, 7)),
  });
  const [calDay, setCalDay] = useState<string>(data.hoy);

  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("vista");
      if (isViewMode(fromUrl)) {
        setView(fromUrl);
        return;
      }
      const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
      if (isViewMode(stored)) setView(stored);
    } catch {
      /* almacenamiento no disponible */
    }
  }, []);

  function changeView(next: ViewMode) {
    setView(next);
    setMobileDetail(false);
    setNotice(null);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
      const url = new URL(window.location.href);
      url.searchParams.set("vista", next);
      window.history.replaceState(window.history.state, "", url.toString());
    } catch {
      /* almacenamiento no disponible */
    }
  }

  const base = useMemo(
    () => filterRecordatoriosBase(data.items, { query, estado, confirmacion }),
    [data.items, query, estado, confirmacion]
  );
  const counts = useMemo(() => countPills(base), [base]);
  const filtered = useMemo(() => base.filter((i) => matchesPill(i, pill)), [base, pill]);
  const kpis = useMemo(() => computeKpis(data.items), [data.items]);

  const active: JacRecordatorioItem | null =
    filtered.find((i) => i.id === selectedId) ??
    filtered.find((i) => i.abierto) ??
    filtered[0] ??
    null;

  const checkedItems = useMemo(
    () => data.items.filter((i) => checked.has(i.id)),
    [data.items, checked]
  );

  function toggleChecked(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectItem(id: string, openDetail = false) {
    setSelectedId(id);
    setNotice(null);
    if (openDetail) setMobileDetail(true);
  }

  function openWhatsApp(item: JacRecordatorioItem) {
    if (!item.whatsappUrl) {
      setNotice(SIN_TELEFONO);
      return false;
    }
    setNotice(null);
    window.open(item.whatsappUrl, "_blank", "noopener,noreferrer");
    return true;
  }

  function startQueue(items: JacRecordatorioItem[]) {
    if (items.length === 0) {
      setNotice("Seleccione al menos un recordatorio para preparar los mensajes.");
      return;
    }
    setNotice(null);
    setQueue(items);
    setQueueIndex(0);
    setOpened(new Set());
  }

  function startAllQueue() {
    const hoy = data.items.filter((i) => i.abierto && i.grupo === "hoy");
    const target = checkedItems.length > 0 ? checkedItems : hoy.length > 0 ? hoy : data.items.filter((i) => i.abierto);
    startQueue(target);
  }

  function changeEstado(item: JacRecordatorioItem, nuevo: "completado" | "cancelado" | "pendiente") {
    if (previewMode) {
      setNotice(PREVIEW_AVISO);
      return;
    }
    startTransition(async () => {
      const res = await updateRecordatorioEstadoAction({ recordatorioId: item.id, estado: nuevo });
      if (!res.ok) {
        setNotice(res.error ?? "No se pudo actualizar el recordatorio. Inténtelo nuevamente.");
        return;
      }
      setNotice(
        nuevo === "completado"
          ? "El recordatorio quedó marcado como completado."
          : nuevo === "cancelado"
            ? "El recordatorio quedó cancelado."
            : "El recordatorio volvió a quedar pendiente."
      );
      router.refresh();
    });
  }

  function confirmar(item: JacRecordatorioItem) {
    if (previewMode) {
      setNotice(PREVIEW_AVISO);
      return;
    }
    startTransition(async () => {
      const res = await confirmarRecordatorioAction({ recordatorioId: item.id });
      if (!res.ok) {
        setNotice(res.error ?? "No se pudo guardar la confirmación de la cita. Inténtelo nuevamente.");
        return;
      }
      setNotice("La cita quedó marcada como confirmada.");
      router.refresh();
    });
  }

  const kpiCards = [
    { label: "Vencidos", value: kpis.vencidos, sub: kpis.vencidos === 0 ? "Sin recordatorios atrasados" : "Requieren su atención", bg: "#fde8ea", fg: "#c8141c", icon: <DuoAlert /> },
    { label: "Para hoy", value: kpis.hoy, sub: "Programados para hoy", bg: "#fff3d8", fg: "#c48412", icon: <DuoClock /> },
    { label: "Esta semana", value: kpis.semana, sub: "En los próximos 7 días", bg: "#e5f5f6", fg: "#0e7c86", icon: <DuoCalendar /> },
    { label: "Pendientes", value: kpis.pendientes, sub: "Recordatorios por atender", bg: "#e8eefe", fg: "#3b5bdb", icon: <DuoBell /> },
  ];

  const pills: { key: JacRecordatorioFiltro; label: string }[] = [
    { key: "todos", label: "Todos" },
    { key: "vencidos", label: "Vencidos" },
    { key: "hoy", label: "Para hoy" },
    { key: "semana", label: "Esta semana" },
    { key: "proximos", label: "Próximos" },
    { key: "completados", label: "Completados" },
  ];
  if (counts.cancelados > 0 || pill === "cancelados") pills.push({ key: "cancelados", label: "Cancelados" });

  const refYear = hoyYear;

  function fechaCorta(item: JacRecordatorioItem): string {
    return item.dias === 0 ? "Hoy" : formatDiaMesCorto(item.fecha, refYear);
  }

  /* ---------- Lista de la agenda ---------- */
  function renderAgendaList() {
    const sections: { key: string; label: string; rows: JacRecordatorioItem[]; empty?: string }[] = [];
    if (pill === "todos" || pill === "vencidos" || pill === "hoy" || pill === "semana" || pill === "proximos") {
      for (const g of JAC_RECORDATORIO_GRUPOS) {
        if (pill !== "todos" && pill !== g.key) continue;
        const rows = filtered.filter((i) => i.grupo === g.key);
        if (g.key === "vencidos" && rows.length === 0 && pill !== "vencidos" && pill !== "todos") continue;
        sections.push({
          key: g.key,
          label: g.label,
          rows,
          empty: g.key === "vencidos" && rows.length === 0 ? "Ninguno" : rows.length === 0 ? "Ninguno" : undefined,
        });
      }
      const cerrados = filtered.filter((i) => !i.abierto);
      if (pill === "todos" && cerrados.length > 0) {
        sections.push({ key: "cerrados", label: "Completados y cancelados", rows: cerrados });
      }
    } else {
      sections.push({ key: pill, label: pill === "completados" ? "Completados" : "Cancelados", rows: filtered });
    }

    return (
      <div className={CARD + " flex min-h-0 flex-col overflow-hidden"}>
        <div className="flex items-center gap-2.5 border-b border-[#eef0f4] px-4 py-3">
          <Checkbox
            checked={filtered.length > 0 && filtered.every((i) => checked.has(i.id))}
            onChange={() => {
              const all = filtered.length > 0 && filtered.every((i) => checked.has(i.id));
              setChecked((prev) => {
                const next = new Set(prev);
                for (const i of filtered) {
                  if (all) next.delete(i.id);
                  else next.add(i.id);
                }
                return next;
              });
            }}
            label="Seleccionar todos los recordatorios visibles"
          />
          <h2 className="whitespace-nowrap text-[15px] font-bold tracking-[-0.02em]">Agenda de recordatorios</h2>
          <span className="text-[12px] font-semibold leading-tight text-[#6a6a74]">
            {filtered.length} {filtered.length === 1 ? "recordatorio" : "recordatorios"} · Por fecha
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {data.cargaFallida ? (
            <p className="px-3 py-10 text-center text-[13px] text-[#6a6a74]">
              No fue posible cargar los recordatorios en este momento. Inténtelo nuevamente en unos minutos.
            </p>
          ) : data.items.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <p className="text-[13px] font-semibold text-[#3a3a44]">No hay recordatorios</p>
              <p className="mt-1 text-[12px] text-[#6a6a74]">Se generan al registrar cada mantenimiento.</p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="px-3 py-10 text-center text-[13px] text-[#6a6a74]">
              No hay recordatorios que coincidan con los filtros seleccionados.
            </p>
          ) : (
            sections.map((s) => (
              <div key={s.key}>
                <div className="flex items-center gap-2 px-2 pb-0.5 pt-2 text-[11px] font-bold uppercase tracking-[0.03em] text-[#6a6a74]">
                  {s.label}
                  <span className="rounded-full bg-[#eceef3] px-1.5 text-[#5b5b66]">{s.rows.length}</span>
                  {s.rows.length === 0 && (
                    <span className="font-semibold normal-case tracking-normal text-[#9a9aa4]">· Ninguno</span>
                  )}
                </div>
                {s.rows.map((r) => {
                  const act = active?.id === r.id;
                  return (
                    <div
                      key={r.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => selectItem(r.id, true)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          selectItem(r.id, true);
                        }
                      }}
                      className={
                        "flex cursor-pointer items-center gap-2.5 rounded-[14px] px-2 py-1.5 " +
                        (act ? "bg-[#f3f4f8] shadow-[inset_3px_0_0_#1c1c22]" : "hover:bg-[#f8f9fb]")
                      }
                    >
                      <Checkbox
                        checked={checked.has(r.id)}
                        onChange={() => toggleChecked(r.id)}
                        label={"Seleccionar el recordatorio de " + r.placa}
                      />
                      <span className="relative block h-[32px] w-[50px] shrink-0 overflow-hidden rounded-[8px] bg-[#eceef3]">
                        <JacCarPhoto modelo={r.modelo} alt="" sizes="50px" />
                      </span>
                      <span className="block min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13.5px] font-bold text-[#111114]">{r.modelo}</span>
                          <span className="shrink-0 text-right text-[12px] font-bold text-[#1c1c22]">
                            {fechaCorta(r)}
                            <small className="block text-[10.5px] font-semibold text-[#8a8a94]">
                              {r.dias === 0 ? formatDiaMesCorto(r.fecha, refYear) : formatRelativoRecordatorio(r.dias)}
                            </small>
                          </span>
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[12px] text-[#5b5b66]">
                          <PlateBadge placa={r.placa} />
                          <span className="truncate">{r.propietario}</span>
                          <span className="ml-auto">
                            <EstadoChip estado={r.estado} />
                          </span>
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-[#eef0f4] px-3.5 py-2">
          <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#e6f6ec] text-[#1f8a4c]">
            <WhatsAppIcon className="h-4 w-4" />
          </span>
          <span className="whitespace-nowrap text-[12.5px] font-bold">
            {checkedItems.length} {checkedItems.length === 1 ? "seleccionado" : "seleccionados"}
          </span>
          <span className="flex-1" />
          {checkedItems.length > 0 && (
            <button
              type="button"
              onClick={() => setChecked(new Set())}
              className="h-8 rounded-[10px] border-[1.5px] border-[#e1e3ea] bg-white px-3 text-[12px] font-bold"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            onClick={() => startQueue(checkedItems)}
            disabled={checkedItems.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-[#1c1c22] px-3 text-[12px] font-bold text-white disabled:opacity-40"
          >
            <WhatsAppIcon className="h-[15px] w-[15px]" />
            {checkedItems.length > 0 ? "Preparar " + String(checkedItems.length) + (checkedItems.length === 1 ? " mensaje" : " mensajes") : "Preparar mensajes"}
          </button>
        </div>
      </div>
    );
  }

  /* ---------- Detalle ---------- */
  function renderDetail() {
    if (!active) {
      return (
        <div className={CARD + " flex min-h-[240px] items-center justify-center p-6 text-center text-[13px] text-[#6a6a74]"}>
          Seleccione un recordatorio para ver su detalle.
        </div>
      );
    }
    const r = active;
    const pasos = [
      {
        t: "Recordatorio creado",
        s: r.creadoFecha ? "Creado el " + formatFechaCortaVe(r.creadoFecha) + "." : "Se genera al registrar un mantenimiento.",
        bg: "#e8eefe",
        fg: "#3b5bdb",
        icon: <DuoBell className="h-3.5 w-3.5" />,
        off: false,
      },
      {
        t: r.estado === "completado" ? "Completado" : r.estado === "cancelado" ? "Cancelado" : JAC_RECORDATORIO_ESTADO_META[r.estado].label,
        s:
          "Programado para " +
          (r.dias === 0 ? "hoy, " : "") +
          formatFechaCortaVe(r.fecha) +
          ".",
        bg: r.estado === "cancelado" ? "#fde8ea" : "#fff3d8",
        fg: r.estado === "cancelado" ? "#c8141c" : "#c48412",
        icon: <DuoClock className="h-3.5 w-3.5" />,
        off: false,
        actual: r.abierto,
      },
      {
        t: "Aviso al propietario",
        s: r.estado === "enviado" ? "El envío automático quedó registrado como enviado." : "Sin envío registrado.",
        bg: r.estado === "enviado" ? "#e8eefe" : "#eceef3",
        fg: r.estado === "enviado" ? "#3b5bdb" : "#8a8a94",
        icon: <DuoSend className="h-3.5 w-3.5" />,
        off: r.estado !== "enviado",
      },
      {
        t: "Cita confirmada",
        s: !data.confirmacionDisponible
          ? "La confirmación no está disponible por ahora."
          : r.confirmadoAt
            ? "Confirmada el " + formatFechaCortaVe(toCaracasDateKey(r.confirmadoAt)) + "."
            : "Sin confirmación registrada.",
        bg: r.confirmadoAt ? "#e6f6ec" : "#eceef3",
        fg: r.confirmadoAt ? "#1f8a4c" : "#8a8a94",
        icon: <DuoCheck className="h-3.5 w-3.5" />,
        off: !r.confirmadoAt,
      },
    ];

    return (
      <div className="flex min-h-0 flex-col gap-2.5 lg:overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileDetail(false)}
          className="inline-flex items-center gap-1 self-start text-[13px] font-bold text-[#3b5bdb] lg:hidden"
        >
          <ChevronLeft className="h-4 w-4" /> Volver a la agenda
        </button>
        <div className={CARD + " flex flex-wrap items-center gap-4 px-4 py-3"}>
          <span className="relative block h-[76px] w-[124px] shrink-0 overflow-hidden rounded-[14px] bg-[#eceef3]">
            <JacCarPhoto modelo={r.modelo} alt="" sizes="124px" />
          </span>
          <div className="min-w-[200px] flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#6a6a74]">Recordatorio de servicio</p>
            <h2 className="mt-0.5 text-[21px] font-bold leading-tight tracking-[-0.03em]">{r.modelo}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-[#4a4a54]">
              <PlateBadge placa={r.placa} />
              {(r.anio || r.color) && <span>{[r.anio, r.color].filter(Boolean).join(" · ")}</span>}
              <EstadoChip estado={r.estado} />
              <ConfirmacionChip item={r} disponible={data.confirmacionDisponible} />
            </div>
          </div>
          <div className="flex shrink-0 gap-2 max-xl:w-full max-xl:justify-end">
            <Link
              href={"/dashboard/vehiculos/" + r.vehiculoId}
              className="inline-flex h-[38px] items-center gap-2 rounded-[11px] border-[1.5px] border-[#e1e3ea] bg-white px-3.5 text-[12.5px] font-bold"
            >
              <Car className="h-[15px] w-[15px]" /> Ver vehículo
            </Link>
            <button
              type="button"
              onClick={() => openWhatsApp(r)}
              className="inline-flex h-[38px] items-center gap-2 rounded-[11px] bg-[#1c1c22] px-3.5 text-[12.5px] font-bold text-white"
            >
              <WhatsAppIcon className="h-[15px] w-[15px]" /> Enviar recordatorio
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 md:grid-cols-2 lg:overflow-y-auto lg:content-start lg:auto-rows-max max-xl:md:grid-cols-1">
          <div className="flex flex-col gap-2.5">
            <div className={CARD + " px-4 py-3"}>
              <h3 className="text-[14px] font-bold tracking-[-0.02em]">Datos del recordatorio</h3>
              <dl className="mt-2 grid grid-cols-[1.35fr_0.8fr_0.7fr] gap-x-3 gap-y-2 max-xl:grid-cols-2">
                <div>
                  <dt className="whitespace-nowrap text-[11px] font-semibold text-[#6a6a74]">Fecha programada</dt>
                  <dd className="mt-0.5 whitespace-nowrap text-[13px] font-bold">
                    {r.dias === 0 ? "Hoy · " : ""}
                    {formatFechaCortaVe(r.fecha)}
                  </dd>
                </div>
                <div>
                  <dt className="whitespace-nowrap text-[11px] font-semibold text-[#6a6a74]">Km objetivo</dt>
                  <dd className="mt-0.5 whitespace-nowrap text-[13px] font-bold">{kmLabel(r.kmObjetivo)}</dd>
                </div>
                <div>
                  <dt className="whitespace-nowrap text-[11px] font-semibold text-[#6a6a74]">Estado</dt>
                  <dd className="mt-0.5 whitespace-nowrap text-[13px] font-bold">{JAC_RECORDATORIO_ESTADO_META[r.estado].label}</dd>
                </div>
                <div>
                  <dt className="whitespace-nowrap text-[11px] font-semibold text-[#6a6a74]">Odómetro</dt>
                  <dd className="mt-0.5 whitespace-nowrap text-[13px] font-bold">{kmLabel(r.km)}</dd>
                </div>
                <div className="min-w-0 max-xl:col-start-1">
                  <dt className="whitespace-nowrap text-[11px] font-semibold text-[#6a6a74]">Último servicio</dt>
                  <dd className={"mt-0.5 text-[13px] " + (r.ultimoServicio ? "font-bold" : "font-semibold text-[#9a9aa4]")} title={r.ultimoServicio?.descripcion}>
                    {r.ultimoServicio ? formatFechaCortaVe(r.ultimoServicio.fecha) : "Sin registrar"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="whitespace-nowrap text-[11px] font-semibold text-[#6a6a74]">Origen</dt>
                  <dd className={"mt-0.5 text-[13px] " + (r.origen ? "font-bold" : "font-semibold text-[#9a9aa4]")} title={r.origen?.descripcion}>
                    {r.origen ? formatFechaCortaVe(r.origen.fecha) : "Sin registrar"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className={CARD + " px-4 py-3"}>
              <h3 className="text-[14px] font-bold tracking-[-0.02em]">Propietario</h3>
              <div className="mt-2 flex items-center gap-3 rounded-[14px] bg-[#f8f9fb] px-2.5 py-2">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-[12.5px] font-bold text-white">
                  {initials(r.propietario)}
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold leading-tight">{r.propietario}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[12px] text-[#5b5b66]">
                    <Phone className="h-[13px] w-[13px]" /> {formatTelefono(r.telefono)}
                  </p>
                </div>
                {r.whatsappUrl && (
                  <span className="ml-auto flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-bold text-[#1f8a4c]">
                    <span className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#e6f6ec]">
                      <DuoCheck className="h-3.5 w-3.5" />
                    </span>
                    <span className="max-xl:sr-only">Teléfono registrado</span>
                  </span>
                )}
              </div>
            </div>

            <div className={CARD + " flex-1 px-4 py-3"}>
              <h3 className="text-[14px] font-bold tracking-[-0.02em]">Seguimiento</h3>
              <ol className="mt-2 flex flex-col">
                {pasos.map((p, idx) => (
                  <li key={p.t} className="relative flex gap-2.5 pb-2 last:pb-0">
                    {idx < pasos.length - 1 && (
                      <span className="absolute bottom-0 left-[12px] top-[24px] w-[2px] bg-[#eceef3]" />
                    )}
                    <span
                      className="relative z-[1] inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: p.bg, color: p.fg }}
                    >
                      {p.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={"flex items-center gap-2 text-[12.5px] font-bold " + (p.off ? "text-[#8a8a94]" : "")}>
                        {p.t}
                        {p.actual && <Chip label="Actual" bg="#fff3d8" fg="#a86f0a" />}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-[#6a6a74]">{p.s}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="flex min-h-0 flex-col gap-2.5">
            <div className={CARD + " flex flex-1 flex-col px-4 py-3"}>
              <h3 className="flex items-center justify-between text-[14px] font-bold tracking-[-0.02em]">
                Vista previa del mensaje <span className="text-[12px] font-semibold text-[#6a6a74]">WhatsApp</span>
              </h3>
              <p className="mt-2 whitespace-pre-line rounded-[14px] rounded-bl-[4px] bg-[#e6f6ec] px-3 py-2.5 text-[12px] font-medium leading-[1.5] text-[#1f3d2a]">
                {r.mensaje}
              </p>
              <div className="mt-1.5 flex justify-between text-[11px] text-[#8a8a94]">
                <span>Para: {formatTelefono(r.telefono)}</span>
                <span>Trato formal</span>
              </div>
              <button
                type="button"
                onClick={() => openWhatsApp(r)}
                className="mt-2.5 inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#1c1c22] text-[13px] font-bold text-white"
              >
                <WhatsAppIcon className="h-4 w-4" /> Abrir en WhatsApp
              </button>
              <p className="mt-1.5 text-[11.5px] leading-snug text-[#6a6a74]">
                Se abre WhatsApp con este mensaje. Usted lo revisa y lo envía desde su propio WhatsApp.
              </p>
            </div>

            <div className={CARD + " px-4 py-3"}>
              <h3 className="text-[14px] font-bold tracking-[-0.02em]">Confirmación de la cita</h3>
              <div className="mt-2 flex items-center gap-3 rounded-[14px] bg-[#f8f9fb] px-2.5 py-2">
                <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#eceef3] text-[#5b5b66]">
                  <DuoCalendar className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold">
                    {!data.confirmacionDisponible ? "No disponible por ahora" : r.confirmadoAt ? "Confirmada" : "Sin confirmar"}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5b5b66]">
                    {!data.confirmacionDisponible
                      ? "Podrá registrar confirmaciones más adelante."
                      : r.confirmadoAt
                        ? "Confirmada el " + formatFechaCortaVe(toCaracasDateKey(r.confirmadoAt)) + "."
                        : "Cuando el propietario acepte la cita."}
                  </p>
                </div>
              </div>
              {!r.confirmadoAt && data.confirmacionDisponible && r.abierto && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => confirmar(r)}
                  className="mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[11px] border-[1.5px] border-[#e1e3ea] bg-white text-[12.5px] font-bold disabled:opacity-50"
                >
                  <Check className="h-[15px] w-[15px]" /> Marcar como confirmada
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={CARD + " flex flex-wrap items-center gap-2 px-3 py-2"}>
          <div className="flex min-w-0 flex-1 items-center gap-2.5 max-2xl:basis-full">
            <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#f3f4f8] text-[#3a3a44]">
              <DuoWrench className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold leading-tight">¿El servicio ya se realizó?</p>
              <p className="text-[11.5px] leading-tight text-[#6a6a74]">Complete, cancele o reactive el recordatorio.</p>
            </div>
          </div>
          {r.estado === "cancelado" || r.estado === "completado" ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => changeEstado(r, "pendiente")}
              className="h-9 rounded-[11px] border-[1.5px] border-[#e1e3ea] bg-white px-3 text-[12.5px] font-bold disabled:opacity-50"
            >
              Volver a pendiente
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => changeEstado(r, "cancelado")}
                className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border-[1.5px] border-[#f3c9cc] bg-white px-3 text-[12.5px] font-bold text-[#c8141c] disabled:opacity-50"
              >
                <X className="h-[15px] w-[15px]" /> Cancelar recordatorio
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => changeEstado(r, "completado")}
                className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border-[1.5px] border-[#e1e3ea] bg-white px-3 text-[12.5px] font-bold disabled:opacity-50"
              >
                <Check className="h-[15px] w-[15px]" /> Marcar como completado
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  /* ---------- Calendario ---------- */
  function renderCalendar() {
    const weeks = monthGrid(calMonth.year, calMonth.month);
    const byDay = new Map<string, JacRecordatorioItem[]>();
    for (const i of filtered) {
      const list = byDay.get(i.fecha) ?? [];
      list.push(i);
      byDay.set(i.fecha, list);
    }
    const dayItems = byDay.get(calDay) ?? [];
    const upcoming = filtered
      .filter((i) => i.fecha > calDay)
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    const upcomingGroups: { fecha: string; rows: JacRecordatorioItem[] }[] = [];
    for (const i of upcoming) {
      const last = upcomingGroups[upcomingGroups.length - 1];
      if (last && last.fecha === i.fecha) last.rows.push(i);
      else upcomingGroups.push({ fecha: i.fecha, rows: [i] });
    }
    const dayChecked = dayItems.filter((i) => checked.has(i.id));
    const monthPrefix = String(calMonth.year) + "-" + String(calMonth.month).padStart(2, "0");

    const dayRow = (r: JacRecordatorioItem) => (
      <div key={r.id} className="flex items-center gap-2.5 border-t border-[#f0f1f5] py-1.5 first:border-t-0">
        <Checkbox
          checked={checked.has(r.id)}
          onChange={() => toggleChecked(r.id)}
          label={"Seleccionar el recordatorio de " + r.placa}
        />
        <button type="button" onClick={() => { setSelectedId(r.id); changeView("agenda"); setMobileDetail(true); }} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
          <span className="relative block h-[30px] w-[48px] shrink-0 overflow-hidden rounded-[8px] bg-[#eceef3]">
            <JacCarPhoto modelo={r.modelo} alt="" sizes="48px" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-bold">{r.modelo} · {r.propietario}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6a6a74]">
              <PlateBadge placa={r.placa} />
              {r.kmObjetivo != null && <span>{kmLabel(r.kmObjetivo)}</span>}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => openWhatsApp(r)}
          aria-label={"Enviar recordatorio por WhatsApp a " + r.propietario}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#e6f6ec] text-[#1f8a4c]"
        >
          <WhatsAppIcon className="h-[17px] w-[17px]" />
        </button>
      </div>
    );

    return (
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 px-4 pb-4 lg:grid-cols-[minmax(0,1fr)_350px] lg:px-6 lg:pb-5">
        <div className={CARD + " flex min-h-0 flex-col overflow-hidden"}>
          <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
            <button
              type="button"
              aria-label="Mes anterior"
              onClick={() => setCalMonth((m) => addMonths(m.year, m.month, -1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#f3f4f8] text-[#3a3a44]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Mes siguiente"
              onClick={() => setCalMonth((m) => addMonths(m.year, m.month, 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#f3f4f8] text-[#3a3a44]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <h2 className="text-[17px] font-bold tracking-[-0.02em]">{formatMesAnio(calMonth.year, calMonth.month)}</h2>
            <span className="flex-1" />
            <span className="hidden items-center gap-1.5 sm:flex">
              <Chip label="Para hoy" bg="#fff3d8" fg="#a86f0a" />
              <Chip label="Esta semana" bg="#e5f5f6" fg="#0e7c86" />
              <Chip label="Próximos" bg="#e8eefe" fg="#3b5bdb" />
            </span>
            <button
              type="button"
              onClick={() => {
                setCalMonth({ year: hoyYear, month: Number(data.hoy.slice(5, 7)) });
                setCalDay(data.hoy);
              }}
              className="h-8 rounded-[10px] border-[1.5px] border-[#e1e3ea] bg-white px-3 text-[12px] font-bold"
            >
              Hoy
            </button>
          </div>
          <div className="grid grid-cols-7 border-b border-[#eef0f4] px-3">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <span key={d} className="py-1.5 text-center text-[11px] font-bold text-[#8a8a94]">{d}</span>
            ))}
          </div>
          <div
            className="grid min-h-0 flex-1 grid-cols-7 gap-1 px-3 pb-3 pt-1.5"
            style={{ gridTemplateRows: "repeat(" + String(weeks.length) + ", minmax(0, 1fr))" }}
          >
            {weeks.flat().map((key) => {
              const inMonth = key.startsWith(monthPrefix);
              const items = byDay.get(key) ?? [];
              const isToday = key === data.hoy;
              const isSel = key === calDay;
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setCalDay(key)}
                  className={
                    "flex min-h-0 flex-col gap-0.5 overflow-hidden rounded-[12px] px-1.5 py-1 text-left " +
                    (inMonth ? "bg-[#fafbfc]" : "bg-transparent") +
                    (isSel ? " bg-white shadow-[inset_0_0_0_1.6px_#1c1c22]" : isToday ? " bg-white shadow-[inset_0_0_0_1.6px_#8a8a94]" : "")
                  }
                >
                  <span className={"flex items-center justify-between px-0.5 text-[12px] font-bold " + (inMonth ? "text-[#3a3a44]" : "text-[#c3c5cf]")}>
                    <span>{Number(key.slice(8, 10))}</span>
                    {isToday && <span className="rounded-full bg-[#1c1c22] px-1.5 py-px text-[9.5px] font-bold text-white">Hoy</span>}
                  </span>
                  {items.slice(0, 3).map((r) => {
                    const tono = r.grupo ? GRUPO_TONO[r.grupo] : { bg: "#eceef3", fg: "#5b5b66" };
                    return (
                      <span
                        key={r.id}
                        className="flex items-center gap-1 overflow-hidden whitespace-nowrap rounded-[7px] px-1 py-px text-[10px] font-bold xl:text-[10.5px]"
                        style={{ backgroundColor: tono.bg, color: tono.fg }}
                      >
                        <span className="hidden h-[5px] w-[5px] shrink-0 rounded-full bg-current xl:block" />
                        <span className="truncate">{r.placa}</span>
                      </span>
                    );
                  })}
                  {items.length > 3 && (
                    <span className="px-1 text-[10px] font-bold text-[#6a6a74]">+{items.length - 3} más</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-3">
          <div className={CARD + " px-4 py-3"}>
            <h3 className="flex items-center justify-between text-[14px] font-bold tracking-[-0.02em]">
              <span>
                {calDay === data.hoy ? "Hoy · " : ""}
                {formatDiaSemanaCorto(calDay).toLowerCase()}
              </span>
              <span className="text-[12px] font-semibold text-[#6a6a74]">
                {dayItems.length} {dayItems.length === 1 ? "recordatorio" : "recordatorios"}
              </span>
            </h3>
            <div className="mt-1.5">
              {dayItems.length === 0 ? (
                <p className="rounded-[12px] bg-[#f8f9fb] px-3 py-2 text-[12px] text-[#6a6a74]">
                  No hay recordatorios programados para este día.
                </p>
              ) : (
                dayItems.map(dayRow)
              )}
            </div>
            {dayItems.length > 0 && (
              <button
                type="button"
                onClick={() => startQueue(dayChecked.length > 0 ? dayChecked : dayItems)}
                className="mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[12px] bg-[#1c1c22] text-[12.5px] font-bold text-white"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {(() => {
                  const n = dayChecked.length > 0 ? dayChecked.length : dayItems.length;
                  return "Preparar " + String(n) + (n === 1 ? " mensaje" : " mensajes") + (dayChecked.length > 0 ? "" : " del día");
                })()}
              </button>
            )}
          </div>
          <div className={CARD + " min-h-0 flex-1 overflow-y-auto px-4 py-3"}>
            <h3 className="flex items-center justify-between text-[14px] font-bold tracking-[-0.02em]">
              Próximos días
              <span className="text-[12px] font-semibold text-[#6a6a74]">
                {upcoming.length} {upcoming.length === 1 ? "recordatorio" : "recordatorios"}
              </span>
            </h3>
            {upcomingGroups.length === 0 ? (
              <p className="mt-2 rounded-[12px] bg-[#f8f9fb] px-3 py-2 text-[12px] text-[#6a6a74]">
                No hay recordatorios posteriores a este día.
              </p>
            ) : (
              upcomingGroups.map((g) => (
                <div key={g.fecha}>
                  <p className="mt-2 text-[11px] font-bold text-[#8a8a94]">{formatDiaSemanaCorto(g.fecha)}</p>
                  {g.rows.map(dayRow)}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Cola de mensajes ---------- */
  function renderQueue() {
    if (!queue) return null;
    const item = queue[queueIndex];
    const sinTel = queue.filter((q) => !q.whatsappUrl).length;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label="Preparar mensajes de WhatsApp">
        <div className="w-full max-w-[520px] rounded-[22px] bg-white p-5 shadow-[0_20px_60px_rgba(20,20,30,0.2)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold tracking-[-0.02em]">Preparar mensajes de WhatsApp</h2>
              <p className="mt-1 text-[12.5px] text-[#6a6a74]">
                Se abre un chat por propietario, con el mensaje formal ya redactado. Usted lo revisa y lo envía desde su propio WhatsApp.
              </p>
            </div>
            <button type="button" aria-label="Cerrar" onClick={() => setQueue(null)} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f4f8]">
              <X className="h-4 w-4" />
            </button>
          </div>
          <ol className="mt-3 max-h-[300px] overflow-y-auto">
            {queue.map((q, idx) => (
              <li key={q.id} className={"flex items-center gap-2.5 rounded-[12px] px-2 py-1.5 " + (idx === queueIndex ? "bg-[#f3f4f8]" : "")}>
                <span className="w-5 shrink-0 text-center text-[12px] font-bold text-[#6a6a74]">{idx + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold">{q.propietario} · {q.modelo}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#6a6a74]">
                    <PlateBadge placa={q.placa} />
                    <span>{formatTelefono(q.telefono)}</span>
                  </span>
                </span>
                {!q.whatsappUrl ? (
                  <Chip label="Sin teléfono" bg="#fde8ea" fg="#c8141c" />
                ) : opened.has(idx) ? (
                  <Chip label="Chat abierto" bg="#e6f6ec" fg="#1f8a4c" />
                ) : (
                  <Chip label="Por abrir" bg="#eef0f5" fg="#5b5b66" />
                )}
              </li>
            ))}
          </ol>
          {item && (
            <div className="mt-3 rounded-[14px] bg-[#f8f9fb] p-3">
              <p className="text-[11.5px] font-bold text-[#6a6a74]">Mensaje {queueIndex + 1} de {queue.length}</p>
              <p className="mt-1.5 whitespace-pre-line rounded-[12px] rounded-bl-[4px] bg-[#e6f6ec] px-3 py-2 text-[12px] leading-[1.5] text-[#1f3d2a]">{item.mensaje}</p>
            </div>
          )}
          {sinTel > 0 && (
            <p className="mt-2 text-[11.5px] text-[#6a6a74]">
              {sinTel === 1 ? "Un propietario no tiene teléfono registrado; su mensaje no puede abrirse." : String(sinTel) + " propietarios no tienen teléfono registrado; sus mensajes no pueden abrirse."}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={queueIndex === 0}
              onClick={() => setQueueIndex((i) => Math.max(0, i - 1))}
              className="h-9 rounded-[11px] border-[1.5px] border-[#e1e3ea] bg-white px-3 text-[12.5px] font-bold disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={queueIndex >= queue.length - 1}
              onClick={() => setQueueIndex((i) => Math.min(queue.length - 1, i + 1))}
              className="h-9 rounded-[11px] border-[1.5px] border-[#e1e3ea] bg-white px-3 text-[12.5px] font-bold disabled:opacity-40"
            >
              Siguiente
            </button>
            <button
              type="button"
              disabled={!item?.whatsappUrl}
              onClick={() => {
                if (item && openWhatsApp(item)) {
                  setOpened((prev) => new Set(prev).add(queueIndex));
                }
              }}
              className="inline-flex h-9 items-center gap-2 rounded-[11px] bg-[#1c1c22] px-3.5 text-[12.5px] font-bold text-white disabled:opacity-40"
            >
              <WhatsAppIcon className="h-4 w-4" /> Abrir chat en WhatsApp
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4f8] text-[#1c1c22] lg:h-screen lg:overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-5 lg:flex-nowrap lg:px-6">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.04em] lg:text-[30px]">Recordatorios</h1>
          <p className="mt-1 text-[13.5px] text-[#5b5b66]">
            Gestione los próximos servicios, envíe recordatorios y registre las confirmaciones · {data.fechaLarga}
            {previewMode && <span className="text-[#8a8a94]"> · Datos de ejemplo</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={startAllQueue}
          className="inline-flex h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-[14px] bg-[#1c1c22] px-4 text-[13.5px] font-bold text-white"
        >
          <WhatsAppIcon className="h-[17px] w-[17px]" /> Enviar recordatorios
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 px-4 lg:grid-cols-4 lg:px-6">
        {kpiCards.map((k) => (
          <div key={k.label} className={CARD + " flex items-center gap-3 px-4 py-2.5"}>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: k.bg, color: k.fg }}>
              {k.icon}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#6a6a74]">{k.label}</p>
              <p className="text-[22px] font-bold leading-tight tracking-[-0.04em]">{k.value}</p>
              <p className="text-[11px] leading-tight text-[#8a8a94]">{k.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2.5 px-4 xl:flex-nowrap lg:px-6">
        <div className="flex gap-1 rounded-[14px] bg-[#e6e7ee] p-1">
          {(
            [
              { key: "agenda", label: "Agenda y detalle", icon: <Columns2 className="h-[15px] w-[15px]" /> },
              { key: "calendario", label: "Calendario", icon: <CalendarDays className="h-[15px] w-[15px]" /> },
            ] as { key: ViewMode; label: string; icon: React.ReactNode }[]
          ).map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => changeView(v.key)}
              aria-pressed={view === v.key}
              className={
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3.5 py-2 text-[13px] font-semibold " +
                (view === v.key ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]" : "text-[#6a6a74]")
              }
            >
              {v.icon}
              {v.label}
            </button>
          ))}
        </div>
        {view === "agenda" && (
          <label className="flex h-[42px] min-w-0 flex-1 basis-[200px] items-center max-xl:order-last max-xl:basis-full gap-2 rounded-[14px] bg-white px-3.5 text-[#8a8a94] shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
            <Search className="h-[17px] w-[17px] shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busque por placa o propietario"
              aria-label="Buscar recordatorios"
              className="w-full min-w-0 bg-transparent text-[13px] font-medium text-[#1c1c22] outline-none placeholder:text-[#8a8a94]"
            />
          </label>
        )}
        {view === "calendario" && <span className="flex-1" />}
        <label className="relative inline-flex h-[42px] items-center gap-2 rounded-[14px] bg-white pl-3.5 pr-8 text-[13px] font-semibold shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
          <span className="text-[12.5px] text-[#6a6a74]">Estado:</span>
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value as typeof estado)}
            aria-label="Filtrar por estado"
            className="appearance-none bg-transparent pr-1 font-semibold outline-none"
          >
            <option value="todos">Todos</option>
            <option value="pendiente">Pendiente</option>
            <option value="enviado">Enviado</option>
            <option value="completado">Completado</option>
            <option value="cancelado">Cancelado</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-[15px] w-[15px] text-[#6a6a74]" />
        </label>
        <label className="relative inline-flex h-[42px] items-center gap-2 rounded-[14px] bg-white pl-3.5 pr-8 text-[13px] font-semibold shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
          <span className="text-[12.5px] text-[#6a6a74]">Confirmación:</span>
          <select
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value as typeof confirmacion)}
            aria-label="Filtrar por confirmación"
            disabled={!data.confirmacionDisponible}
            className="appearance-none bg-transparent pr-1 font-semibold outline-none disabled:text-[#9a9aa4]"
          >
            <option value="todas">Todas</option>
            <option value="confirmadas">Confirmadas</option>
            <option value="sin">Sin confirmar</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 h-[15px] w-[15px] text-[#6a6a74]" />
        </label>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 px-4 lg:px-6">
        {pills.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPill(p.key)}
            className={
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] font-bold shadow-[0_3px_10px_rgba(20,20,30,0.05)] " +
              (pill === p.key ? "bg-[#1c1c22] text-white" : "bg-white text-[#5b5b66]")
            }
          >
            {p.label} <b className="font-bold opacity-75">{counts[p.key]}</b>
          </button>
        ))}
        <span className="ml-auto whitespace-nowrap text-[12px] text-[#8a8a94]">
          {previewMode ? "Datos de ejemplo" : ""}
        </span>
      </div>

      {notice && (
        <div className="mx-4 mt-2.5 flex items-start justify-between gap-3 rounded-[14px] bg-white px-4 py-2.5 text-[12.5px] text-[#3a3a44] shadow-[0_3px_10px_rgba(20,20,30,0.05)] lg:mx-6" role="status">
          <span>{notice}</span>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {view === "agenda" ? (
        <div className="mt-3 grid min-h-0 flex-1 grid-cols-1 gap-3.5 px-4 pb-4 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:px-6 lg:pb-5 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
          <div className={"min-h-0 " + (mobileDetail ? "hidden lg:flex lg:flex-col" : "flex flex-col")}>{renderAgendaList()}</div>
          <div className={"min-h-0 " + (mobileDetail ? "flex flex-col" : "hidden lg:flex lg:flex-col")}>{renderDetail()}</div>
        </div>
      ) : (
        <div className="mt-3 flex min-h-0 flex-1 flex-col">{renderCalendar()}</div>
      )}

      {renderQueue()}
    </div>
  );
}
