"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Bell,
  Car,
  ClipboardList,
  Plus,
  Search,
  X,
} from "lucide-react";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import { confirmarRecordatorioAction } from "@/app/actions/recordatorios";
import {
  formatKmVe,
  matchesWorkshopSearch,
  type JacWorkshopAppointmentItem,
  type JacWorkshopHomeData,
  type JacWorkshopServiceItem,
} from "@/lib/brand/jac-taller-inicio";

type ViewMode = "agenda" | "tablero";
type AgendaFilter = "todos" | "bahia" | "esperando";

type JacWorkshopBoardProps = {
  data: JacWorkshopHomeData;
  initialView?: ViewMode;
  previewMode?: boolean;
};

type ChipKind = "bahia" | "esperando" | "confirmada" | "porConfirmar" | "anterior";

const CHIP_META: Record<ChipKind, { label: string; bg: string; fg: string }> = {
  bahia: { label: "En servicio", bg: "#e6f6ec", fg: "#1f8a4c" },
  esperando: { label: "En espera", bg: "#fff3d8", fg: "#9a5b00" },
  confirmada: { label: "Confirmada", bg: "#e8eefe", fg: "#3b5bdb" },
  porConfirmar: { label: "Por confirmar", bg: "#eceef3", fg: "#5b5b66" },
  anterior: { label: "Anterior", bg: "#eceef3", fg: "#5b5b66" },
};

