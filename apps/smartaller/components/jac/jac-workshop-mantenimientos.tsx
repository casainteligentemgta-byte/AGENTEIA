"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  Car,
  Check,
  ChevronRight,
  ClipboardCheck,
  Download,
  Gauge,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Printer,
  Search,
  Table2,
  X,
} from "lucide-react";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import { RevisionForm } from "@/components/dashboard/revision-form";
import { updateMantenimientoEtapaAction } from "@/app/actions/mantenimientos";
import { getJacServiceTheme } from "@/lib/brand/jac-theme";
import { formatKmVe } from "@/lib/brand/jac-taller-inicio";
import {
  buildMantenimientosCsv,
  filterJacMantenimientos,
  formatUsdVe,
  formatVoltajeVe,
  JAC_CATEGORIA_LABELS,
  JAC_ETAPA_META,
  JAC_ETAPAS_ORDEN,
  type JacMantenimientoCategoria,
  type JacMantenimientoEtapa,
  type JacMantenimientoItem,
  type JacMantenimientosData,
} from "@/lib/brand/jac-taller-mantenimientos";
import type { TipoIndustria } from "@/lib/platform/types";
import type { Repuesto } from "@/lib/repuestos/types";

type ViewMode = "ficha" | "tablero" | "tabla";
type PeriodoOption = 30 | 90 | 365 | "todos";

type VehiculoOption = {
  id: string;
  placa: string;
  nombre_cliente: string | null;
};

type JacWorkshopMantenimientosProps = {
  data: JacMantenimientosData;
  tipoIndustria: TipoIndustria;
  vehiculos: VehiculoOption[];
  catalogoRepuestos: Repuesto[];
  previewMode?: boolean;
};

function StageChip({
  etapa,
  className = "",
}: {
  etapa: JacMantenimientoEtapa;
  className?: string;
}) {
  const meta = JAC_ETAPA_META[etapa];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${className}`}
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
    <span className="inline-block shrink-0 rounded-md border border-[#dde0e8] bg-white px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#1c1c22]">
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

function DuotoneCalendar({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3"
        y="4"
        width="18"
        height="17"
        rx="3"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M8 2.5v3M16 2.5v3M3 9.5h18"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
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

function DuotoneBanknote({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="2.5"
        y="5.5"
        width="19"
        height="13"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="12" cy="12" r="2.75" stroke="currentColor" strokeWidth="1.9" />
      <path d="M6.5 9.5v5M17.5 9.5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CategoryCircle({
  categoria,
  size = "md",
}: {
  categoria: JacMantenimientoCategoria;
  size?: "sm" | "md";
}) {
  const theme = getJacServiceTheme(categoria);
  const box = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const ico = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${box}`}
      style={{ backgroundColor: theme.bg, color: theme.fg }}
    >
      <JacCategoryIcon id={categoria} className={ico} />
    </span>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildWhatsAppUrl(item: JacMantenimientoItem): string | null {
  if (!item.telefono) return null;
  const digits = item.telefono.replace(/\D/g, "");
  if (!digits) return null;
  const phone = digits.startsWith("0") ? `58${digits.slice(1)}` : digits;
  const etapaLabel = JAC_ETAPA_META[item.etapa].label.toLowerCase();
  const text = encodeURIComponent(
    `Estimado/a ${item.cliente}, le informamos que el servicio "${item.servicio}" para su vehículo ${item.modelo} (placa ${item.placa}) se encuentra en etapa: ${etapaLabel}.`
  );
  return `https://wa.me/${phone}?text=${text}`;
}

