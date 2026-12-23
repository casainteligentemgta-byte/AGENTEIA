"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Car,
  Check,
  ChevronDown,
  ClipboardCheck,
  Columns2,
  LayoutGrid,
  Pencil,
  Phone,
  Plus,
  Search,
  Table2,
  Wrench,
  X,
} from "lucide-react";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import { RevisionForm } from "@/components/dashboard/revision-form";
import { getJacServiceTheme } from "@/lib/brand/jac-theme";
import { formatUsdVe } from "@/lib/brand/jac-taller-mantenimientos";
import {
  buildRecordatorioWhatsAppUrl,
  countJacVehiculosPorEstado,
  filterJacVehiculos,
  filterJacVehiculosBase,
  formatDiasRelativos,
  formatFechaCortaVe,
  formatKmVehiculo,
  JAC_VEHICULO_ESTADO_META,
  type JacVehiculoEstado,
  type JacVehiculoItem,
  type JacVehiculosData,
} from "@/lib/brand/jac-taller-vehiculos";
import type { TipoIndustria } from "@/lib/platform/types";
import type { Repuesto } from "@/lib/repuestos/types";

type ViewMode = "ficha" | "galeria" | "tabla";
type EstadoFilter = "todos" | JacVehiculoEstado;

const VIEW_STORAGE_KEY = "jac-vehiculos-vista";

type Props = {
  data: JacVehiculosData;
  tipoIndustria: TipoIndustria;
  vehiculos: { id: string; placa: string; nombre_cliente: string | null }[];
  catalogoRepuestos: Repuesto[];
  previewMode?: boolean;
};

const CARD = "rounded-[18px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

function isViewMode(value: unknown): value is ViewMode {
  return value === "ficha" || value === "galeria" || value === "tabla";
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

function EstadoChip({ estado, className = "" }: { estado: JacVehiculoEstado; className?: string }) {
  const meta = JAC_VEHICULO_ESTADO_META[estado];
  return (
    <span
      className={"inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-none " + className}
      style={{ backgroundColor: meta.bg, color: meta.fg }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.fg }} />
      {meta.label}
    </span>
  );
}

function PlateBadge({ placa }: { placa: string }) {
  return (
    <span className="inline-block shrink-0 rounded-md border border-[#dde0e8] bg-white px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#1c1c22]">
      {placa}
    </span>
  );
}

function ProgressBar({ item, small = false }: { item: JacVehiculoItem; small?: boolean }) {
  if (!item.proximo || item.proximo.progreso == null) return null;
  const color = item.proximo.dias <= 0 ? "#c48412" : "#1c1c22";
  return (
    <div
      className={(small ? "h-[5px]" : "h-1.5") + " w-full overflow-hidden rounded-full bg-[#e6e8ef]"}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={item.proximo.progreso}
      aria-label="Avance hacia el próximo servicio"
    >
      <div
        className="h-full rounded-full"
        style={{ width: String(item.proximo.progreso) + "%", backgroundColor: color }}
      />
    </div>
  );
}

function proximoTexto(item: JacVehiculoItem): string {
  if (!item.proximo) return "Sin próximo servicio programado";
  const cuando =
    item.proximo.dias <= 1 ? formatDiasRelativos(item.proximo.dias) : formatFechaCortaVe(item.proximo.fecha);
  const km = item.proximo.kmObjetivo != null ? " · " + formatKmVehiculo(item.proximo.kmObjetivo) : "";
  return cuando + km;
}

function CategoryCircle({ categoria, size = 28 }: { categoria: string; size?: number }) {
  const theme = getJacServiceTheme(categoria);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, backgroundColor: theme.bg, color: theme.fg }}
    >
      <JacCategoryIcon id={categoria} className={size <= 24 ? "h-3 w-3" : "h-3.5 w-3.5"} />
    </span>
  );
}

function DuotoneCar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 11.5 6.8 6.8A2 2 0 0 1 8.67 5.5h6.66a2 2 0 0 1 1.87 1.3L19 11.5v5a1.5 1.5 0 0 1-1.5 1.5H17a1 1 0 0 1-1-1v-.5H8v.5a1 1 0 0 1-1 1h-.5A1.5 1.5 0 0 1 5 16.5v-5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="14" r="1" fill="currentColor" />
      <circle cx="16" cy="14" r="1" fill="currentColor" />
    </svg>
  );
}

function DuotoneCalendar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="17" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" />
      <path d="M8 2.5v3M16 2.5v3M3 9.5h18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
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