function StatusChip({ chip, className = "" }: { chip: ChipKind; className?: string }) {
  const meta = CHIP_META[chip];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-bold leading-none ${className}`}
      style={{ backgroundColor: meta.bg, color: meta.fg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.fg }}
      />
      {meta.label}
    </span>
  );
}

function PlateBadge({ placa }: { placa: string }) {
  return (
    <span className="inline-block rounded-md border border-[#e3e5ec] bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#1c1c22]">
      {placa}
    </span>
  );
}

function DuotoneWrench({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DuotoneCar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11v6a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-6Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8.5" cy="13.5" r="1" fill="currentColor" />
      <circle cx="15.5" cy="13.5" r="1" fill="currentColor" />
    </svg>
  );
}

function DuotoneClock({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M12 7.5V12l3 1.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DuotoneCheck({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M8.5 12.2l2.3 2.3 4.8-4.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CarThumb({
  modelo,
  width,
  height,
  radius = 12,
}: {
  modelo: string;
  width: number;
  height: number;
  radius?: number;
}) {
  return (
    <div
      className="relative shrink-0 overflow-hidden bg-[#eceef3]"
      style={{ width, height, borderRadius: radius }}
    >
      <JacCarPhoto modelo={modelo} sizes={`${width}px`} />
    </div>
  );
}

function formatAppointmentMeta(item: JacWorkshopAppointmentItem): string {
  const kmText = formatKmVe(item.kilometrajeObjetivo);
  if (kmText) return `${item.fechaCorta} · ${kmText}`;
  return item.fechaCorta;
}

type TimelineEntry =
  | { kind: "service"; item: JacWorkshopServiceItem }
  | { kind: "appointment"; item: JacWorkshopAppointmentItem };

export function JacWorkshopBoard({
  data,
  initialView = "agenda",
  previewMode = false,
}: JacWorkshopBoardProps) {
  const [view, setView] = useState<ViewMode>(initialView);
  const [filter, setFilter] = useState<AgendaFilter>("todos");
  const [query, setQuery] = useState("");
  const [confirmedIds, setConfirmedIds] = useState<Record<string, string>>({});
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Aplica las confirmaciones persistidas durante esta sesión
  const { porConfirmarAll, confirmadasAll } = useMemo(() => {
    const remaining: JacWorkshopAppointmentItem[] = [];
    const promoted: JacWorkshopAppointmentItem[] = [...data.confirmadas];

    for (const item of data.porConfirmar) {
      const confirmedAt = confirmedIds[item.id];
      if (confirmedAt) {
        promoted.push({
          ...item,
          confirmadoAt: confirmedAt,
          chip: "confirmada",
        });
      } else {
        remaining.push(item);
      }
    }

    promoted.sort(
      (a, b) => a.fechaKey.localeCompare(b.fechaKey) || a.placa.localeCompare(b.placa)
    );
    return { porConfirmarAll: remaining, confirmadasAll: promoted };
  }, [data.confirmadas, data.porConfirmar, confirmedIds]);

  const serviciosHoy = useMemo(
    () => data.serviciosHoy.filter((item) => matchesWorkshopSearch(item, query)),
    [data.serviciosHoy, query]
  );
  const enEspera = useMemo(
    () => data.enEspera.filter((item) => matchesWorkshopSearch(item, query)),
    [data.enEspera, query]
  );
  const confirmadas = useMemo(
    () => confirmadasAll.filter((item) => matchesWorkshopSearch(item, query)),
    [confirmadasAll, query]
  );
  const porConfirmar = useMemo(
    () => porConfirmarAll.filter((item) => matchesWorkshopSearch(item, query)),
    [porConfirmarAll, query]
  );
  const serviciosAnteriores = useMemo(
    () => data.serviciosAnteriores.filter((item) => matchesWorkshopSearch(item, query)),
    [data.serviciosAnteriores, query]
  );

  const timelineEntries = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [];
    if (filter === "todos" || filter === "bahia") {
      for (const item of serviciosHoy) entries.push({ kind: "service", item });
    }
    if (filter === "todos" || filter === "esperando") {
      for (const item of enEspera) entries.push({ kind: "appointment", item });
    }
    return entries;
  }, [filter, serviciosHoy, enEspera]);

  const enServicioCount = data.serviciosHoy.length;
  const porRecibirCount = data.enEspera.length + confirmadasAll.length;
  const porConfirmarCount = porConfirmarAll.length;

  function handleConfirm(recordatorioId: string) {
    setConfirmError(null);
    if (previewMode) {
      setConfirmedIds((prev) => ({
        ...prev,
        [recordatorioId]: new Date().toISOString(),
      }));
      return;
    }

    setConfirmingId(recordatorioId);
    startTransition(async () => {
      try {
        const res = await confirmarRecordatorioAction({ recordatorioId });
        if (res.ok) {
          setConfirmedIds((prev) => ({
            ...prev,
            [recordatorioId]: res.confirmedAt ?? new Date().toISOString(),
          }));
        } else {
          setConfirmError(
            res.error ?? "No se pudo confirmar la cita. Intente nuevamente."
          );
        }
      } catch {
        setConfirmError(
          "No se pudo conectar con el servidor para guardar la confirmación."
        );
      } finally {
        setConfirmingId(null);
      }
    });
  }

  const unidadesSubtitle =
    data.totalVehiculos === 1
      ? "1 unidad registrada"
      : `${data.totalVehiculos} unidades registradas`;
  const citasSubtitle =
    data.totalCitasPendientes === 1
      ? "1 cita pendiente"
      : `${data.totalCitasPendientes} citas pendientes`;

  return (
    <div className="min-h-screen bg-[#f3f4f8] pb-10 text-[#1c1c22]">
      {/* CABECERA ESCRITORIO / IPAD */}
      <header className="hidden items-center justify-between gap-5 px-[22px] pt-[22px] md:flex xl:px-7 xl:pt-[26px]">
        <div className="min-w-0">
          <h1 className="text-[30px] font-bold leading-[1.08] tracking-[-0.03em] text-[#1c1c22]">
            Agenda del día
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5b5b66]">{data.fechaLarga}</p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <label className="relative flex h-[42px] w-[300px] items-center gap-2 rounded-[14px] bg-white px-3.5 text-[#8a8a94] shadow-[0_4px_14px_rgba(20,20,30,0.06)] focus-within:ring-2 focus-within:ring-[#1c1c22]/15 xl:w-[310px]">
            <Search className="h-[17px] w-[17px] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por placa, cliente o modelo"
              aria-label="Buscar por placa, cliente o modelo"
              className="min-w-0 w-full bg-transparent text-[13px] text-[#1c1c22] placeholder:text-[#8a8a94] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Limpiar búsqueda"
                className="rounded-full p-0.5 text-[#8a8a94] hover:bg-[#f3f4f8] hover:text-[#1c1c22]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          <div
            role="tablist"
            aria-label="Modo de vista"
            className="flex rounded-xl bg-[#e6e7ee] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "agenda"}
              onClick={() => setView("agenda")}
              className={`rounded-[9px] px-[18px] py-2 text-[13.5px] font-semibold transition ${
                view === "agenda"
                  ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]"
                  : "text-[#6a6a74] hover:text-[#1c1c22]"
              }`}
            >
              Agenda
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "tablero"}
              onClick={() => setView("tablero")}
              className={`rounded-[9px] px-[18px] py-2 text-[13.5px] font-semibold transition ${
                view === "tablero"
                  ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]"
                  : "text-[#6a6a74] hover:text-[#1c1c22]"
              }`}
            >
              Tablero
            </button>
          </div>
        </div>
      </header>

      {/* CABECERA MÓVIL */}
      <header className="px-4 pt-[18px] md:hidden">
        <div className="flex items-end justify-between gap-2.5">
          <div className="min-w-0">
            <h1 className="text-[26px] font-bold leading-[1.08] tracking-[-0.03em] text-[#1c1c22]">
              Agenda del día
            </h1>
            <p className="mt-[3px] whitespace-nowrap text-[12.5px] text-[#5b5b66]">
              {data.fechaLarga}
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Modo de vista"
            className="flex shrink-0 rounded-xl bg-[#e6e7ee] p-[3px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === "agenda"}
              onClick={() => setView("agenda")}
              className={`rounded-[9px] px-2.5 py-[7px] text-[12px] font-semibold transition ${
                view === "agenda"
                  ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]"
                  : "text-[#6a6a74]"
              }`}
            >
              Agenda
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "tablero"}
              onClick={() => setView("tablero")}
              className={`rounded-[9px] px-2.5 py-[7px] text-[12px] font-semibold transition ${
                view === "tablero"
                  ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]"
                  : "text-[#6a6a74]"
              }`}
            >
              Tablero
            </button>
          </div>
        </div>

        <label className="mt-3.5 flex h-[44px] items-center gap-2 rounded-[14px] bg-white px-3.5 text-[#8a8a94] shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
          <Search className="h-[17px] w-[17px] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por placa, cliente o modelo"
            aria-label="Buscar por placa, cliente o modelo"
            className="min-w-0 w-full bg-transparent text-[13.5px] text-[#1c1c22] placeholder:text-[#8a8a94] focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpiar búsqueda"
              className="rounded-full p-0.5 text-[#8a8a94]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </header>

      {/* AVISO DE ERROR EN CONFIRMACIÓN */}
      {confirmError && (
        <div
          role="alert"
          className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-2xl border border-[#f2c6c6] bg-[#fff5f5] px-4 py-3 text-[13px] text-[#9b2c2c] md:mx-[22px] xl:mx-7"
        >
          <p>{confirmError}</p>
          <button
            type="button"
            onClick={() => setConfirmError(null)}
            aria-label="Cerrar aviso"
            className="shrink-0 rounded-lg p-1 text-[#9b2c2c]/70 hover:bg-[#fde8e8] hover:text-[#9b2c2c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ACCESOS RÁPIDOS · ESCRITORIO / IPAD */}
      <section
        aria-label="Accesos rápidos"
        className="mx-[22px] mt-[18px] hidden grid-cols-4 gap-3 md:grid xl:mx-7"
      >
        <Link
          href="/dashboard/vehiculos/nuevo"
          className="flex items-center gap-3 rounded-[18px] bg-[#1c1c22] px-3.5 py-[11px] text-white shadow-[0_6px_20px_rgba(20,20,30,0.08)] transition hover:bg-[#111116]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
            <Plus className="h-[19px] w-[19px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold">Registrar vehículo</p>
            <p className="mt-0.5 hidden truncate text-[11.5px] text-[#b9b9c4] xl:block">
              Alta de una unidad
            </p>
          </div>
        </Link>

        <Link
          href="/dashboard/mantenimientos"
          className="flex items-center gap-3 rounded-[18px] bg-white px-3.5 py-[11px] shadow-[0_6px_20px_rgba(20,20,30,0.05)] transition hover:bg-[#fafbfe]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e6f6ec] text-[#1f8a4c]">
            <ClipboardList className="h-[19px] w-[19px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold">Registrar servicio</p>
            <p className="mt-0.5 hidden truncate text-[11.5px] text-[#6a6a74] xl:block">
              Nuevo mantenimiento
            </p>
          </div>
        </Link>

        <Link
          href="/dashboard/vehiculos"
          className="flex items-center gap-3 rounded-[18px] bg-white px-3.5 py-[11px] shadow-[0_6px_20px_rgba(20,20,30,0.05)] transition hover:bg-[#fafbfe]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8eefe] text-[#3b5bdb]">
            <Car className="h-[19px] w-[19px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold">Vehículos</p>
            <p className="mt-0.5 hidden truncate text-[11.5px] text-[#6a6a74] xl:block">
              {unidadesSubtitle}
            </p>
          </div>
        </Link>

        <Link
          href="/dashboard/recordatorios"
          className="flex items-center gap-3 rounded-[18px] bg-white px-3.5 py-[11px] shadow-[0_6px_20px_rgba(20,20,30,0.05)] transition hover:bg-[#fafbfe]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff3d8] text-[#9a5b00]">
            <Bell className="h-[19px] w-[19px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold">Recordatorios</p>
            <p className="mt-0.5 hidden truncate text-[11.5px] text-[#6a6a74] xl:block">
              {citasSubtitle}
            </p>
          </div>
        </Link>
      </section>

      {/* ACCESOS RÁPIDOS · MÓVIL */}
      <section
        aria-label="Accesos rápidos"
        className="mx-4 mt-3.5 grid grid-cols-4 gap-2 md:hidden"
      >
        <Link
          href="/dashboard/vehiculos/nuevo"
          className="flex flex-col items-center gap-1.5 text-center text-[10.5px] font-bold leading-[1.2] text-[#1c1c22]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1c1c22] text-white shadow-[0_4px_14px_rgba(20,20,30,0.12)]">
            <Plus className="h-[22px] w-[22px]" />
          </span>
          <span>Registrar vehículo</span>
        </Link>
        <Link
          href="/dashboard/mantenimientos"
          className="flex flex-col items-center gap-1.5 text-center text-[10.5px] font-bold leading-[1.2] text-[#1c1c22]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
            <ClipboardList className="h-[22px] w-[22px]" />
          </span>
          <span>Registrar servicio</span>
        </Link>
        <Link
          href="/dashboard/vehiculos"
          className="flex flex-col items-center gap-1.5 text-center text-[10.5px] font-bold leading-[1.2] text-[#1c1c22]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
            <Car className="h-[22px] w-[22px]" />
          </span>
          <span>Vehículos</span>
        </Link>
        <Link
          href="/dashboard/recordatorios"
          className="flex flex-col items-center gap-1.5 text-center text-[10.5px] font-bold leading-[1.2] text-[#1c1c22]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.06)]">
            <Bell className="h-[22px] w-[22px]" />
          </span>
          <span>Recordatorios</span>
        </Link>
      </section>

      {/* INDICADORES (solo en modo Agenda) */}
      {view === "agenda" && (
        <section
          aria-label="Resumen de la jornada"
          className="mx-4 mt-4 grid grid-cols-3 gap-2 md:mx-[22px] md:mt-3.5 md:gap-3 xl:mx-7"
        >
          <div className="rounded-[18px] bg-white px-2.5 py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)] md:flex md:items-center md:gap-3.5 md:rounded-[22px] md:px-[18px] md:py-[13px]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6f6ec] text-[#1f8a4c] md:h-11 md:w-11">
              <DuotoneWrench className="h-4 w-4 md:h-5 md:w-5" />
            </span>
            <div className="mt-2 min-w-0 md:mt-0">
              <p className="text-[11px] font-semibold text-[#6a6a74] md:text-[12.5px]">
                En servicio
              </p>
              <p className="text-[24px] font-bold leading-[1.1] tracking-[-0.04em] text-[#1c1c22] md:text-[26px]">
                {enServicioCount}
              </p>
              <p className="mt-0.5 hidden truncate text-[11.5px] text-[#8a8a94] md:block">
                Vehículos atendidos hoy
              </p>
            </div>
          </div>

          <div className="rounded-[18px] bg-white px-2.5 py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)] md:flex md:items-center md:gap-3.5 md:rounded-[22px] md:px-[18px] md:py-[13px]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fff3d8] text-[#9a5b00] md:h-11 md:w-11">
              <DuotoneCar className="h-4 w-4 md:h-5 md:w-5" />
            </span>
            <div className="mt-2 min-w-0 md:mt-0">
              <p className="text-[11px] font-semibold text-[#6a6a74] md:text-[12.5px]">
                Por recibir
              </p>
              <p className="text-[24px] font-bold leading-[1.1] tracking-[-0.04em] text-[#1c1c22] md:text-[26px]">
                {porRecibirCount}
              </p>
              <p className="mt-0.5 hidden truncate text-[11.5px] text-[#8a8a94] md:block">
                Citas pendientes en 7 días
              </p>
            </div>
          </div>

          <div className="rounded-[18px] bg-white px-2.5 py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)] md:flex md:items-center md:gap-3.5 md:rounded-[22px] md:px-[18px] md:py-[13px]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eceef3] text-[#5b5b66] md:h-11 md:w-11">
              <DuotoneClock className="h-4 w-4 md:h-5 md:w-5" />
            </span>
            <div className="mt-2 min-w-0 md:mt-0">
              <p className="text-[11px] font-semibold text-[#6a6a74] md:text-[12.5px]">
                Por confirmar
              </p>
              <p className="text-[24px] font-bold leading-[1.1] tracking-[-0.04em] text-[#1c1c22] md:text-[26px]">
                {porConfirmarCount}
              </p>
              <p className="mt-0.5 hidden truncate text-[11.5px] text-[#8a8a94] md:block">
                Citas a más de 7 días
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ==================== MODO AGENDA ==================== */}
      {view === "agenda" && (
        <>
          {/* ESCRITORIO / IPAD AGENDA */}
          <div className="mx-[22px] mt-4 hidden grid-cols-1 items-start gap-4 md:grid lg:grid-cols-[1fr_340px] xl:mx-7">
            {/* AGENDA DE HOY */}
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#eceef3] px-5 py-[15px]">
                <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#1c1c22]">
                  Agenda de hoy
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFilter("todos")}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition ${
                      filter === "todos"
                        ? "bg-[#1c1c22] text-white"
                        : "bg-[#f3f4f8] text-[#5b5b66] hover:bg-[#e7e9f0]"
                    }`}
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("bahia")}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition ${
                      filter === "bahia"
                        ? "bg-[#1c1c22] text-white"
                        : "bg-[#f3f4f8] text-[#5b5b66] hover:bg-[#e7e9f0]"
                    }`}
                  >
                    En servicio · {serviciosHoy.length}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("esperando")}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition ${
                      filter === "esperando"
                        ? "bg-[#1c1c22] text-white"
                        : "bg-[#f3f4f8] text-[#5b5b66] hover:bg-[#e7e9f0]"
                    }`}
                  >
                    En espera · {enEspera.length}
                  </button>
                </div>
              </div>

              <div className="px-5 pb-3 pt-1.5">
                {timelineEntries.length === 0 ? (
                  <p className="py-10 text-center text-[13.5px] text-[#6a6a74]">
                    {query
                      ? "No hay vehículos que coincidan con su búsqueda en la agenda de hoy."
                      : "No hay servicios ni citas programadas para hoy."}
                  </p>
                ) : (
                  timelineEntries.map((entry, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === timelineEntries.length - 1;
                    const isService = entry.kind === "service";
                    const dotColor = isService ? "#1f8a4c" : "#c48412";
                    const timeTop = isService ? entry.item.horaCorta : entry.item.fechaCorta;
                    const timeSub = isService ? entry.item.periodo : "sin hora";
                    const chip: ChipKind = isService ? "bahia" : "esperando";

                    return (
                      <div
                        key={entry.item.id}
                        className="grid grid-cols-[64px_22px_1fr] gap-2.5"
                      >
                        <div className="whitespace-nowrap pt-[17px] text-right text-[13px] font-bold leading-tight text-[#1c1c22]">
                          {timeTop}
                          <small className="block text-[11px] font-semibold text-[#8a8a94]">
                            {timeSub}
                          </small>
                        </div>

                        <div className="relative flex justify-center">
                          <span
                            className="absolute w-[2px] bg-[#eceef3]"
                            style={{
                              top: isFirst ? 23 : 0,
                              bottom: isLast ? "calc(100% - 25px)" : 0,
                            }}
                          />
                          <span
                            className="relative mt-[19px] h-3 w-3 rounded-full border-[3px] border-white"
                            style={{
                              backgroundColor: dotColor,
                              boxShadow: `0 0 0 2px ${dotColor}`,
                            }}
                          />
                        </div>

                        <div className="min-w-0 py-[7px]">
                          <div className="flex items-center gap-3.5 rounded-2xl bg-[#f8f9fb] px-3 py-[9px]">
                            <CarThumb
                              modelo={entry.item.modelo}
                              width={84}
                              height={56}
                              radius={12}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[14.5px] font-bold text-[#1c1c22]">
                                {entry.item.modelo}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-[#5b5b66]">
                                <span className="truncate">{entry.item.dueno}</span>
                                <PlateBadge placa={entry.item.placa} />
                              </div>
                              <p className="mt-0.5 truncate text-[12.5px] text-[#4a4a54]">
                                {entry.item.servicio}
                              </p>
                            </div>
                            <StatusChip chip={chip} />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* PANEL DERECHO: POR CONFIRMAR + PRÓXIMAS CITAS */}
            <aside className="flex flex-col gap-4">
              {/* POR CONFIRMAR */}
              <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
                <div className="flex items-center justify-between gap-2.5 border-b border-[#eceef3] px-5 py-[15px]">
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#1c1c22]">
                    Por confirmar
                  </h2>
                  <span className="whitespace-nowrap text-[12.5px] font-semibold text-[#6a6a74]">
                    {porConfirmar.length}{" "}
                    {porConfirmar.length === 1 ? "cita" : "citas"}
                  </span>
                </div>

                {porConfirmar.length === 0 ? (
                  <p className="px-5 py-6 text-center text-[13px] text-[#6a6a74]">
                    {query
                      ? "Sin citas por confirmar que coincidan."
                      : "No hay citas pendientes por confirmar."}
                  </p>
                ) : (
                  <div>
                    {porConfirmar.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 px-[18px] py-[11px] ${
                          idx > 0 ? "border-t border-[#f0f1f5]" : ""
                        }`}
                      >
                        <CarThumb
                          modelo={item.modelo}
                          width={68}
                          height={46}
                          radius={11}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                            {item.modelo}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] text-[#5b5b66]">
                            {item.dueno}
                          </p>
                          <div className="mt-1">
                            <PlateBadge placa={item.placa} />
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <StatusChip chip="porConfirmar" />
                          <p className="mt-1 whitespace-nowrap text-[11.5px] text-[#6a6a74]">
                            {formatAppointmentMeta(item)}
                          </p>
                          <button
                            type="button"
                            disabled={confirmingId === item.id}
                            onClick={() => handleConfirm(item.id)}
                            className="mt-2 inline-flex h-[30px] items-center justify-center rounded-[10px] bg-[#1c1c22] px-3.5 text-[12px] font-semibold text-white transition hover:bg-[#111116] disabled:opacity-60"
                          >
                            {confirmingId === item.id ? "Confirmando…" : "Confirmar"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* PRÓXIMAS CITAS */}
              <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
                <div className="flex items-center justify-between gap-2.5 border-b border-[#eceef3] px-5 py-[15px]">
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#1c1c22]">
                    Próximas citas
                  </h2>
                  <Link
                    href="/dashboard/recordatorios"
                    className="whitespace-nowrap text-[12.5px] font-bold text-[#3b5bdb] hover:underline"
                  >
                    Ver agenda ›
                  </Link>
                </div>

                {confirmadas.length === 0 ? (
                  <p className="px-5 py-6 text-center text-[13px] text-[#6a6a74]">
                    {query
                      ? "Sin próximas citas que coincidan."
                      : "No hay citas confirmadas en los próximos días."}
                  </p>
                ) : (
                  <div>
                    {confirmadas.map((item, idx) => (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 px-[18px] py-[11px] ${
                          idx > 0 ? "border-t border-[#f0f1f5]" : ""
                        }`}
                      >
                        <CarThumb
                          modelo={item.modelo}
                          width={68}
                          height={46}
                          radius={11}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                            {item.modelo}
                          </p>
                          <p className="mt-0.5 truncate text-[12px] text-[#5b5b66]">
                            {item.dueno}
                          </p>
                          <div className="mt-1">
                            <PlateBadge placa={item.placa} />
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <StatusChip chip="confirmada" />
                          <p className="mt-1 whitespace-nowrap text-[11.5px] text-[#6a6a74]">
                            {formatAppointmentMeta(item)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          </div>

          {/* MÓVIL AGENDA */}
          <div className="md:hidden">
            {/* AGENDA DE HOY MÓVIL */}
            <div className="mx-4 mb-2.5 mt-5 flex items-center justify-between gap-2">
              <h2 className="whitespace-nowrap text-[15px] font-bold tracking-[-0.02em]">
                Agenda de hoy
              </h2>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setFilter("todos")}
                  className={`whitespace-nowrap rounded-full px-2.5 py-[5px] text-[11px] font-bold ${
                    filter === "todos"
                      ? "bg-[#1c1c22] text-white"
                      : "bg-[#e7e9f0] text-[#5b5b66]"
                  }`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("bahia")}
                  className={`whitespace-nowrap rounded-full px-2.5 py-[5px] text-[11px] font-bold ${
                    filter === "bahia"
                      ? "bg-[#1c1c22] text-white"
                      : "bg-[#e7e9f0] text-[#5b5b66]"
                  }`}
                >
                  En servicio · {serviciosHoy.length}
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("esperando")}
                  className={`whitespace-nowrap rounded-full px-2.5 py-[5px] text-[11px] font-bold ${
                    filter === "esperando"
                      ? "bg-[#1c1c22] text-white"
                      : "bg-[#e7e9f0] text-[#5b5b66]"
                  }`}
                >
                  En espera · {enEspera.length}
                </button>
              </div>
            </div>

            <div className="mx-4 rounded-[22px] bg-white px-3 pb-2 pt-1 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              {timelineEntries.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[#6a6a74]">
                  {query
                    ? "No hay vehículos que coincidan con su búsqueda."
                    : "No hay servicios ni citas programadas para hoy."}
                </p>
              ) : (
                timelineEntries.map((entry, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === timelineEntries.length - 1;
                  const isService = entry.kind === "service";
                  const dotColor = isService ? "#1f8a4c" : "#c48412";
                  const timeTop = isService ? entry.item.horaCorta : entry.item.fechaCorta;
                  const timeSub = isService ? entry.item.periodo : "sin hora";
                  const chip: ChipKind = isService ? "bahia" : "esperando";

                  return (
                    <div
                      key={entry.item.id}
                      className="grid grid-cols-[50px_16px_1fr] gap-2"
                    >
                      <div className="whitespace-nowrap pt-3.5 text-right text-[12px] font-bold leading-tight text-[#1c1c22]">
                        {timeTop}
                        <small className="block text-[10px] font-semibold text-[#8a8a94]">
                          {timeSub}
                        </small>
                      </div>

                      <div className="relative flex justify-center">
                        <span
                          className="absolute w-[2px] bg-[#eceef3]"
                          style={{
                            top: isFirst ? 20 : 0,
                            bottom: isLast ? "calc(100% - 22px)" : 0,
                          }}
                        />
                        <span
                          className="relative mt-4 h-[11px] w-[11px] rounded-full border-[2.5px] border-white"
                          style={{
                            backgroundColor: dotColor,
                            boxShadow: `0 0 0 2px ${dotColor}`,
                          }}
                        />
                      </div>

                      <div className="min-w-0 py-[7px]">
                        <div className="flex items-center gap-2.5">
                          <CarThumb
                            modelo={entry.item.modelo}
                            width={64}
                            height={42}
                            radius={10}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                              {entry.item.modelo}
                            </p>
                            <p className="mt-0.5 truncate text-[11.5px] text-[#5b5b66]">
                              {entry.item.dueno} · {entry.item.placa}
                            </p>
                            <p className="mt-0.5 text-[11.5px] leading-[1.35] text-[#4a4a54]">
                              {entry.item.servicio}
                            </p>
                            <StatusChip chip={chip} className="mt-1.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* POR CONFIRMAR MÓVIL */}
            <div className="mx-4 mb-2.5 mt-5 flex items-center justify-between">
              <h2 className="text-[15px] font-bold tracking-[-0.02em]">Por confirmar</h2>
              <span className="text-[12px] font-semibold text-[#6a6a74]">
                {porConfirmar.length} {porConfirmar.length === 1 ? "cita" : "citas"}
              </span>
            </div>
            {porConfirmar.length === 0 ? (
              <div className="mx-4 rounded-[22px] bg-white px-4 py-5 text-center text-[13px] text-[#6a6a74] shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
                No hay citas pendientes por confirmar.
              </div>
            ) : (
              <div className="space-y-2.5 px-4">
                {porConfirmar.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
                  >
                    <CarThumb modelo={item.modelo} width={60} height={40} radius={10} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                        {item.modelo}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-[#5b5b66]">
                        {item.dueno} · {item.placa}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-[#5b5b66]">
                        {formatAppointmentMeta(item)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={confirmingId === item.id}
                      onClick={() => handleConfirm(item.id)}
                      className="inline-flex h-8 shrink-0 items-center justify-center rounded-[10px] bg-[#1c1c22] px-3 text-[12px] font-semibold text-white disabled:opacity-60"
                    >
                      {confirmingId === item.id ? "…" : "Confirmar"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* PRÓXIMAS CITAS MÓVIL */}
            <div className="mx-4 mb-2.5 mt-5 flex items-center justify-between">
              <h2 className="text-[15px] font-bold tracking-[-0.02em]">Próximas citas</h2>
              <Link
                href="/dashboard/recordatorios"
                className="text-[12.5px] font-bold text-[#3b5bdb]"
              >
                Ver agenda ›
              </Link>
            </div>
            <div className="mx-4 rounded-[22px] bg-white px-3.5 py-0.5 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              {confirmadas.length === 0 ? (
                <p className="py-5 text-center text-[13px] text-[#6a6a74]">
                  No hay citas confirmadas en los próximos días.
                </p>
              ) : (
                confirmadas.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 py-[11px] ${
                      idx > 0 ? "border-t border-[#f0f1f5]" : ""
                    }`}
                  >
                    <CarThumb modelo={item.modelo} width={60} height={40} radius={10} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                        {item.modelo}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#5b5b66]">
                        {item.dueno} · {item.placa}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <StatusChip chip="confirmada" />
                      <p className="mt-1 whitespace-nowrap text-[11.5px] text-[#6a6a74]">
                        {formatAppointmentMeta(item)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* ==================== MODO TABLERO (ESCRITORIO, IPAD Y MÓVIL) ==================== */}
      {view === "tablero" && (
        <section
          aria-label="Tablero por estado"
          className="mx-4 mt-4 grid grid-cols-1 items-start gap-3.5 md:mx-[22px] md:grid-cols-2 xl:mx-7 xl:grid-cols-4"
        >
          {/* COLUMNA 1: EN SERVICIO */}
          <div className="rounded-[22px] bg-[#eceef3] p-3">
            <div className="flex items-center gap-2.5 px-1.5 pb-3 pt-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e6f6ec] text-[#1f8a4c]">
                <DuotoneWrench className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1c1c22]">En servicio</h2>
              <span className="ml-auto flex h-[26px] min-w-[26px] items-center justify-center rounded-full bg-white px-2 text-[12.5px] font-bold text-[#1c1c22]">
                {serviciosHoy.length}
              </span>
            </div>
            {serviciosHoy.length === 0 ? (
              <p className="rounded-2xl bg-white/70 px-3 py-5 text-center text-[12.5px] text-[#6a6a74]">
                Sin vehículos en servicio hoy.
              </p>
            ) : (
              serviciosHoy.map((item) => (
                <article
                  key={item.id}
                  className="mb-2.5 rounded-2xl bg-white p-2.5 shadow-[0_3px_10px_rgba(20,20,30,0.04)] last:mb-0"
                >
                  <div className="relative h-[118px] overflow-hidden rounded-xl bg-[#eceef3] md:h-[96px] xl:h-[104px]">
                    <JacCarPhoto modelo={item.modelo} sizes="(max-width: 768px) 92vw, 25vw" priority />
                    <StatusChip chip="bahia" className="absolute left-2 top-2" />
                  </div>
                  <p className="mt-2.5 truncate text-[15px] font-bold text-[#1c1c22]">
                    {item.modelo}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#5b5b66]">
                    <span className="truncate">{item.dueno}</span>
                    <PlateBadge placa={item.placa} />
                  </div>
                  <div className="mt-2 border-t border-[#f0f1f5] pt-2 text-[12.5px] leading-[1.35] text-[#4a4a54]">
                    <p>{item.servicio}</p>
                    <p className="text-[#6a6a74]">{item.horaCompleta}</p>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* COLUMNA 2: EN ESPERA */}
          <div className="rounded-[22px] bg-[#eceef3] p-3">
            <div className="flex items-center gap-2.5 px-1.5 pb-3 pt-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fff3d8] text-[#9a5b00]">
                <DuotoneCar className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1c1c22]">En espera</h2>
              <span className="ml-auto flex h-[26px] min-w-[26px] items-center justify-center rounded-full bg-white px-2 text-[12.5px] font-bold text-[#1c1c22]">
                {enEspera.length}
              </span>
            </div>
            {enEspera.length === 0 ? (
              <p className="rounded-2xl bg-white/70 px-3 py-5 text-center text-[12.5px] text-[#6a6a74]">
                Sin citas por recibir hoy.
              </p>
            ) : (
              enEspera.map((item) => (
                <article
                  key={item.id}
                  className="mb-2.5 rounded-2xl bg-white p-2.5 shadow-[0_3px_10px_rgba(20,20,30,0.04)]"
                >
                  <div className="relative h-[118px] overflow-hidden rounded-xl bg-[#eceef3] md:h-[96px] xl:h-[104px]">
                    <JacCarPhoto modelo={item.modelo} sizes="(max-width: 768px) 92vw, 25vw" priority />
                    <StatusChip chip="esperando" className="absolute left-2 top-2" />
                  </div>
                  <p className="mt-2.5 truncate text-[15px] font-bold text-[#1c1c22]">
                    {item.modelo}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#5b5b66]">
                    <span className="truncate">{item.dueno}</span>
                    <PlateBadge placa={item.placa} />
                  </div>
                  <p className="mt-2 border-t border-[#f0f1f5] pt-2 text-[12.5px] leading-[1.35] text-[#4a4a54]">
                    {item.servicio} · {item.esHoy ? "hoy" : item.fechaCorta}
                  </p>
                </article>
              ))
            )}
            <p className="px-1.5 pb-1 pt-0.5 text-[12px] font-semibold text-[#6a6a74]">
              Citas de hoy por recibir
            </p>
          </div>

          {/* COLUMNA 3: CONFIRMADAS */}
          <div className="rounded-[22px] bg-[#eceef3] p-3">
            <div className="flex items-center gap-2.5 px-1.5 pb-3 pt-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8eefe] text-[#3b5bdb]">
                <DuotoneCheck className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1c1c22]">Confirmadas</h2>
              <span className="ml-auto flex h-[26px] min-w-[26px] items-center justify-center rounded-full bg-white px-2 text-[12.5px] font-bold text-[#1c1c22]">
                {confirmadas.length}
              </span>
            </div>
            {confirmadas.length === 0 ? (
              <p className="rounded-2xl bg-white/70 px-3 py-5 text-center text-[12.5px] text-[#6a6a74]">
                Sin citas confirmadas.
              </p>
            ) : (
              confirmadas.map((item) => (
                <article
                  key={item.id}
                  className="mb-2.5 rounded-2xl bg-white p-2.5 shadow-[0_3px_10px_rgba(20,20,30,0.04)]"
                >
                  <div className="relative h-[118px] overflow-hidden rounded-xl bg-[#eceef3] md:h-[96px] xl:h-[104px]">
                    <JacCarPhoto modelo={item.modelo} sizes="(max-width: 768px) 92vw, 25vw" priority />
                    <StatusChip chip="confirmada" className="absolute left-2 top-2" />
                  </div>
                  <p className="mt-2.5 truncate text-[15px] font-bold text-[#1c1c22]">
                    {item.modelo}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#5b5b66]">
                    <span className="truncate">{item.dueno}</span>
                    <PlateBadge placa={item.placa} />
                  </div>
                  <p className="mt-2 border-t border-[#f0f1f5] pt-2 text-[12.5px] leading-[1.35] text-[#4a4a54]">
                    {formatAppointmentMeta(item)}
                  </p>
                </article>
              ))
            )}
            <p className="px-1.5 pb-1 pt-0.5 text-[12px] font-semibold text-[#6a6a74]">
              Citas de los próximos 7 días
            </p>
          </div>

          {/* COLUMNA 4: POR CONFIRMAR */}
          <div className="rounded-[22px] bg-[#eceef3] p-3">
            <div className="flex items-center gap-2.5 px-1.5 pb-3 pt-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e2e4eb] text-[#5b5b66]">
                <DuotoneClock className="h-4 w-4" />
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1c1c22]">Por confirmar</h2>
              <span className="ml-auto flex h-[26px] min-w-[26px] items-center justify-center rounded-full bg-white px-2 text-[12.5px] font-bold text-[#1c1c22]">
                {porConfirmar.length}
              </span>
            </div>
            {porConfirmar.length === 0 ? (
              <p className="rounded-2xl bg-white/70 px-3 py-5 text-center text-[12.5px] text-[#6a6a74]">
                Sin citas pendientes por confirmar.
              </p>
            ) : (
              porConfirmar.map((item) => (
                <article
                  key={item.id}
                  className="mb-2.5 rounded-2xl bg-white p-2.5 shadow-[0_3px_10px_rgba(20,20,30,0.04)]"
                >
                  <div className="relative h-[118px] overflow-hidden rounded-xl bg-[#eceef3] md:h-[96px] xl:h-[104px]">
                    <JacCarPhoto modelo={item.modelo} sizes="(max-width: 768px) 92vw, 25vw" priority />
                    <StatusChip chip="porConfirmar" className="absolute left-2 top-2" />
                  </div>
                  <p className="mt-2.5 truncate text-[15px] font-bold text-[#1c1c22]">
                    {item.modelo}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#5b5b66]">
                    <span className="truncate">{item.dueno}</span>
                    <PlateBadge placa={item.placa} />
                  </div>
                  <p className="mt-2 border-t border-[#f0f1f5] pt-2 text-[12.5px] leading-[1.35] text-[#4a4a54]">
                    {formatAppointmentMeta(item)}
                  </p>
                  <button
                    type="button"
                    disabled={confirmingId === item.id}
                    onClick={() => handleConfirm(item.id)}
                    className="mt-2.5 flex h-8 w-full items-center justify-center rounded-[10px] bg-[#1c1c22] text-[12.5px] font-semibold text-white transition hover:bg-[#111116] disabled:opacity-60"
                  >
                    {confirmingId === item.id ? "Confirmando…" : "Confirmar"}
                  </button>
                </article>
              ))
            )}
            <p className="px-1.5 pb-1 pt-0.5 text-[12px] font-semibold text-[#6a6a74]">
              Citas a más de 7 días
            </p>
          </div>
        </section>
      )}

      {/* ==================== SERVICIOS ANTERIORES ==================== */}
      {/* ESCRITORIO / IPAD */}
      <section className="mx-[22px] mt-4 hidden overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)] md:block xl:mx-7">
        <div className="flex items-center justify-between gap-2.5 border-b border-[#eceef3] px-5 py-[15px]">
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#1c1c22]">
            Servicios anteriores
          </h2>
          <Link
            href="/dashboard/mantenimientos"
            className="whitespace-nowrap text-[12.5px] font-bold text-[#3b5bdb] hover:underline"
          >
            Ver todos los mantenimientos ›
          </Link>
        </div>

        {serviciosAnteriores.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13.5px] text-[#6a6a74]">
            {query
              ? "No hay servicios anteriores que coincidan con su búsqueda."
              : "Aún no hay servicios registrados en fechas anteriores."}
          </p>
        ) : (
          <div>
            {serviciosAnteriores.map((item, idx) => (
              <div
                key={item.id}
                className={`grid grid-cols-[80px_1.3fr_1.4fr_110px] items-center gap-3.5 px-5 py-[9px] ${
                  idx > 0 ? "border-t border-[#f0f1f5]" : ""
                }`}
              >
                <p className="text-[13px] font-bold text-[#1c1c22]">
                  {item.fechaCorta}
                </p>
                <div className="flex min-w-0 items-center gap-3">
                  <CarThumb modelo={item.modelo} width={60} height={40} radius={10} />
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                      {item.modelo}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#5b5b66]">
                      {item.dueno} · {item.placa}
                    </p>
                  </div>
                </div>
                <p className="truncate text-[13px] text-[#4a4a54]">{item.servicio}</p>
                <div className="text-right">
                  <StatusChip chip="anterior" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MÓVIL SERVICIOS ANTERIORES */}
      <section className="md:hidden">
        <div className="mx-4 mb-2.5 mt-5 flex items-center justify-between">
          <h2 className="text-[15px] font-bold tracking-[-0.02em]">
            Servicios anteriores
          </h2>
          <Link
            href="/dashboard/mantenimientos"
            className="text-[12.5px] font-bold text-[#3b5bdb]"
          >
            Ver todos ›
          </Link>
        </div>
        <div className="mx-4 rounded-[22px] bg-white px-3.5 py-0.5 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
          {serviciosAnteriores.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[#6a6a74]">
              {query
                ? "No hay servicios anteriores que coincidan."
                : "Aún no hay servicios registrados en fechas anteriores."}
            </p>
          ) : (
            serviciosAnteriores.map((item, idx) => (
              <div
                key={item.id}
                className={`flex items-center gap-3 py-[11px] ${
                  idx > 0 ? "border-t border-[#f0f1f5]" : ""
                }`}
              >
                <CarThumb modelo={item.modelo} width={60} height={40} radius={10} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-[#1c1c22]">
                    {item.modelo}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-[#5b5b66]">
                    {item.dueno} · {item.placa}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-[1.35] text-[#5b5b66]">
                    {item.servicio}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <StatusChip chip="anterior" />
                  <p className="mt-1 whitespace-nowrap text-[11.5px] text-[#6a6a74]">
                    {item.fechaCorta}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