export function JacWorkshopMantenimientos({
  data,
  tipoIndustria,
  vehiculos,
  catalogoRepuestos,
  previewMode = false,
}: JacWorkshopMantenimientosProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("ficha");
  const [query, setQuery] = useState("");
  const [etapaFilter, setEtapaFilter] = useState<"todas" | JacMantenimientoEtapa>("todas");
  const [categoriaFilter, setCategoriaFilter] = useState<"todas" | JacMantenimientoCategoria>("todas");
  const [periodoDias, setPeriodoDias] = useState<PeriodoOption>(90);
  const [selectedId, setSelectedId] = useState<string | null>(data.items[0]?.id ?? null);
  const [etapaOverrides, setEtapaOverrides] = useState<Record<string, JacMantenimientoEtapa>>({});
  const [notice, setNotice] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [isPending, startTransition] = useTransition();

  const itemsWithOverrides = useMemo(
    () =>
      data.items.map((item) =>
        etapaOverrides[item.id] ? { ...item, etapa: etapaOverrides[item.id] } : item
      ),
    [data.items, etapaOverrides]
  );

  // Counts per stage (respecting search, category, and period, ignoring active stage pill)
  const stageCounts = useMemo(() => {
    const baseFiltered = filterJacMantenimientos(itemsWithOverrides, {
      query,
      categoria: categoriaFilter,
      periodoDias,
      etapa: "todas",
    });
    const counts: Record<"todas" | JacMantenimientoEtapa, number> = {
      todas: baseFiltered.length,
      recibido: 0,
      en_servicio: 0,
      listo_entrega: 0,
      entregado: 0,
    };
    for (const item of baseFiltered) {
      counts[item.etapa] += 1;
    }
    return counts;
  }, [itemsWithOverrides, query, categoriaFilter, periodoDias]);

  const filteredItems = useMemo(
    () =>
      filterJacMantenimientos(itemsWithOverrides, {
        query,
        etapa: etapaFilter,
        categoria: categoriaFilter,
        periodoDias,
      }),
    [itemsWithOverrides, query, etapaFilter, categoriaFilter, periodoDias]
  );

  const activeItem = useMemo(() => {
    if (filteredItems.length === 0) return null;
    const found = filteredItems.find((i) => i.id === selectedId);
    return found ?? filteredItems[0];
  }, [filteredItems, selectedId]);

  const groupedList = useMemo(() => {
    const recibidos = filteredItems.filter((i) => i.etapa === "recibido");
    const hoy = filteredItems.filter((i) => i.etapa !== "recibido" && i.esHoy);
    const anteriores = filteredItems.filter((i) => i.etapa !== "recibido" && !i.esHoy);
    return [
      { key: "recibidos", label: "Por recibir / Recibidos", items: recibidos },
      { key: "hoy", label: "Servicios de hoy", items: hoy },
      { key: "anteriores", label: "Anteriores", items: anteriores },
    ].filter((g) => g.items.length > 0);
  }, [filteredItems]);

  function handleExportCsv() {
    const csv = buildMantenimientosCsv(filteredItems);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mantenimientos-taller.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleStageChange(item: JacMantenimientoItem, nextEtapa: JacMantenimientoEtapa) {
    if (item.etapa === nextEtapa) return;
    setNotice(null);

    if (previewMode) {
      setEtapaOverrides((prev) => ({ ...prev, [item.id]: nextEtapa }));
      setNotice({
        kind: "info",
        text: `Vista previa: etapa actualizada a «${JAC_ETAPA_META[nextEtapa].label}».`,
      });
      return;
    }

    startTransition(async () => {
      const res = await updateMantenimientoEtapaAction({
        mantenimientoId: item.id,
        etapa: nextEtapa,
      });
      if (!res.ok) {
        setNotice({
          kind: "error",
          text:
            res.error ??
            "No se pudo actualizar la etapa del servicio. Inténtelo nuevamente.",
        });
        return;
      }
      setEtapaOverrides((prev) => ({ ...prev, [item.id]: nextEtapa }));
      setNotice({
        kind: "info",
        text: `Etapa actualizada a «${JAC_ETAPA_META[nextEtapa].label}».`,
      });
    });
  }

  function handleNotifyClient(item: JacMantenimientoItem) {
    const url = buildWhatsAppUrl(item);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    setNotice({
      kind: "info",
      text: "Este vehículo no tiene un teléfono registrado para enviar un aviso.",
    });
  }

  function openInDetail(id: string) {
    setSelectedId(id);
    setViewMode("ficha");
  }

  return (
    <div className="min-h-screen bg-[#f3f4f8] px-4 py-5 text-[#111114] sm:px-6 lg:px-7">
      <div className="mx-auto max-w-[1320px] space-y-4">
        {/* Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.025em] text-[#111114] sm:text-[26px]">
              Mantenimientos
            </h1>
            <p className="mt-1 text-[13px] font-medium text-[#646673]">
              Consulte y gestione los servicios del taller por etapa · {data.fechaLarga}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e3e5ec] bg-white px-3.5 text-[13px] font-semibold text-[#1c1c22] shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:bg-[#f8f9fc]"
            >
              <Download className="h-4 w-4 text-[#5b5b66]" />
              Exportar
            </button>
            <button
              type="button"
              onClick={() => setShowRegisterModal(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#141418] px-4 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.12)] transition hover:bg-[#26262e]"
            >
              <Plus className="h-4 w-4" />
              Registrar servicio
            </button>
          </div>
        </header>

        {/* Compact 4-KPI Strip */}
        <section
          aria-label="Indicadores de mantenimientos"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="flex items-center gap-2.5 rounded-[18px] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:gap-3 xl:px-4 xl:py-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full xl:h-10 xl:w-10 bg-[#e6f6ec] text-[#1f8a4c]">
              <DuotoneWrench className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-tight text-[#646673] xl:text-[12px]">Servicios de hoy</p>
              <p className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#111114] xl:text-[22px]">
                {data.kpis.serviciosHoy}
              </p>
              <p className="hidden truncate text-[11px] text-[#8a8b96] xl:block">
                Registrados hoy en el taller
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-[18px] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:gap-3 xl:px-4 xl:py-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full xl:h-10 xl:w-10 bg-[#e8eefe] text-[#3b5bdb]">
              <DuotoneCalendar className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-tight text-[#646673] xl:text-[12px]">Servicios del mes</p>
              <p className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#111114] xl:text-[22px]">
                {data.kpis.serviciosMes}
              </p>
              <p className="hidden truncate text-[11px] text-[#8a8b96] xl:block">
                {data.mesActualLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-[18px] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:gap-3 xl:px-4 xl:py-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full xl:h-10 xl:w-10 bg-[#eee8fe] text-[#5b3fd6]">
              <DuotoneCar className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap text-[11px] font-medium leading-tight text-[#646673] xl:text-[12px]">Vehículos atendidos</p>
              <p className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#111114] xl:text-[22px]">
                {data.kpis.vehiculosAtendidosMes}
              </p>
              <p className="hidden truncate text-[11px] text-[#8a8b96] xl:block">
                Unidades distintas este mes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-[18px] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:gap-3 xl:px-4 xl:py-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full xl:h-10 xl:w-10 bg-[#fff3d8] text-[#c48412]">
              <DuotoneBanknote className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-tight text-[#646673] xl:text-[12px]">Importe del mes</p>
              <p className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#111114] xl:text-[22px]">
                {formatUsdVe(data.kpis.importeMes)}
              </p>
              <p className="hidden truncate text-[11px] text-[#8a8b96] xl:block">
                Suma de los servicios del mes
              </p>
            </div>
          </div>
        </section>

        {/* Controls + View Switcher */}
        <section aria-label="Controles y filtros" className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented view toggle */}
            <div
              role="tablist"
              aria-label="Modo de vista"
              className="inline-flex shrink-0 items-center rounded-xl bg-[#e7e9f0] p-1"
            >
              {(
                [
                  { id: "ficha", label: "Ficha y lista", Icon: List },
                  { id: "tablero", label: "Tablero por etapa", Icon: LayoutGrid },
                  { id: "tabla", label: "Tabla", Icon: Table2 },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = viewMode === id;
                return (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setViewMode(id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[9px] px-2.5 py-1.5 text-[12px] font-semibold transition xl:px-3 xl:text-[12.5px] ${
                      active
                        ? "bg-white text-[#111114] shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                        : "text-[#5b5b66] hover:text-[#111114]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Search bar */}
            <div className="relative order-last w-full min-w-[150px] xl:order-none xl:w-auto xl:flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8b96]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Busque por placa, cliente o servicio"
                aria-label="Buscar mantenimientos"
                className="h-10 w-full rounded-xl border border-[#e3e5ec] bg-white pl-10 pr-8 text-[13px] text-[#111114] placeholder:text-[#8a8b96] focus:border-[#141418] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#8a8b96] hover:bg-[#f3f4f8] hover:text-[#111114]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Period filter */}
            <label className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#e3e5ec] bg-white px-3 text-[12.5px] text-[#646673]">
              <span className="hidden xl:inline">Periodo:</span>
              <select
                value={String(periodoDias)}
                onChange={(e) => {
                  const val = e.target.value;
                  setPeriodoDias(val === "todos" ? "todos" : (Number(val) as 30 | 90 | 365));
                }}
                aria-label="Filtrar por periodo"
                className="bg-transparent font-semibold text-[#111114] focus:outline-none"
              >
                <option value="30">Últimos 30 días</option>
                <option value="90">Últimos 90 días</option>
                <option value="365">Último año</option>
                <option value="todos">Todo el historial</option>
              </select>
            </label>
          </div>

          {/* Stage pills + category select */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12px] font-medium text-[#646673]">Etapa</span>
              {(
                [
                  { id: "todas", label: "Todas" },
                  { id: "recibido", label: "Recibido" },
                  { id: "en_servicio", label: "En servicio" },
                  { id: "listo_entrega", label: "Listo para entrega" },
                  { id: "entregado", label: "Entregado" },
                ] as const
              ).map((pill) => {
                const active = etapaFilter === pill.id;
                const count = stageCounts[pill.id];
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setEtapaFilter(pill.id)}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition xl:gap-1.5 xl:px-3 xl:py-1.5 xl:text-[12px] ${
                      active
                        ? "bg-[#141418] text-white"
                        : "border border-[#e3e5ec] bg-white text-[#4b4d59] hover:border-[#cfd3df]"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span className={active ? "text-white/75" : "text-[#8a8b96]"}>· {count}</span>
                  </button>
                );
              })}

              <label className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e5ec] bg-white px-2.5 py-1 text-[11.5px] text-[#646673] xl:ml-1 xl:px-3 xl:py-1.5 xl:text-[12px]">
                <span>Categoría:</span>
                <select
                  value={categoriaFilter}
                  onChange={(e) =>
                    setCategoriaFilter(e.target.value as "todas" | JacMantenimientoCategoria)
                  }
                  aria-label="Filtrar por categoría"
                  className="bg-transparent font-semibold text-[#111114] focus:outline-none"
                >
                  <option value="todas">Todas</option>
                  {(Object.keys(JAC_CATEGORIA_LABELS) as JacMantenimientoCategoria[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {JAC_CATEGORIA_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {previewMode && (
              <span className="text-[11.5px] font-medium text-[#8a8b96]">Datos de ejemplo</span>
            )}
          </div>
        </section>

        {/* Feedback notice */}
        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[13px] ${
              notice.kind === "error"
                ? "border-[#f3c6cb] bg-[#fdeef0] text-[#9b1c26]"
                : "border-[#d8e0fb] bg-[#eef2ff] text-[#2840a8]"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Cerrar aviso"
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* VIEW 1: FICHA Y LISTA */}
        {viewMode === "ficha" && (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(300px,44%)_minmax(0,1fr)] xl:grid-cols-[minmax(340px,40%)_minmax(0,1fr)]">
            {/* Left column: Service Orders List */}
            <section
              aria-label="Órdenes de servicio"
              className="overflow-hidden rounded-[18px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <div className="flex items-center justify-between border-b border-[#f0f1f6] px-4 py-3.5">
                <h2 className="text-[15px] font-bold text-[#111114]">Órdenes de servicio</h2>
                <span className="text-[12px] font-medium text-[#8a8b96]">
                  {filteredItems.length} {filteredItems.length === 1 ? "registrada" : "registradas"}
                </span>
              </div>

              {filteredItems.length === 0 ? (
                <div className="px-5 py-14 text-center">
                  <p className="text-[14px] font-semibold text-[#1c1c22]">
                    No se encontraron servicios
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#646673]">
                    Ajuste los filtros o registre un nuevo servicio con el botón superior.
                  </p>
                </div>
              ) : (
                <div className="max-h-[680px] space-y-3 overflow-y-auto p-2.5">
                  {groupedList.map((group) => (
                    <div key={group.key}>
                      <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#8a8b96]">
                        {group.label}
                      </p>
                      <div className="space-y-1.5">
                        {group.items.map((item) => {
                          const isSelected = activeItem?.id === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setSelectedId(item.id)}
                              className={`w-full rounded-[14px] border p-3 text-left transition ${
                                isSelected
                                  ? "border-[#141418] bg-[#f7f8fb] shadow-[inset_3px_0_0_#141418]"
                                  : "border-transparent bg-white hover:border-[#e6e8ef] hover:bg-[#fafbfe]"
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <CategoryCircle categoria={item.categoria} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="line-clamp-2 break-words text-[13.5px] font-bold leading-snug text-[#111114]">
                                      {item.servicio}
                                    </p>
                                    <div className="shrink-0 text-right leading-tight">
                                      <p className="text-[11.5px] font-bold text-[#1c1c22]">
                                        {item.fechaCorta}
                                      </p>
                                      <p className="text-[11px] text-[#8a8b96]">{item.horaCorta}</p>
                                    </div>
                                  </div>

                                  <p className="mt-0.5 truncate text-[12px] text-[#646673]">
                                    {item.modelo} · {item.cliente}
                                  </p>

                                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                    <PlateBadge placa={item.placa} />
                                    <StageChip etapa={item.etapa} />
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Right column: Active Order Detail */}
            <section aria-label="Detalle del servicio" className="min-w-0 space-y-3">
              {!activeItem ? (
                <div className="rounded-[18px] bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <p className="text-[15px] font-bold text-[#111114]">
                    Seleccione una orden para ver su ficha
                  </p>
                  <p className="mt-1 text-[13px] text-[#646673]">
                    Aquí podrá consultar el avance por etapa, los repuestos utilizados y las notas
                    de revisión.
                  </p>
                </div>
              ) : (
                <>
                  {/* Detail Header */}
                  <div className="rounded-[18px] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="relative h-[70px] w-[102px] shrink-0 overflow-hidden rounded-xl bg-[#eef0f5]">
                          <JacCarPhoto
                            modelo={activeItem.modelo}
                            src={activeItem.fotoSrc}
                            alt={activeItem.modelo}
                            sizes="102px"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#646673]">
                            {activeItem.esHoy
                              ? "Servicio del día · Registrado en el taller"
                              : "Registrado en el taller"}
                          </p>
                          <h2 className="mt-0.5 truncate text-[19px] font-extrabold tracking-[-0.02em] text-[#111114]">
                            {activeItem.servicio}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-[#5b5b66]">
                            <span className="font-medium text-[#1c1c22]">{activeItem.modelo}</span>
                            <PlateBadge placa={activeItem.placa} />
                            <span className="text-[#8a8b96]">· {activeItem.fechaDetalle}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleNotifyClient(activeItem)}
                          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e3e5ec] bg-white px-3 text-[12.5px] font-semibold text-[#1c1c22] transition hover:bg-[#f8f9fc]"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#5b5b66]" />
                          Avisar
                        </button>
                        {JAC_ETAPA_META[activeItem.etapa].nextEtapa ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              const next = JAC_ETAPA_META[activeItem.etapa].nextEtapa;
                              if (next) handleStageChange(activeItem, next);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#141418] px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-[#26262e] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {JAC_ETAPA_META[activeItem.etapa].nextActionLabel}
                          </button>
                        ) : (
                          <span className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#eceef3] px-3.5 text-[12.5px] font-semibold text-[#5b5b66]">
                            <Check className="h-3.5 w-3.5" />
                            Entregado
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 4-Step Stage Stepper */}
                  <div className="rounded-[18px] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                    <div className="grid grid-cols-4 gap-2">
                      {JAC_ETAPAS_ORDEN.map((etapaKey, idx) => {
                        const currentIdx = JAC_ETAPAS_ORDEN.indexOf(activeItem.etapa);
                        const isDone = idx < currentIdx;
                        const isCurrent = idx === currentIdx;
                        return (
                          <button
                            key={etapaKey}
                            type="button"
                            disabled={isPending}
                            onClick={() => handleStageChange(activeItem, etapaKey)}
                            className="group relative flex flex-col items-center text-center disabled:opacity-60"
                          >
                            {idx < JAC_ETAPAS_ORDEN.length - 1 && (
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute left-[calc(50%+16px)] right-[calc(-50%+16px)] top-[13px] h-[2px] ${
                                  isDone ? "bg-[#141418]" : "bg-[#e3e5ec]"
                                }`}
                              />
                            )}
                            <span
                              className={`relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold transition ${
                                isDone
                                  ? "bg-[#141418] text-white"
                                  : isCurrent
                                    ? "bg-[#1f8a4c] text-white ring-4 ring-[#e6f6ec]"
                                    : "bg-[#eceef3] text-[#646673] group-hover:bg-[#dfe2ec]"
                              }`}
                            >
                              {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                            </span>
                            <span
                              className={`mt-1.5 text-[11.5px] leading-tight ${
                                isCurrent || isDone
                                  ? "font-bold text-[#111114]"
                                  : "font-medium text-[#8a8b96]"
                              }`}
                            >
                              {JAC_ETAPA_META[etapaKey].label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Metrics + Client Summary (Spacious 2-row card: ZERO clipping on 1366 & 1024) */}
                  <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                    <div className="grid grid-cols-3 divide-x divide-[#eef0f5]">
                      <div className="flex items-center gap-2.5 px-3 py-3 xl:px-4">
                        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f4f8] text-[#5b5b66] xl:inline-flex">
                          <Gauge className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-medium leading-tight text-[#646673]">
                            Kilometraje
                          </p>
                          <p className="whitespace-nowrap text-[14px] font-extrabold text-[#111114]">
                            {activeItem.kilometraje != null
                              ? formatKmVe(activeItem.kilometraje)
                              : "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 px-3 py-3 xl:px-4">
                        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f4f8] text-[#5b5b66] xl:inline-flex">
                          <BatteryCharging className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-medium leading-tight text-[#646673]">
                            Voltaje de batería
                          </p>
                          <p className="whitespace-nowrap text-[14px] font-extrabold text-[#111114]">
                            {formatVoltajeVe(activeItem.voltajeBateria)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 px-3 py-3 xl:px-4">
                        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f4f8] text-[#5b5b66] xl:inline-flex">
                          <DuotoneBanknote className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-medium leading-tight text-[#646673]">
                            Costo total
                          </p>
                          <p className="whitespace-nowrap text-[14px] font-extrabold text-[#111114]">
                            {formatUsdVe(activeItem.costo)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0f5] px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141418] text-[12px] font-bold text-white">
                          {getInitials(activeItem.cliente)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-bold text-[#111114]">
                            {activeItem.cliente}
                          </p>
                          <p className="flex items-center gap-1 text-[12px] text-[#646673]">
                            <Phone className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {activeItem.telefono ?? "Sin teléfono registrado"}
                            </span>
                          </p>
                        </div>
                      </div>

                      {activeItem.vehiculoId ? (
                        <Link
                          href={`/dashboard/vehiculos/${activeItem.vehiculoId}`}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e3e5ec] bg-white px-3.5 text-[12.5px] font-semibold text-[#1c1c22] transition hover:bg-[#f8f9fc]"
                        >
                          <Car className="h-3.5 w-3.5 text-[#5b5b66]" />
                          Ver vehículo
                        </Link>
                      ) : (
                        <Link
                          href="/dashboard/vehiculos"
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e3e5ec] bg-white px-3.5 text-[12.5px] font-semibold text-[#1c1c22] transition hover:bg-[#f8f9fc]"
                        >
                          <Car className="h-3.5 w-3.5 text-[#5b5b66]" />
                          Ver vehículos
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Parts + Notes & Visual Evidence */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {/* Repuestos utilizados */}
                    <div className="flex flex-col rounded-[18px] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[14px] font-bold text-[#111114]">
                          Repuestos utilizados
                        </h3>
                        <Link
                          href="/dashboard/repuestos"
                          className="whitespace-nowrap text-[12px] font-semibold text-[#3b5bdb] hover:underline"
                        >
                          Ver catálogo
                        </Link>
                      </div>

                      {activeItem.repuestos.length === 0 ? (
                        <p className="mt-3 rounded-xl bg-[#f7f8fb] px-3.5 py-4 text-[12.5px] text-[#646673]">
                          Sin repuestos detallados en este servicio.
                        </p>
                      ) : (
                        <div className="mt-2.5 overflow-x-auto">
                          <table className="w-full text-left text-[12.5px]">
                            <thead>
                              <tr className="border-b border-[#eef0f5] text-[11px] font-semibold text-[#8a8b96]">
                                <th className="pb-1.5 pr-2 font-medium">Repuesto</th>
                                <th className="pb-1.5 px-2 text-center font-medium">Cant.</th>
                                <th className="pb-1.5 pl-2 text-right font-medium">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f3f4f8]">
                              {activeItem.repuestos.map((rep) => (
                                <tr key={rep.id}>
                                  <td className="py-2 pr-2 font-medium text-[#1c1c22]">
                                    {rep.nombre}
                                  </td>
                                  <td className="py-2 px-2 text-center text-[#5b5b66]">
                                    {rep.cantidad}
                                  </td>
                                  <td className="whitespace-nowrap py-2 pl-2 text-right font-semibold text-[#111114]">
                                    {formatUsdVe(rep.subtotal)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="border-t border-[#e6e8ef]">
                                <td colSpan={2} className="pt-2.5 font-bold text-[#111114]">
                                  Total
                                </td>
                                <td className="whitespace-nowrap pt-2.5 text-right font-extrabold text-[#111114]">
                                  {formatUsdVe(
                                    activeItem.repuestos.reduce((s, r) => s + r.subtotal, 0)
                                  )}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Revisión y notas + Evidencia visual */}
                    <div className="flex flex-col rounded-[18px] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                      <h3 className="text-[14px] font-bold text-[#111114]">Revisión y notas</h3>

                      <div className="mt-2.5 flex items-center gap-2.5">
                        <CategoryCircle categoria={activeItem.categoria} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#8a8b96]">
                            {JAC_CATEGORIA_LABELS[activeItem.categoria]}
                          </p>
                          <p className="truncate text-[13px] font-bold text-[#111114]">
                            {activeItem.servicio}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 rounded-xl bg-[#f7f8fb] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#4b4d59]">
                        {activeItem.notas ?? activeItem.servicio}
                      </div>

                      <div className="mt-3">
                        <p className="text-[12px] font-bold text-[#111114]">Evidencia visual</p>
                        {activeItem.evidencias.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {activeItem.evidencias.slice(0, 4).map((ev, i) => (
                              <a
                                key={`${ev.url}-${i}`}
                                href={ev.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="relative h-12 w-16 overflow-hidden rounded-lg border border-[#e3e5ec] bg-[#eef0f5]"
                              >
                                {ev.type === "image" ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={ev.url}
                                    alt={ev.caption ?? "Evidencia del servicio"}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#5b5b66]">
                                    Video
                                  </span>
                                )}
                              </a>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-[12px] text-[#8a8b96]">
                            Sin fotografías adjuntas en esta orden.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom bar: Hoja de inspección + Quick Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                    <Link
                      href={
                        activeItem.vehiculoId
                          ? `/dashboard/vehiculos/${activeItem.vehiculoId}/inspeccion`
                          : "/dashboard/hoja-inspeccion"
                      }
                      className="inline-flex items-center gap-2.5 text-[13px] font-bold text-[#111114] transition hover:text-[#3b5bdb]"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8eefe] text-[#3b5bdb]">
                        <ClipboardCheck className="h-4 w-4" />
                      </span>
                      <span>Hoja de inspección de ingreso</span>
                      <ChevronRight className="h-4 w-4 text-[#8a8b96]" />
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/dashboard/repuestos"
                        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e3e5ec] bg-white px-3 text-[12.5px] font-semibold text-[#1c1c22] transition hover:bg-[#f8f9fc]"
                      >
                        <Package className="h-3.5 w-3.5 text-[#5b5b66]" />
                        Repuestos
                      </Link>
                      <Link
                        href={
                          activeItem.vehiculoId
                            ? `/dashboard/vehiculos/${activeItem.vehiculoId}`
                            : "/dashboard/vehiculos"
                        }
                        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e3e5ec] bg-white px-3 text-[12.5px] font-semibold text-[#1c1c22] transition hover:bg-[#f8f9fc]"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-[#5b5b66]" />
                        Evidencia
                      </Link>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#141418] px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-[#26262e]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Imprimir comprobante
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {/* VIEW 2: TABLERO POR ETAPA */}
        {viewMode === "tablero" && (
          <section
            aria-label="Tablero por etapa"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            {JAC_ETAPAS_ORDEN.map((etapaKey) => {
              const meta = JAC_ETAPA_META[etapaKey];
              const colItems = filteredItems.filter((i) => i.etapa === etapaKey);
              return (
                <div
                  key={etapaKey}
                  className="flex flex-col rounded-[18px] bg-white p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <StageChip etapa={etapaKey} />
                    <span className="text-[12px] font-bold text-[#646673]">{colItems.length}</span>
                  </div>

                  {colItems.length === 0 ? (
                    <p className="rounded-xl bg-[#f7f8fb] px-3 py-6 text-center text-[12px] text-[#8a8b96]">
                      Sin servicios en esta etapa
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {colItems.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-[#eceef3] bg-[#fafbfe] p-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <CategoryCircle categoria={item.categoria} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-bold text-[#111114]">
                                {item.servicio}
                              </p>
                              <p className="mt-0.5 truncate text-[12px] text-[#646673]">
                                {item.modelo} · {item.cliente}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <PlateBadge placa={item.placa} />
                            <span className="text-[12px] font-bold text-[#111114]">
                              {formatUsdVe(item.costo)}
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#eceef3] pt-2.5">
                            <button
                              type="button"
                              onClick={() => openInDetail(item.id)}
                              className="text-[12px] font-semibold text-[#3b5bdb] hover:underline"
                            >
                              Ver ficha
                            </button>
                            {meta.nextEtapa && (
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  if (meta.nextEtapa) handleStageChange(item, meta.nextEtapa);
                                }}
                                className="rounded-lg bg-[#141418] px-2.5 py-1 text-[11.5px] font-semibold text-white transition hover:bg-[#26262e] disabled:opacity-50"
                              >
                                {meta.nextActionLabel}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* VIEW 3: TABLA */}
        {viewMode === "tabla" && (
          <section
            aria-label="Tabla de mantenimientos"
            className="overflow-hidden rounded-[18px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
          >
            {filteredItems.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-[14px] font-semibold text-[#1c1c22]">
                  No se encontraron servicios
                </p>
                <p className="mt-1 text-[12.5px] text-[#646673]">
                  Ajuste los filtros o registre un nuevo servicio.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#eef0f5] bg-[#fafbfe] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#8a8b96]">
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3">Vehículo y placa</th>
                      <th className="px-4 py-3">Cliente</th>
                      <th className="px-4 py-3">Servicio</th>
                      <th className="px-4 py-3">Etapa</th>
                      <th className="px-4 py-3 text-right">Kilometraje</th>
                      <th className="px-4 py-3 text-right">Costo</th>
                      <th className="px-4 py-3 text-right">Ficha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f1f6]">
                    {filteredItems.map((item) => (
                      <tr key={item.id} className="transition hover:bg-[#f8f9fc]">
                        <td className="whitespace-nowrap px-4 py-3 text-[#5b5b66]">
                          <p className="font-semibold text-[#1c1c22]">{item.fechaCorta}</p>
                          <p className="text-[11.5px] text-[#8a8b96]">{item.horaCorta}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <PlateBadge placa={item.placa} />
                            <span className="font-semibold text-[#111114]">{item.modelo}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#4b4d59]">{item.cliente}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <CategoryCircle categoria={item.categoria} size="sm" />
                            <span className="font-semibold text-[#111114]">{item.servicio}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StageChip etapa={item.etapa} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-[#4b4d59]">
                          {item.kilometraje != null ? formatKmVe(item.kilometraje) : "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-[#111114]">
                          {formatUsdVe(item.costo)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openInDetail(item.id)}
                            className="font-semibold text-[#3b5bdb] hover:underline"
                          >
                            Ver ficha
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Modal: Registrar servicio (wraps real RevisionForm) */}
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

            <RevisionForm
              tipoIndustria={tipoIndustria}
              vehiculos={vehiculos}
              catalogoRepuestos={catalogoRepuestos}
            />
          </div>
        </div>
      )}
    </div>
  );
}