function DuotoneUser({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" />
      <path d="M4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

const TONO: Record<string, { bg: string; fg: string }> = {
  green: { bg: "#e6f6ec", fg: "#1f8a4c" },
  amber: { bg: "#fff3d8", fg: "#a86f0a" },
  red: { bg: "#fde8ea", fg: "#c8141c" },
  gray: { bg: "#eef0f5", fg: "#5b5b66" },
};

export function JacWorkshopVehiculos({
  data,
  tipoIndustria,
  vehiculos,
  catalogoRepuestos,
  previewMode = false,
}: Props) {
  const [viewMode, setViewMode] = useState<ViewMode>("ficha");
  const [query, setQuery] = useState("");
  const [estado, setEstado] = useState<EstadoFilter>("todos");
  const [modelo, setModelo] = useState("todos");
  const [anio, setAnio] = useState("todos");
  const [selectedId, setSelectedId] = useState<string | null>(data.items[0]?.id ?? null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Restaura la vista elegida: primero el parámetro de la URL, luego localStorage.
  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("vista");
      if (isViewMode(fromUrl)) {
        setViewMode(fromUrl);
        return;
      }
      const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
      if (isViewMode(stored)) setViewMode(stored);
    } catch {
      /* almacenamiento no disponible */
    }
  }, []);

  function changeView(next: ViewMode) {
    setViewMode(next);
    setMobileDetail(false);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
      const url = new URL(window.location.href);
      url.searchParams.set("vista", next);
      window.history.replaceState(window.history.state, "", url.toString());
    } catch {
      /* almacenamiento no disponible */
    }
  }

  const modelos = useMemo(
    () => Array.from(new Set(data.items.map((i) => i.modelo))).sort((a, b) => a.localeCompare(b, "es")),
    [data.items]
  );
  const anios = useMemo(
    () =>
      Array.from(new Set(data.items.map((i) => i.anio).filter((a): a is number => a != null))).sort(
        (a, b) => b - a
      ),
    [data.items]
  );

  const base = useMemo(
    () => filterJacVehiculosBase(data.items, { query, modelo, anio }),
    [data.items, query, modelo, anio]
  );
  const counts = useMemo(() => countJacVehiculosPorEstado(base), [base]);
  const filtered = useMemo(
    () => filterJacVehiculos(data.items, { query, modelo, anio, estado }),
    [data.items, query, modelo, anio, estado]
  );

  const active: JacVehiculoItem | null =
    filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  function selectVehicle(id: string, openDetail = false) {
    setSelectedId(id);
    setNotice(null);
    if (openDetail) {
      setViewMode("ficha");
      setMobileDetail(true);
    }
  }

  function handleReminder(item: JacVehiculoItem) {
    const url = buildRecordatorioWhatsAppUrl(item, data.tallerNombre);
    if (!url) {
      setNotice(
        "Este vehículo no tiene un teléfono registrado para su propietario. Regístrelo en la ficha del vehículo para poder enviar el recordatorio."
      );
      return;
    }
    setNotice(null);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const pills: { key: EstadoFilter; label: string }[] = [
    { key: "todos", label: "Todos" },
    { key: "taller", label: "En taller hoy" },
    { key: "pendiente", label: "Servicio para hoy" },
    { key: "proximo", label: "Servicio próximo" },
  ];
  if (counts.sin > 0 || estado === "sin") pills.push({ key: "sin", label: "Sin programar" });

  const kpis = [
    {
      label: "Vehículos registrados",
      value: data.kpis.vehiculosRegistrados,
      sub: "En la flota del taller",
      bg: "#e8eefe",
      fg: "#3b5bdb",
      icon: <DuotoneCar className="h-5 w-5" />,
    },
    {
      label: "Servicio pendiente o próximo",
      value: data.kpis.servicioPendienteOProximo,
      sub: "Con recordatorio programado",
      bg: "#fff3d8",
      fg: "#c48412",
      icon: <DuotoneCalendar className="h-5 w-5" />,
    },
    {
      label: "Atendidos este mes",
      value: data.kpis.atendidosMes,
      sub: data.mesActualLabel.charAt(0).toUpperCase() + data.mesActualLabel.slice(1),
      bg: "#e6f6ec",
      fg: "#1f8a4c",
      icon: <DuotoneWrench className="h-5 w-5" />,
    },
    {
      label: "Propietarios",
      value: data.kpis.propietarios,
      sub: "Clientes con vehículos registrados",
      bg: "#eee8fe",
      fg: "#5b3fd6",
      icon: <DuotoneUser className="h-5 w-5" />,
    },
  ];

  const views: { key: ViewMode; label: string; icon: React.ReactNode }[] = [
    { key: "ficha", label: "Ficha y lista", icon: <Columns2 className="h-4 w-4" /> },
    { key: "galeria", label: "Galería", icon: <LayoutGrid className="h-4 w-4" /> },
    { key: "tabla", label: "Tabla", icon: <Table2 className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f3f4f8] px-4 py-5 text-[#111114] sm:px-5 lg:px-7 lg:py-5">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-3">
        {/* Cabecera */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.025em] text-[#111114] sm:text-[26px]">
              Vehículos
            </h1>
            <p className="mt-1 text-[13px] font-medium text-[#646673]">
              Consulte y gestione la flota registrada en el taller · {data.fechaLarga}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/dashboard/inspeccion"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e3e5ec] bg-white px-3.5 text-[13px] font-semibold text-[#1c1c22] shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:bg-[#f8f9fc]"
            >
              <ClipboardCheck className="h-4 w-4 text-[#5b5b66]" />
              Inspección de ingreso
            </Link>
            <Link
              href="/dashboard/vehiculos/nuevo"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#141418] px-4 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.12)] transition hover:bg-[#26262e]"
            >
              <Plus className="h-4 w-4" />
              Registrar vehículo
            </Link>
          </div>
        </header>

        {/* Indicadores */}
        <section aria-label="Indicadores de vehículos" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {kpis.map((k) => (
            <div key={k.label} className={CARD + " flex items-center gap-2.5 px-3 py-2.5 xl:gap-3 xl:px-4 xl:py-3"}>
              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full xl:h-10 xl:w-10"
                style={{ backgroundColor: k.bg, color: k.fg }}
              >
                {k.icon}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium leading-tight text-[#646673] xl:text-[12px]">{k.label}</p>
                <p className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#111114]">{k.value}</p>
                <p className="hidden text-[11px] leading-tight text-[#8a8a94] sm:block">{k.sub}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Controles */}
        <section aria-label="Búsqueda y filtros" className="flex flex-wrap items-center gap-2">
          <div className="inline-flex shrink-0 rounded-xl border border-[#e3e5ec] bg-white p-1" role="tablist" aria-label="Vista">
            {views.map((v) => (
              <button
                key={v.key}
                type="button"
                role="tab"
                aria-selected={viewMode === v.key}
                onClick={() => changeView(v.key)}
                className={
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition " +
                  (viewMode === v.key ? "bg-[#141418] text-white" : "text-[#5b5b66] hover:bg-[#f3f4f8]")
                }
              >
                {v.icon}
                {v.label}
              </button>
            ))}
          </div>
          <label className="relative order-last flex h-10 w-full min-w-0 items-center xl:order-none xl:w-auto xl:flex-1">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#8a8a94]" />
            <span className="sr-only">Buscar vehículo</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busque por placa, propietario, modelo o serial"
              className="h-10 w-full rounded-xl border border-[#e3e5ec] bg-white pl-9 pr-3 text-[13px] text-[#1c1c22] placeholder:text-[#8a8a94] focus:border-[#b9bdca] focus:outline-none"
            />
          </label>
          <div className="ml-auto flex items-center gap-2 xl:ml-0">
            <label className="relative inline-flex h-10 items-center rounded-xl border border-[#e3e5ec] bg-white pl-3 pr-8 text-[12.5px] font-semibold text-[#1c1c22]">
              <span className="mr-1 font-medium text-[#6a6a74]">Modelo:</span>
              <select
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                className="appearance-none bg-transparent pr-1 font-semibold focus:outline-none"
                aria-label="Filtrar por modelo"
              >
                <option value="todos">Todos</option>
                {modelos.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#6a6a74]" />
            </label>
            <label className="relative inline-flex h-10 items-center rounded-xl border border-[#e3e5ec] bg-white pl-3 pr-8 text-[12.5px] font-semibold text-[#1c1c22]">
              <span className="mr-1 font-medium text-[#6a6a74]">Año:</span>
              <select
                value={anio}
                onChange={(e) => setAnio(e.target.value)}
                className="appearance-none bg-transparent pr-1 font-semibold focus:outline-none"
                aria-label="Filtrar por año"
              >
                <option value="todos">Todos</option>
                {anios.map((a) => (
                  <option key={a} value={String(a)}>
                    {a}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#6a6a74]" />
            </label>
          </div>
        </section>

        {/* Pastillas de estado */}
        <section aria-label="Estados" className="flex flex-wrap items-center gap-2">
          {pills.map((p) => {
            const on = estado === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setEstado(p.key)}
                aria-pressed={on}
                className={
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition " +
                  (on
                    ? "bg-[#141418] text-white"
                    : "border border-[#e3e5ec] bg-white text-[#4a4a54] hover:bg-[#f8f9fc]")
                }
              >
                {p.label}
                <span className={on ? "text-white/80" : "text-[#8a8a94]"}>{counts[p.key]}</span>
              </button>
            );
          })}
          {previewMode && <span className="ml-auto text-[12px] text-[#8a8a94]">Datos de ejemplo</span>}
        </section>

        {data.cargaFallida && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
            No fue posible consultar la flota en este momento. Inténtelo nuevamente más tarde.
          </div>
        )}

        {filtered.length === 0 ? (
          <div className={CARD + " px-6 py-16 text-center"}>
            <p className="text-[15px] font-bold text-[#111114]">
              {data.items.length === 0 && !data.cargaFallida
                ? "Todavía no hay vehículos registrados"
                : "No se encontraron vehículos con estos criterios"}
            </p>
            <p className="mt-1 text-[13px] text-[#646673]">
              {data.items.length === 0 && !data.cargaFallida
                ? "Registre el primer vehículo para comenzar a gestionar la flota."
                : "Ajuste la búsqueda o los filtros para ver otros vehículos."}
            </p>
          </div>
        ) : viewMode === "ficha" ? (
          <section
            aria-label="Ficha y lista"
            className="grid min-h-0 gap-3 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[420px_minmax(0,1fr)]"
          >
            {/* Lista */}
            <div className={CARD + " flex min-h-0 flex-col overflow-hidden " + (mobileDetail ? "hidden lg:flex" : "flex")}>
              <div className="flex items-center justify-between px-4 pb-1.5 pt-3.5">
                <h2 className="text-[15px] font-bold">Flota registrada</h2>
                <span className="text-[12.5px] font-semibold text-[#6a6a74]">
                  {filtered.length} {filtered.length === 1 ? "vehículo" : "vehículos"}
                </span>
              </div>
              <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-2.5">
                {filtered.map((item) => {
                  const on = active?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectVehicle(item.id, true)}
                      aria-pressed={on}
                      className={
                        "flex w-full items-start gap-3 rounded-[14px] px-3 py-2.5 text-left transition " +
                        (on ? "bg-[#f3f4f8] shadow-[inset_3px_0_0_#1c1c22]" : "hover:bg-[#f8f9fc]")
                      }
                    >
                      <span className="relative mt-0.5 block h-11 w-[66px] shrink-0 overflow-hidden rounded-[10px] bg-[#eceef3]">
                        <JacCarPhoto modelo={item.modelo} alt="" sizes="66px" />
                      </span>
                      <span className="block min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0 text-[14px] font-bold leading-snug text-[#111114]">
                            {item.modelo}
                            {item.anio != null && (
                              <small className="ml-1 text-[12px] font-semibold text-[#6a6a74]">· {item.anio}</small>
                            )}
                          </span>
                          <EstadoChip estado={item.estado} />
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-[#5b5b66]">
                          <PlateBadge placa={item.placa} />
                          <span className="min-w-0 break-words">{item.propietario}</span>
                        </span>
                        <span className="mt-1.5 flex items-center gap-2.5">
                          {item.proximo ? (
                            <>
                              <span className="min-w-0 flex-1">
                                <ProgressBar item={item} small />
                              </span>
                              <span className="shrink-0 text-[11px] font-semibold text-[#6a6a74]">
                                Próximo: <b className="text-[#1c1c22]">{proximoTexto(item)}</b>
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#8a8a94]">
                              Sin próximo servicio programado
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ficha activa */}
            <div className={"min-h-0 min-w-0 " + (mobileDetail ? "block" : "hidden lg:block")}>
              {active && (
                <VehicleProfile
                  item={active}
                  notice={notice}
                  onReminder={() => handleReminder(active)}
                  onRegister={() => setShowRegisterModal(true)}
                  onBack={() => setMobileDetail(false)}
                />
              )}
            </div>
          </section>
        ) : viewMode === "galeria" ? (
          <section aria-label="Galería de vehículos" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((item) => (
              <article key={item.id} className={CARD + " flex flex-col overflow-hidden"}>
                <div className="relative h-[120px] bg-[#eceef3]">
                  <JacCarPhoto modelo={item.modelo} alt="" sizes="(min-width: 1280px) 25vw, 50vw" />
                  <span className="absolute left-3 top-3">
                    <PlateBadge placa={item.placa} />
                  </span>
                  <span className="absolute right-3 top-3">
                    <EstadoChip estado={item.estado} />
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-2.5 p-4">
                  <div>
                    <p className="text-[15px] font-bold leading-snug">
                      {item.modelo}
                      {item.anio != null && <span className="ml-1 text-[12px] font-semibold text-[#6a6a74]">· {item.anio}</span>}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#5b5b66]">
                      {item.propietario} · {formatKmVehiculo(item.km)}
                    </p>
                  </div>
                  <div className="space-y-1 text-[12px] text-[#5b5b66]">
                    <div className="flex justify-between gap-2">
                      <span>Último servicio</span>
                      <b className="text-right font-semibold text-[#1c1c22]">
                        {item.ultimoServicio ? formatFechaCortaVe(item.ultimoServicio.fecha) : "Sin registro"}
                      </b>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Próximo servicio</span>
                      <b className={"text-right font-semibold " + (item.proximo ? "text-[#1c1c22]" : "text-[#9a9aa4]")}>
                        {item.proximo ? proximoTexto(item) : "Sin programar"}
                      </b>
                    </div>
                    {item.proximo && <ProgressBar item={item} />}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => selectVehicle(item.id, true)}
                      className="inline-flex h-8 items-center rounded-lg bg-[#141418] px-3 text-[12px] font-semibold text-white hover:bg-[#26262e]"
                    >
                      Ver ficha
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRegisterModal(true)}
                      className="inline-flex h-8 items-center rounded-lg border border-[#e3e5ec] bg-white px-3 text-[12px] font-semibold text-[#1c1c22] hover:bg-[#f8f9fc]"
                    >
                      Registrar servicio
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReminder(item)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e3e5ec] bg-white px-3 text-[12px] font-semibold text-[#1c1c22] hover:bg-[#f8f9fc]"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      Enviar recordatorio
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {notice && (
              <p className="col-span-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900" role="status">
                {notice}
              </p>
            )}
          </section>
        ) : (
          <section aria-label="Tabla de vehículos" className={CARD + " overflow-hidden"}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#eceef3] text-[11.5px] font-semibold text-[#6a6a74]">
                    <th className="px-4 py-3 font-semibold">Vehículo</th>
                    <th className="px-3 py-3 font-semibold">Placa</th>
                    <th className="px-3 py-3 font-semibold">Propietario</th>
                    <th className="px-3 py-3 font-semibold">Odómetro</th>
                    <th className="px-3 py-3 font-semibold">Último servicio</th>
                    <th className="px-3 py-3 font-semibold">Próximo servicio</th>
                    <th className="px-3 py-3 font-semibold">Estado</th>
                    <th className="px-3 py-3 font-semibold"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id} className="border-b border-[#f0f1f5] last:border-0 hover:bg-[#f8f9fc]">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="relative block h-9 w-14 shrink-0 overflow-hidden rounded-lg bg-[#eceef3]">
                            <JacCarPhoto modelo={item.modelo} alt="" sizes="56px" />
                          </span>
                          <span className="font-bold text-[#111114]">
                            {item.modelo}
                            {item.anio != null && <span className="ml-1 text-[11.5px] font-semibold text-[#6a6a74]">· {item.anio}</span>}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5"><PlateBadge placa={item.placa} /></td>
                      <td className="px-3 py-2.5 text-[#3a3a44]">{item.propietario}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[#3a3a44]">{formatKmVehiculo(item.km)}</td>
                      <td className="px-3 py-2.5 text-[#3a3a44]">
                        {item.ultimoServicio ? (
                          <>
                            <span className="block whitespace-nowrap font-semibold text-[#1c1c22]">
                              {formatFechaCortaVe(item.ultimoServicio.fecha)}
                            </span>
                            <span className="block text-[11.5px] text-[#6a6a74]">{item.ultimoServicio.descripcion}</span>
                          </>
                        ) : (
                          <span className="text-[#9a9aa4]">Sin registro</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {item.proximo ? (
                          <div className="min-w-[120px] space-y-1">
                            <span className="block whitespace-nowrap font-semibold text-[#1c1c22]">
                              {formatFechaCortaVe(item.proximo.fecha)}
                              {item.proximo.kmObjetivo != null && " · " + formatKmVehiculo(item.proximo.kmObjetivo)}
                            </span>
                            <ProgressBar item={item} small />
                          </div>
                        ) : (
                          <span className="text-[#9a9aa4]">Sin programar</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5"><EstadoChip estado={item.estado} /></td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => selectVehicle(item.id, true)}
                          className="whitespace-nowrap rounded-lg border border-[#e3e5ec] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#1c1c22] hover:bg-[#f8f9fc]"
                        >
                          Ver ficha
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {notice && (
              <p className="border-t border-[#f0f1f5] px-4 py-3 text-[13px] text-amber-900" role="status">
                {notice}
              </p>
            )}
          </section>
        )}
      </div>

      {showRegisterModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="registrar-servicio-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowRegisterModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-zinc-950 p-4 text-zinc-100 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 id="registrar-servicio-titulo" className="text-lg font-bold text-white">
                  Registrar servicio
                </h2>
                <p className="text-xs text-zinc-400">
                  Complete los datos del vehículo, el servicio y los repuestos aplicados.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                aria-label="Cerrar ventana"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <RevisionForm tipoIndustria={tipoIndustria} vehiculos={vehiculos} catalogoRepuestos={catalogoRepuestos} />
          </div>
        </div>
      )}
    </div>
  );
}

function VehicleProfile({
  item,
  notice,
  onReminder,
  onRegister,
  onBack,
}: {
  item: JacVehiculoItem;
  notice: string | null;
  onReminder: () => void;
  onRegister: () => void;
  onBack: () => void;
}) {
  const detailHref = "/dashboard/vehiculos/" + item.id;
  const reminderDisabled = !item.telefono;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex w-fit items-center gap-1 text-[13px] font-semibold text-[#3b5bdb] lg:hidden"
      >
        ← Volver a la lista
      </button>

      {/* Encabezado de la ficha */}
      <div className={CARD + " flex flex-wrap items-center gap-3 px-4 py-2.5"}>
        <div className="relative h-[62px] w-[104px] shrink-0 overflow-hidden rounded-xl bg-[#eceef3] sm:h-[66px] sm:w-[120px]">
          <JacCarPhoto modelo={item.modelo} alt="" sizes="120px" />
        </div>
        <div className="min-w-[200px] flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.03em] text-[#6a6a74]">Ficha del vehículo</p>
          <h2 className="mt-0.5 text-[19px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[21px]">
            {item.modelo}
            {item.anio != null && " · " + item.anio}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-[#4a4a54]">
            <PlateBadge placa={item.placa} />
            {item.color && <span>{item.color}</span>}
            <span>·</span>
            <span>{formatKmVehiculo(item.km)}</span>
            <EstadoChip estado={item.estado} />
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            href={detailHref}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[11px] border border-[#e3e5ec] bg-white px-3 text-[12.5px] font-semibold text-[#1c1c22] hover:bg-[#f8f9fc]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </Link>
          <button
            type="button"
            onClick={onRegister}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[11px] bg-[#141418] px-3 text-[12.5px] font-semibold text-white hover:bg-[#26262e]"
          >
            <Wrench className="h-3.5 w-3.5" />
            Registrar servicio
          </button>
        </div>

        {/* Datos integrados: solo en pantallas medianas (iPad horizontal) */}
        <dl className="hidden w-full grid-cols-7 gap-x-3 gap-y-1 border-t border-[#f0f1f5] pt-2 lg:grid xl:hidden">
          <DatosCells item={item} />
        </dl>
      </div>

      {/* Datos del vehículo: escritorio y móvil */}
      <div className={CARD + " px-4 py-2 lg:hidden xl:block"}>
        <div className="flex items-center justify-between">
          <h3 className="text-[13.5px] font-bold">Datos del vehículo</h3>
          <Link href={detailHref} className="text-[12px] font-semibold text-[#3b5bdb] hover:underline">
            Editar
          </Link>
        </div>
        <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4 xl:grid-cols-[1.2fr_.55fr_.8fr_1.15fr_1.2fr_1.3fr_1.05fr]">
          <DatosCells item={item} />
        </dl>
      </div>

      {/* Propietario, próximo servicio, recordatorios */}
      <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
        <div className={CARD + " px-3.5 py-2.5"}>
          <h3 className="text-[13.5px] font-bold">Propietario</h3>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-[12px] font-bold text-white">
              {initials(item.propietario)}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold leading-tight">{item.propietario}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11.5px] text-[#5b5b66]">
                <Phone className="h-3 w-3" />
                {formatTelefono(item.telefono)} · {item.vehiculosPropietario}{" "}
                {item.vehiculosPropietario === 1 ? "vehículo" : "vehículos"}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-start gap-2 rounded-xl bg-[#f8f9fb] px-2.5 py-1.5">
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
              style={
                item.vinculado
                  ? { backgroundColor: "#e6f6ec", color: "#1f8a4c" }
                  : { backgroundColor: "#fff3d8", color: "#a86f0a" }
              }
            >
              {item.vinculado ? <Check className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold leading-tight">
                {item.vinculado ? "Vinculado a la app del propietario" : "Pendiente de vincular a la app"}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#6a6a74]">
                {item.vinculado
                  ? "Código de reclamo anulado al vincularse"
                  : item.codigoReclamo
                    ? "Código de reclamo: " + item.codigoReclamo
                    : "Sin código de reclamo generado"}
              </p>
            </div>
          </div>
        </div>

        <div className={CARD + " px-3.5 py-2.5"}>
          <h3 className="text-[13.5px] font-bold">Próximo servicio</h3>
          {item.proximo ? (
            <div className="mt-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[#3a3a44]">
                  {formatFechaCortaVe(item.proximo.fecha)}
                </span>
                {item.proximo.kmObjetivo != null && (
                  <b className="text-[13px] text-[#111114]">{formatKmVehiculo(item.proximo.kmObjetivo)}</b>
                )}
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#6a6a74]">{formatDiasRelativos(item.proximo.dias)}</p>
              <div className="mt-2">
                <ProgressBar item={item} />
              </div>
              <div className="mt-1 flex justify-between gap-2 text-[11px] text-[#6a6a74]">
                <span>{item.km != null ? formatKmVehiculo(item.km) + " registrados" : "Odómetro sin registrar"}</span>
                {item.proximo.faltanKm != null && <span>Faltan {formatKmVehiculo(item.proximo.faltanKm)}</span>}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-[#8a8a94]">Sin próximo servicio programado.</p>
          )}
        </div>

        <div className={CARD + " px-3.5 py-2.5"}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-bold">Recordatorios</h3>
            <Link href="/dashboard/recordatorios" className="text-[12px] font-semibold text-[#3b5bdb] hover:underline">
              Ver todos
            </Link>
          </div>
          {item.recordatorios.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-[#8a8a94]">Sin recordatorios pendientes.</p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {item.recordatorios.slice(0, 2).map((r) => (
                <li key={r.id} className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fff3d8] text-[#c48412]">
                    <DuotoneCalendar className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold leading-tight">{formatFechaCortaVe(r.fecha)}</p>
                    <p className="text-[11px] text-[#6a6a74]">
                      {r.kmObjetivo != null ? "Objetivo: " + formatKmVehiculo(r.kmObjetivo) : "Sin kilometraje objetivo"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {item.recordatorios.length > 0 && (
            <div className="mt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff3d8] px-2.5 py-1 text-[11px] font-bold text-[#a86f0a]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#a86f0a]" />
                Pendiente{item.recordatorios.length > 1 ? "s: " + item.recordatorios.length : ""}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Historial y revisión */}
      <div className="grid min-h-0 flex-1 items-start gap-2 lg:grid-cols-2">
        <div className={CARD + " min-h-0 px-3.5 py-2.5"}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-bold">Historial de servicios</h3>
            {item.historial.length > 0 && (
              <span className="text-[11.5px] font-semibold text-[#6a6a74]">
                {item.historial.length} {item.historial.length === 1 ? "servicio" : "servicios"} ·{" "}
                {formatUsdVe(item.historialTotal)}
              </span>
            )}
          </div>
          {item.historial.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-[#8a8a94]">Este vehículo aún no tiene servicios registrados.</p>
          ) : (
            <ul className="mt-1">
              {item.historial.map((h) => (
                <li
                  key={h.id}
                  className="grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2 border-t border-[#f0f1f5] py-1 first:border-0"
                >
                  <CategoryCircle categoria={h.categoria} size={26} />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold leading-snug text-[#1c1c22]">{h.descripcion}</p>
                    <p className="text-[11px] text-[#6a6a74]">
                      {formatFechaCortaVe(h.fecha)}
                      {h.kilometraje != null && " · " + formatKmVehiculo(h.kilometraje)}
                    </p>
                  </div>
                  <span className="text-[12px] font-bold text-[#1c1c22]">
                    {h.costo != null ? formatUsdVe(h.costo) : "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={CARD + " flex min-h-0 flex-col px-3.5 py-2.5"}>
          <h3 className="text-[13.5px] font-bold">Revisión de la última visita</h3>
          {item.revision ? (
            <>
              <p className="mt-0.5 text-[11.5px] text-[#6a6a74]">
                {formatFechaCortaVe(item.revision.fecha)} · {item.revision.descripcion}
              </p>
              <ul className="mt-1.5 space-y-1">
                {item.revision.items.map((rv) => {
                  const tono = TONO[rv.tono];
                  return (
                    <li key={rv.categoria} className="rounded-xl bg-[#f8f9fb] px-2.5 py-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold">
                          <CategoryCircle categoria={rv.categoria} size={22} />
                          {rv.nombre}
                        </span>
                        <span
                          className="inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                          style={{ backgroundColor: tono.bg, color: tono.fg }}
                        >
                          {rv.estadoLabel}
                        </span>
                      </div>
                      {rv.nota && <p className="mt-0.5 text-[11.5px] leading-snug text-[#5b5b66]">{rv.nota}</p>}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-[12.5px] text-[#8a8a94]">
              No hay una revisión por categorías registrada para este vehículo.
            </p>
          )}

          <div className="mt-2.5 border-t border-[#f0f1f5] pt-2">
            <h3 className="text-[13.5px] font-bold">Repuestos</h3>
            {item.repuestos.length === 0 ? (
              <p className="mt-1 rounded-xl bg-[#f8f9fb] px-2.5 py-1.5 text-[12px] text-[#6a6a74]">
                Sin repuestos registrados para los servicios de este vehículo.
              </p>
            ) : (
              <ul className="mt-1 space-y-1">
                {item.repuestos.map((rp) => (
                  <li key={rp.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="min-w-0 text-[#1c1c22]">
                      {rp.nombre}
                      {rp.cantidad > 1 && <span className="text-[#6a6a74]"> × {rp.cantidad}</span>}
                    </span>
                    <span className="shrink-0 font-bold">{formatUsdVe(rp.subtotal)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Acciones */}
      <div className={CARD + " flex flex-wrap items-center gap-2 px-3 py-2 xl:flex-nowrap"}>
        <Link
          href={"/dashboard/vehiculos/" + item.id + "/inspeccion"}
          className="flex min-w-0 flex-1 basis-[220px] items-center gap-2.5 xl:basis-auto rounded-xl px-1 py-0.5 hover:bg-[#f8f9fc]"
        >
          <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#e8eefe] text-[#3b5bdb]">
            <ClipboardCheck className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[13px] font-bold leading-tight">Inspección de ingreso</span>
            <span className="mt-0.5 block text-[11.5px] leading-snug text-[#6a6a74]">
              {item.inspeccionRegistrada
                ? "Inspección de ingreso registrada"
                : "Este vehículo aún no tiene inspección de ingreso"}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onReminder}
          aria-disabled={reminderDisabled}
          title={reminderDisabled ? "Sin teléfono registrado" : undefined}
          className={
            "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[11px] border border-[#e3e5ec] bg-white px-3 text-[12.5px] font-semibold " +
            (reminderDisabled ? "cursor-not-allowed text-[#9a9aa4]" : "text-[#1c1c22] hover:bg-[#f8f9fc]")
          }
        >
          <Bell className="h-3.5 w-3.5" />
          Enviar recordatorio
        </button>
        <Link
          href={detailHref}
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[11px] border border-[#e3e5ec] bg-white px-3 text-[12.5px] font-semibold text-[#1c1c22] hover:bg-[#f8f9fc]"
        >
          <Car className="h-3.5 w-3.5" />
          Ver ficha completa
        </Link>
        <button
          type="button"
          onClick={onRegister}
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[11px] bg-[#141418] px-3 text-[12.5px] font-semibold text-white hover:bg-[#26262e]"
        >
          <Wrench className="h-3.5 w-3.5" />
          Registrar servicio
        </button>
        {(notice || reminderDisabled) && (
          <p className="basis-full text-[12px] leading-snug text-[#8a5a06]" role="status">
            {notice ??
              "Este vehículo no tiene un teléfono registrado para su propietario; el recordatorio no puede enviarse."}
          </p>
        )}
      </div>
    </div>
  );
}

function DatosCells({ item }: { item: JacVehiculoItem }) {
  const cells: { l: string; v: string; none?: boolean }[] = [
    { l: "Modelo", v: item.modelo },
    { l: "Año", v: item.anio != null ? String(item.anio) : "Sin registrar", none: item.anio == null },
    { l: "Color", v: item.color ?? "Sin registrar", none: !item.color },
    { l: "Odómetro registrado", v: item.km != null ? formatKmVehiculo(item.km) : "Sin registrar", none: item.km == null },
    { l: "Registrado en el taller", v: formatFechaCortaVe(item.registradoFecha) },
    { l: "Serial de chasis (VIN)", v: item.serialCarroceria ?? "Sin registrar", none: !item.serialCarroceria },
    { l: "Serial del motor", v: item.serialMotor ?? "Sin registrar", none: !item.serialMotor },
  ];
  return (
    <>
      {cells.map((c) => (
        <div key={c.l} className="min-w-0">
          <dt className="text-[10.5px] leading-tight text-[#6a6a74]">{c.l}</dt>
          <dd className={"mt-0.5 break-words text-[12.5px] font-bold leading-tight " + (c.none ? "font-semibold text-[#9a9aa4]" : "text-[#1c1c22]")}>
            {c.v}
          </dd>
        </div>
      ))}
    </>
  );
}
