"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Columns2,
  Download,
  LayoutGrid,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Table2,
  TriangleAlert,
  X,
} from "lucide-react";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import {
  createRepuestoAction,
  deactivateRepuestoAction,
  registrarEntradaStockRepuestoAction,
  updateRepuestoAction,
} from "@/app/actions/repuestos";
import {
  buildJacReposicionTexto,
  buildJacRepuestosCsv,
  countJacRepuestosPorCategoria,
  countJacRepuestosPorEstado,
  filterJacRepuestos,
  filterJacRepuestosBase,
  formatJacRepuestoNumero,
  formatJacRepuestoPrecio,
  getJacRepuestoCategoriaMeta,
  JAC_REPUESTO_CATEGORIAS,
  JAC_REPUESTO_ESTADO_META,
  sortJacRepuestos,
  type JacRepuestoEstado,
  type JacRepuestoItem,
  type JacRepuestoOrden,
  type JacRepuestosData,
} from "@/lib/brand/jac-taller-repuestos";

type ViewMode = "ficha" | "fichas" | "tabla";
type EstadoFilter = "todos" | JacRepuestoEstado;
type Dialog =
  | { kind: "nuevo" }
  | { kind: "editar"; item: JacRepuestoItem }
  | { kind: "entrada"; item: JacRepuestoItem }
  | { kind: "desactivar"; item: JacRepuestoItem }
  | null;

const VIEW_STORAGE_KEY = "jac-repuestos-vista";
const CARD = "rounded-[18px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

type Props = {
  data: JacRepuestosData;
  previewMode?: boolean;
};

function isViewMode(value: unknown): value is ViewMode {
  return value === "ficha" || value === "fichas" || value === "tabla";
}

function RepuestoIcon({ item, size = 34 }: { item: { categoria: string | null }; size?: number }) {
  const meta = getJacRepuestoCategoriaMeta(item.categoria);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, backgroundColor: meta.bg, color: meta.fg }}
    >
      {item.categoria ? (
        <JacCategoryIcon id={meta.icon} className={size >= 50 ? "h-6 w-6" : "h-4 w-4"} />
      ) : (
        <PackageIcon className={size >= 50 ? "h-6 w-6" : "h-4 w-4"} />
      )}
    </span>
  );
}

function PackageIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" fill="currentColor" opacity={0.22} />
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
    </svg>
  );
}

function EstadoChip({ estado, className = "" }: { estado: JacRepuestoEstado; className?: string }) {
  const meta = JAC_REPUESTO_ESTADO_META[estado];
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

function StockBar({ item, className = "" }: { item: JacRepuestoItem; className?: string }) {
  const color = item.estado === "agotado" ? "#e5484d" : item.estado === "bajo" ? "#d99012" : "#1c1c22";
  return (
    <div
      className={"relative h-1.5 min-w-[40px] flex-1 rounded-full bg-[#e6e8ef] " + className}
      role="progressbar"
      aria-valuemin={0}
      aria-valuenow={item.stock}
      aria-label={"Existencia de " + item.nombre}
    >
      <div className="h-full rounded-full" style={{ width: String(item.barraPct) + "%", backgroundColor: color }} />
      {item.minimoPct != null && (
        <span
          className="absolute -top-[2px] h-[10px] w-[2px] -translate-x-1/2 rounded-[1px] bg-[#8a8a94]"
          style={{ left: String(item.minimoPct) + "%" }}
          title={"Mínimo: " + formatJacRepuestoNumero(item.minimo) + " " + item.unidad}
        />
      )}
    </div>
  );
}

function PlateBadge({ placa }: { placa: string }) {
  return (
    <span className="inline-block shrink-0 rounded-md border border-[#dde0e8] bg-white px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#1c1c22]">
      {placa}
    </span>
  );
}

function CarThumb({ modelo }: { modelo: string | null }) {
  return (
    <span className="relative block h-8 w-[50px] shrink-0 overflow-hidden rounded-lg bg-[#f3f4f8]">
      <JacCarPhoto modelo={modelo} alt={modelo ?? "Vehículo"} sizes="50px" />
    </span>
  );
}

function cantidadTexto(item: JacRepuestoItem): string {
  return (
    formatJacRepuestoNumero(item.stock) +
    " / mín. " +
    formatJacRepuestoNumero(item.minimo) +
    " " +
    item.unidad
  );
}

const INPUT =
  "h-10 w-full rounded-xl border border-[#e3e5ec] bg-white px-3 text-[13px] text-[#1c1c22] placeholder:text-[#8a8a94] focus:border-[#b9bdca] focus:outline-none";
const LABEL = "mb-1 block text-[12px] font-semibold text-[#5b5b66]";
const BTN_DARK =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141418] px-4 text-[13px] font-bold text-white transition hover:bg-[#2a2a31] disabled:opacity-60";
const BTN_LIGHT =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e3e5ec] bg-white px-4 text-[13px] font-bold text-[#1c1c22] transition hover:bg-[#f8f9fc] disabled:opacity-60";

export function JacWorkshopRepuestos({ data, previewMode = false }: Props) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>("ficha");
  const [query, setQuery] = useState("");
  const [estado, setEstado] = useState<EstadoFilter>("todos");
  const [categoria, setCategoria] = useState<string>("todas");
  const [orden, setOrden] = useState<JacRepuestoOrden>("nombre");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const itemsBoxRef = useRef<HTMLDivElement | null>(null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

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

  const base = useMemo(
    () => filterJacRepuestosBase(data.items, { query, categoria }),
    [data.items, query, categoria]
  );
  const counts = useMemo(() => countJacRepuestosPorEstado(base), [base]);
  const filtered = useMemo(
    () => sortJacRepuestos(filterJacRepuestos(data.items, { query, categoria, estado }), orden),
    [data.items, query, categoria, estado, orden]
  );
  const catCounts = useMemo(() => countJacRepuestosPorCategoria(data.items), [data.items]);
  const categoriasConItems = JAC_REPUESTO_CATEGORIAS.filter((c) => (catCounts.get(c.id)?.total ?? 0) > 0);

  const defaultSelected =
    (previewMode ? filtered.find((i) => i.usos.length > 0) : undefined) ?? filtered[0] ?? null;
  const selected = filtered.find((i) => i.id === selectedId) ?? defaultSelected;

  function openDialog(next: Dialog) {
    setFormError(null);
    if (previewMode) {
      setNotice("Vista previa con datos de ejemplo: las acciones se habilitan en la pantalla real del taller.");
      return;
    }
    setDialog(next);
  }

  function exportCsv() {
    const csv = buildJacRepuestosCsv(filtered, data.categoriasDisponibles);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "repuestos-taller.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function afterAction(message: string) {
    setDialog(null);
    setNotice(message);
    router.refresh();
  }

  function submitRepuesto(form: HTMLFormElement, item?: JacRepuestoItem) {
    const fd = new FormData(form);
    const payload: Record<string, unknown> = {
      nombre: String(fd.get("nombre") ?? ""),
      sku: String(fd.get("sku") ?? ""),
      unidad: String(fd.get("unidad") ?? ""),
      precioVenta: String(fd.get("precioVenta") ?? "0"),
      stockActual: String(fd.get("stockActual") ?? "0"),
      stockMinimo: String(fd.get("stockMinimo") ?? "0"),
    };
    if (data.categoriasDisponibles) payload.categoria = String(fd.get("categoria") ?? "");
    if (item) payload.id = item.id;
    setFormError(null);
    startTransition(async () => {
      const result = item ? await updateRepuestoAction(payload) : await createRepuestoAction(payload);
      if (!result.success) {
        setFormError(result.error);
        return;
      }
      afterAction(item ? "Los cambios del repuesto se guardaron." : "El repuesto se agregó al catálogo.");
    });
  }

  function submitEntrada(form: HTMLFormElement, item: JacRepuestoItem) {
    const fd = new FormData(form);
    setFormError(null);
    startTransition(async () => {
      const result = await registrarEntradaStockRepuestoAction({
        id: item.id,
        cantidad: String(fd.get("cantidad") ?? "0"),
      });
      if (!result.success) {
        setFormError(result.error);
        return;
      }
      afterAction("La entrada de stock se registró correctamente.");
    });
  }

  function confirmDesactivar(item: JacRepuestoItem) {
    setFormError(null);
    startTransition(async () => {
      const result = await deactivateRepuestoAction(item.id);
      if (!result.success) {
        setFormError(result.error);
        return;
      }
      setSelectedId(null);
      afterAction("El repuesto se desactivó y ya no aparece en el catálogo.");
    });
  }

  const views: { key: ViewMode; label: string; icon: React.ReactNode }[] = [
    { key: "ficha", label: "Ficha y lista", icon: <Columns2 className="h-3.5 w-3.5" /> },
    { key: "fichas", label: "Fichas", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
    { key: "tabla", label: "Tabla", icon: <Table2 className="h-3.5 w-3.5" /> },
  ];
  const pills: { key: EstadoFilter; label: string }[] = [
    { key: "todos", label: "Todos" },
    { key: "disponible", label: "Disponibles" },
    { key: "bajo", label: "Stock bajo" },
    { key: "agotado", label: "Agotados" },
  ];
  const kpis = [
    {
      label: "Repuestos en catálogo",
      value: String(data.kpis.total),
      sub: "Referencias activas del taller",
      bg: "#e8eefe",
      fg: "#3b5bdb",
      icon: <PackageIcon className="h-5 w-5" />,
    },
    {
      label: "Con stock bajo",
      value: String(data.kpis.bajo),
      sub: "Existencia igual o menor al mínimo",
      bg: "#fff3d8",
      fg: "#c48412",
      icon: <TriangleAlert className="h-5 w-5" />,
    },
    {
      label: "Agotados",
      value: String(data.kpis.agotado),
      sub: "Sin existencias disponibles",
      bg: "#fde8ea",
      fg: "#c8141c",
      icon: <Archive className="h-5 w-5" />,
    },
    {
      label: "Valor del inventario",
      value: formatJacRepuestoPrecio(data.kpis.valorInventario),
      sub: formatJacRepuestoNumero(data.kpis.unidades) + " unidades a precio de venta",
      bg: "#e6f6ec",
      fg: "#1f8a4c",
      icon: <ClipboardList className="h-5 w-5" />,
    },
  ];

  const reposicionTexto = buildJacReposicionTexto(data.reposicion);

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4f8] text-[#1c1c22] lg:h-screen lg:min-h-0 lg:overflow-hidden [&>div]:lg:overflow-hidden">
      <style>{`@media (min-width:1024px) and (max-width:1279.98px){.rep-acciones .btn-a{padding-left:10px;padding-right:10px;font-size:12px}}`}</style>
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 px-4 pb-4 pt-4 sm:px-6 lg:gap-2 lg:px-7 lg:pb-4 lg:pt-3 xl:gap-2.5 xl:pt-[18px]">
        {/* Encabezado */}
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[#111114] xl:text-[30px]">
              Repuestos
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#6a6a74]">
              Consulte y gestione el catálogo y el inventario del taller · {data.fechaLarga}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={exportCsv} className={BTN_LIGHT} disabled={filtered.length === 0}>
              <Download className="h-4 w-4" />
              Exportar
            </button>
            <button type="button" onClick={() => openDialog({ kind: "nuevo" })} className={BTN_DARK}>
              <Plus className="h-4 w-4" />
              Nuevo repuesto
            </button>
          </div>
        </header>

        {/* Indicadores */}
        <section aria-label="Indicadores de repuestos" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {kpis.map((k) => (
            <div key={k.label} className={CARD + " flex items-center gap-2.5 px-3 py-2.5 lg:py-1.5 xl:gap-3 xl:px-4 xl:py-2.5"}>
              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: k.bg, color: k.fg }}
              >
                {k.icon}
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold leading-tight text-[#6a6a74]">{k.label}</p>
                <p className="text-[20px] font-bold leading-tight tracking-[-0.03em] text-[#111114]">{k.value}</p>
                <p className="hidden text-[11px] leading-tight text-[#8a8a94] sm:block lg:hidden xl:block">{k.sub}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Aviso de reposición */}
        {data.reposicion.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-[#f6e3bd] bg-[#fff8ea] px-3.5 py-1.5">
            <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#fff3d8] text-[#9a5b00]">
              <TriangleAlert className="h-4 w-4" />
            </span>
            <p className="text-[12.5px] font-bold text-[#1c1c22]">
              {data.reposicion.length} {data.reposicion.length === 1 ? "repuesto requiere" : "repuestos requieren"} reposición
            </p>
            <p className="min-w-0 flex-1 text-[12px] text-[#6a6a74]">{reposicionTexto}</p>
            <button
              type="button"
              onClick={() => {
                setEstado("todos");
                setCategoria("todas");
                setQuery("");
                setEstado("bajo");
              }}
              className="ml-auto text-[12px] font-bold text-[#9a5b00] hover:underline"
            >
              Ver alertas de stock
            </button>
          </div>
        )}

        {/* Categorías */}
        {data.categoriasDisponibles && categoriasConItems.length > 0 && (
          <section aria-label="Categorías" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:gap-1 lg:overflow-x-auto lg:pb-0.5 min-[1400px]:gap-2 lg:[&>button]:shrink-0 lg:[&>button]:grow">
            <button
              type="button"
              onClick={() => setCategoria("todas")}
              aria-pressed={categoria === "todas"}
              className={
                CARD +
                " flex min-w-0 items-center gap-2 px-2.5 py-1.5 text-left lg:gap-1 lg:px-1 min-[1400px]:gap-2 min-[1400px]:px-2.5 " +
                (categoria === "todas" ? "ring-2 ring-[#1c1c22]" : "")
              }
            >
              <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#eceef3] text-[#3a3a44] lg:inline-flex lg:h-[20px] lg:w-[20px] min-[1400px]:h-[30px] min-[1400px]:w-[30px]">
                <PackageIcon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold leading-tight lg:text-[10.5px] min-[1400px]:text-[12.5px]">Todas</span>
                <span className="block whitespace-nowrap text-[10.5px] leading-tight text-[#6a6a74] lg:text-[10px] min-[1400px]:text-[10.5px]">{data.items.length} repuestos</span>
              </span>
            </button>
            {categoriasConItems.map((c) => {
              const cc = catCounts.get(c.id) ?? { total: 0, reposicion: 0 };
              const on = categoria === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoria(on ? "todas" : c.id)}
                  aria-pressed={on}
                  className={CARD + " flex min-w-0 items-center gap-2 px-2.5 py-1.5 text-left lg:gap-1 lg:px-1 min-[1400px]:gap-2 min-[1400px]:px-2.5 " + (on ? "ring-2 ring-[#1c1c22]" : "")}
                >
                  <span
                    className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full lg:inline-flex lg:h-[20px] lg:w-[20px] min-[1400px]:h-[30px] min-[1400px]:w-[30px]"
                    style={{ backgroundColor: c.bg, color: c.fg }}
                  >
                    <JacCategoryIcon id={c.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-bold leading-tight lg:text-[10.5px] min-[1400px]:text-[12.5px]">{c.label}</span>
                    <span className="block whitespace-nowrap text-[10.5px] leading-tight text-[#6a6a74] lg:text-[10px] min-[1400px]:text-[10.5px]">
                      {cc.total} {cc.total === 1 ? "repuesto" : "repuestos"}
                      {cc.reposicion > 0 && <span className="font-bold text-[#9a5b00]"> · {cc.reposicion} bajo</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </section>
        )}

        {/* Controles */}
        <section aria-label="Búsqueda y vistas" className="flex flex-wrap items-center gap-2">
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
          <label className="relative order-last flex h-10 w-full min-w-0 items-center xl:order-none xl:w-auto xl:min-w-[220px] xl:max-w-[360px] xl:flex-1">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#8a8a94]" />
            <span className="sr-only">Buscar repuesto</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Busque por nombre o SKU / referencia"
              className="h-10 w-full rounded-xl border border-[#e3e5ec] bg-white pl-9 pr-3 text-[13px] text-[#1c1c22] placeholder:text-[#8a8a94] focus:border-[#b9bdca] focus:outline-none"
            />
          </label>
          <label className="relative ml-auto inline-flex h-10 items-center rounded-xl border border-[#e3e5ec] bg-white pl-3 pr-8 text-[12.5px] font-semibold text-[#1c1c22]">
            <span className="mr-1 font-medium text-[#6a6a74]">Ordenar por:</span>
            <select
              value={orden}
              onChange={(e) => setOrden(e.target.value as JacRepuestoOrden)}
              className="appearance-none bg-transparent pr-1 font-semibold focus:outline-none"
              aria-label="Ordenar repuestos"
            >
              <option value="nombre">Nombre</option>
              <option value="stock">Existencia</option>
              <option value="valor">Valor</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#6a6a74]" />
          </label>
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
                  (on ? "bg-[#141418] text-white" : "border border-[#e3e5ec] bg-white text-[#4a4a54] hover:bg-[#f8f9fc]")
                }
              >
                {p.label}
                <span className={on ? "text-white/80" : "text-[#8a8a94]"}>{counts[p.key]}</span>
              </button>
            );
          })}
          <span className="ml-auto text-[12px] text-[#8a8a94]">
            {filtered.length} {filtered.length === 1 ? "repuesto" : "repuestos"}
            {previewMode ? " · Datos de ejemplo" : ""}
          </span>
        </section>

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-[#e3e5ec] bg-white px-4 py-2 text-[12.5px] text-[#3a3a44]">
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {data.cargaFallida && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
            No fue posible consultar el catálogo de repuestos en este momento. Inténtelo nuevamente más tarde.
          </div>
        )}

        {filtered.length === 0 ? (
          <div className={CARD + " px-6 py-14 text-center"}>
            <p className="text-[15px] font-bold text-[#111114]">
              {data.items.length === 0 && !data.cargaFallida
                ? "Todavía no hay repuestos registrados"
                : "No se encontraron repuestos con estos criterios"}
            </p>
            <p className="mt-1 text-[13px] text-[#646673]">
              {data.items.length === 0 && !data.cargaFallida
                ? "Registre el primer repuesto para comenzar a gestionar el inventario."
                : "Ajuste la búsqueda o los filtros para ver otros repuestos."}
            </p>
            {data.items.length === 0 && !data.cargaFallida && (
              <button type="button" onClick={() => openDialog({ kind: "nuevo" })} className={BTN_DARK + " mt-5"}>
                <Plus className="h-4 w-4" />
                Nuevo repuesto
              </button>
            )}
          </div>
        ) : viewMode === "ficha" ? (
          <section
            aria-label="Ficha y lista"
            className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[390px_minmax(0,1fr)]"
          >
            <div className={CARD + " flex min-h-0 flex-col overflow-hidden " + (mobileDetail ? "hidden lg:flex" : "")}>
              <div className="flex items-center justify-between px-4 pb-2 pt-3">
                <h2 className="text-[14px] font-bold tracking-[-0.02em]">Catálogo de repuestos</h2>
                <span className="text-[12px] text-[#6a6a74]">
                  {filtered.length} {filtered.length === 1 ? "repuesto" : "repuestos"}
                </span>
              </div>
              <div ref={itemsBoxRef} className="min-h-0 flex-1 overflow-y-auto pb-3">
                {filtered.map((item) => {
                  const active = selected?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        setMobileDetail(true);
                      }}
                      aria-pressed={active}
                      className={
                        "flex w-full items-start gap-2.5 border-t border-[#f1f2f6] px-4 py-[7px] text-left transition hover:bg-[#f8f9fc] " +
                        (active ? "bg-[#f6f7fb] shadow-[inset_3px_0_0_#141418]" : "")
                      }
                    >
                      <RepuestoIcon item={item} />
                      <span className="block min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-[12.5px] font-bold leading-[1.3] text-[#111114]">{item.nombre}</span>
                          {item.estado !== "disponible" && <EstadoChip estado={item.estado} />}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6a6a74]">
                          {item.sku && <span className="font-mono">{item.sku}</span>}
                          {item.sku && data.categoriasDisponibles && item.categoria && <span>·</span>}
                          {data.categoriasDisponibles && item.categoria && (
                            <span>{getJacRepuestoCategoriaMeta(item.categoria).label}</span>
                          )}
                          {!item.sku && !(data.categoriasDisponibles && item.categoria) && <span>Unidad: {item.unidad}</span>}
                        </span>
                        <span className="mt-1.5 flex items-center gap-2">
                          <StockBar item={item} />
                          <span className="shrink-0 whitespace-nowrap text-[11px] text-[#6a6a74]">
                            <b className="text-[#1c1c22]">{formatJacRepuestoNumero(item.stock)}</b> / mín.{" "}
                            {formatJacRepuestoNumero(item.minimo)} {item.unidad}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selected && (
              <div className={"flex min-h-0 flex-col gap-2.5 " + (mobileDetail ? "" : "hidden lg:flex")}>
                <button
                  type="button"
                  onClick={() => setMobileDetail(false)}
                  className="inline-flex items-center gap-1 self-start text-[12.5px] font-bold text-[#3a3a44] lg:hidden"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Volver al catálogo
                </button>
                <div className={CARD + " flex items-center gap-4 px-4 py-3 lg:py-2 xl:px-5 xl:py-3"}>
                  <RepuestoIcon item={selected} size={58} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.03em] text-[#6a6a74]">Ficha del repuesto</p>
                    <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-[#111114] lg:text-[20px] xl:text-[22px]">
                      {selected.nombre}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#6a6a74]">
                      {selected.sku && <span className="font-mono">SKU {selected.sku}</span>}
                      {data.categoriasDisponibles && selected.categoria && (
                        <>
                          <span>·</span>
                          <span>{getJacRepuestoCategoriaMeta(selected.categoria).label}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>Unidad: {selected.unidad}</span>
                      <EstadoChip estado={selected.estado} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                  <div className={CARD + " px-3.5 py-2.5"}>
                    <p className="text-[11.5px] font-semibold text-[#6a6a74]">Existencia actual</p>
                    <p className="mt-0.5 text-[20px] font-bold leading-tight tracking-[-0.03em]">
                      {formatJacRepuestoNumero(selected.stock)}{" "}
                      <small className="text-[12px] font-semibold text-[#6a6a74]">{selected.unidad}</small>
                    </p>
                    <StockBar item={selected} className="mt-2 w-full" />
                    <p className="mt-1 text-[11px] text-[#8a8a94]">
                      Mínimo: {formatJacRepuestoNumero(selected.minimo)} {selected.unidad}
                    </p>
                  </div>
                  <div className={CARD + " px-3.5 py-2.5"}>
                    <p className="text-[11.5px] font-semibold text-[#6a6a74]">Precio de venta</p>
                    <p className="mt-0.5 text-[20px] font-bold leading-tight tracking-[-0.03em]">
                      {formatJacRepuestoPrecio(selected.precio)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8a8a94]">Por {selected.unidad}</p>
                  </div>
                  <div className={CARD + " px-3.5 py-2.5"}>
                    <p className="text-[11.5px] font-semibold text-[#6a6a74]">Valor en inventario</p>
                    <p className="mt-0.5 text-[20px] font-bold leading-tight tracking-[-0.03em]">
                      {formatJacRepuestoPrecio(selected.valor)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8a8a94]">Existencia × precio</p>
                  </div>
                  <div className={CARD + " px-3.5 py-2.5"}>
                    <p className="text-[11.5px] font-semibold text-[#6a6a74]">Utilizado en servicios</p>
                    <p className="mt-0.5 text-[20px] font-bold leading-tight tracking-[-0.03em]">
                      {data.usoDisponible ? formatJacRepuestoNumero(selected.unidadesUsadas) : "—"}{" "}
                      {data.usoDisponible && <small className="text-[12px] font-semibold text-[#6a6a74]">{selected.unidad}</small>}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8a8a94]">
                      {data.usoDisponible
                        ? "En " + selected.usos.length + (selected.usos.length === 1 ? " orden de servicio" : " órdenes de servicio")
                        : "Uso no disponible"}
                    </p>
                  </div>
                </div>

                <div className="grid min-h-0 flex-1 gap-2.5 lg:min-h-[130px] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                  <div className={CARD + " flex min-h-0 flex-col overflow-hidden px-4 py-3"}>
                    <h3 className="flex items-center justify-between gap-2 text-[14px] font-bold tracking-[-0.02em]">
                      Uso en órdenes de servicio
                      <span className="text-[12px] font-semibold text-[#6a6a74]">
                        {selected.usos.length} {selected.usos.length === 1 ? "registro" : "registros"}
                        {previewMode ? " · Datos de ejemplo" : ""}
                      </span>
                    </h3>
                    <div className="mt-1 min-h-0 flex-1 overflow-y-auto pb-1">
                      {!data.usoDisponible ? (
                        <p className="py-6 text-center text-[12.5px] text-[#6a6a74]">
                          No fue posible consultar el uso de este repuesto en las órdenes de servicio.
                        </p>
                      ) : selected.usos.length === 0 ? (
                        <p className="py-6 text-center text-[12.5px] text-[#6a6a74]">
                          Este repuesto todavía no se ha registrado en ninguna orden de servicio.
                        </p>
                      ) : (
                        selected.usos.map((u) => (
                          <div key={u.id} className="flex items-center gap-2.5 border-b border-[#f1f2f6] py-1.5 last:border-b-0">
                            <span className="w-[66px] shrink-0 text-[11.5px] font-semibold text-[#6a6a74]">{u.fechaLabel}</span>
                            <CarThumb modelo={u.modelo} />
                            <div className="min-w-0 flex-1">
                              <p className="text-[12px] font-bold leading-[1.25] text-[#111114]">{u.servicio}</p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6a6a74]">
                                {u.placa && <PlateBadge placa={u.placa} />}
                                <span>
                                  {[u.modelo, u.cliente].filter(Boolean).join(" · ") || "Sin vehículo registrado"}
                                </span>
                              </p>
                            </div>
                            <span className="w-11 shrink-0 text-right text-[12.5px] font-bold">
                              {formatJacRepuestoNumero(u.cantidad)} {selected.unidad}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <div className={CARD + " flex min-h-0 flex-col overflow-hidden px-4 py-3"}>
                    <h3 className="flex items-center justify-between gap-2 text-[14px] font-bold tracking-[-0.02em]">
                      Vehículos donde se utilizó
                      <span className="text-[12px] font-semibold text-[#6a6a74]">{selected.vehiculos.length}</span>
                    </h3>
                    <div className="mt-1 min-h-0 flex-1 overflow-y-auto">
                      {selected.vehiculos.length === 0 ? (
                        <p className="py-6 text-center text-[12.5px] text-[#6a6a74]">
                          {data.usoDisponible
                            ? "Todavía no hay vehículos registrados con este repuesto."
                            : "Información no disponible."}
                        </p>
                      ) : (
                        selected.vehiculos.map((v) => (
                          <div key={v.key} className="flex items-center gap-2.5 border-b border-[#f1f2f6] py-1.5 last:border-b-0">
                            <CarThumb modelo={v.modelo} />
                            <div className="min-w-0 flex-1">
                              <p className="text-[12.5px] font-bold text-[#111114]">{v.modelo ?? "Modelo no registrado"}</p>
                              <p className="mt-0.5">{v.placa ? <PlateBadge placa={v.placa} /> : null}</p>
                            </div>
                            <span className="shrink-0 whitespace-nowrap text-[12px] font-bold">
                              {v.servicios} {v.servicios === 1 ? "servicio" : "servicios"}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                    <p className="mt-2 rounded-xl bg-[#f3f4f8] px-2.5 py-1.5 text-[11px] leading-[1.4] text-[#5b5b66]">
                      Se muestran los vehículos atendidos con este repuesto. El catálogo no registra compatibilidad por
                      modelo ni un historial de entradas de mercancía.
                    </p>
                  </div>
                </div>

              </div>
            )}
          {selected && (
                <div className={CARD + " flex flex-wrap items-center justify-end gap-2 px-4 py-2 lg:flex-nowrap [&_.btn-a]:whitespace-nowrap rep-acciones lg:col-span-2 " + (mobileDetail ? "" : "hidden lg:flex") + " lg:gap-1.5 lg:px-3 xl:gap-2 xl:px-4"}>
                  <button
                    type="button"
                    onClick={() => openDialog({ kind: "desactivar", item: selected })}
                    className={BTN_LIGHT + " btn-a" + " mr-auto text-[#c8141c]"}
                  >
                    <Archive className="h-4 w-4" />
                    Desactivar repuesto
                  </button>
                  <Link href="/dashboard/mantenimientos" className={BTN_LIGHT + " btn-a"}>
                    <ClipboardList className="h-4 w-4" />
                    Ver órdenes de servicio
                  </Link>
                  <button type="button" onClick={() => openDialog({ kind: "editar", item: selected })} className={BTN_LIGHT + " btn-a"}>
                    <Pencil className="h-4 w-4" />
                    Editar repuesto
                  </button>
                  <button type="button" onClick={() => openDialog({ kind: "entrada", item: selected })} className={BTN_DARK + " btn-a"}>
                    <PackagePlus className="h-4 w-4" />
                    Registrar entrada de stock
                  </button>
                </div>
          )}
          </section>
        ) : viewMode === "fichas" ? (
          <section aria-label="Fichas" className="min-h-0 flex-1 overflow-y-auto pb-1">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {filtered.map((item) => (
                <div key={item.id} className={CARD + " flex flex-col gap-1.5 px-3.5 py-2.5"}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <RepuestoIcon item={item} size={36} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold leading-[1.25] text-[#111114]">{item.nombre}</p>
                      <p className="mt-0.5 text-[11.5px] text-[#6a6a74]">
                        {[
                          item.sku,
                          data.categoriasDisponibles && item.categoria
                            ? getJacRepuestoCategoriaMeta(item.categoria).label
                            : null,
                          formatJacRepuestoPrecio(item.precio) + " / " + item.unidad,
                        ]
                          .filter(Boolean)
                          .map((parte, idx) => (
                            <span key={idx}>
                              {idx > 0 ? " · " : ""}
                              <span className="whitespace-nowrap">{parte}</span>
                            </span>
                          ))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <p className="whitespace-nowrap text-[20px] font-bold leading-none tracking-[-0.03em]">
                      {formatJacRepuestoNumero(item.stock)}{" "}
                      <small className="text-[11.5px] font-semibold text-[#6a6a74]">{item.unidad} en existencia</small>
                    </p>
                    <EstadoChip estado={item.estado} />
                  </div>
                  <StockBar item={item} className="mt-1 w-full" />
                  <div className="flex justify-between text-[11px] text-[#6a6a74]">
                    <span>
                      Mínimo: {formatJacRepuestoNumero(item.minimo)} {item.unidad}
                    </span>
                    <span>Valor: {formatJacRepuestoPrecio(item.valor)}</span>
                  </div>
                  <div className="mt-1 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDialog({ kind: "entrada", item })}
                      className="inline-flex h-7 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-[#f3f4f8] text-[11px] font-bold hover:bg-[#e9ebf2]"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Ajustar stock
                    </button>
                    <button
                      type="button"
                      onClick={() => openDialog({ kind: "editar", item })}
                      className="inline-flex h-7 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[9px] bg-[#f3f4f8] text-[11px] font-bold hover:bg-[#e9ebf2]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section aria-label="Tabla" className={CARD + " min-h-0 flex-1 overflow-auto pb-3"}>
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead className="sticky top-0 bg-white">
                <tr className="text-[11.5px] font-semibold text-[#6a6a74]">
                  <th className="px-3 py-2.5">Repuesto</th>
                  <th className="px-3 py-2.5">SKU</th>
                  <th className="px-3 py-2.5">Existencia</th>
                  <th className="px-3 py-2.5 text-right">Mínimo</th>
                  <th className="px-3 py-2.5 text-right">Precio</th>
                  <th className="px-3 py-2.5 text-right">Valor</th>
                  <th className="px-3 py-2.5">Estado</th>
                  <th className="px-3 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} className="border-t border-[#f1f2f6] text-[12.5px]">
                    <td className="px-3 py-1">
                      <div className="flex items-center gap-2.5">
                        <RepuestoIcon item={item} size={28} />
                        <div className="min-w-0">
                          <p className="font-bold leading-tight text-[#111114]">{item.nombre}</p>
                          <p className="text-[11px] text-[#6a6a74]">
                            {data.categoriasDisponibles && item.categoria
                              ? getJacRepuestoCategoriaMeta(item.categoria).label + " · "
                              : ""}
                            por {item.unidad}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-1 font-mono text-[12px]">{item.sku ?? "—"}</td>
                    <td className="px-3 py-1">
                      <div className="flex items-center gap-2">
                        <span className="w-14 shrink-0 whitespace-nowrap font-bold">
                          {formatJacRepuestoNumero(item.stock)} {item.unidad}
                        </span>
                        <StockBar item={item} className="max-w-[120px]" />
                      </div>
                    </td>
                    <td className="px-3 py-1 text-right">{formatJacRepuestoNumero(item.minimo)}</td>
                    <td className="px-3 py-1 text-right">{formatJacRepuestoPrecio(item.precio)}</td>
                    <td className="px-3 py-1 text-right font-bold">{formatJacRepuestoPrecio(item.valor)}</td>
                    <td className="px-3 py-1">
                      <EstadoChip estado={item.estado} />
                    </td>
                    <td className="px-3 py-1">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(item.id);
                            changeView("ficha");
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#3a3a44] hover:bg-[#f3f4f8]"
                          aria-label={"Ver ficha de " + item.nombre}
                          title="Ver ficha"
                        >
                          <ClipboardList className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDialog({ kind: "editar", item })}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#3a3a44] hover:bg-[#f3f4f8]"
                          aria-label={"Editar " + item.nombre}
                          title="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDialog({ kind: "desactivar", item })}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#c8141c] hover:bg-[#fde8ea]"
                          aria-label={"Desactivar " + item.nombre}
                          title="Desactivar"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141418]/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-[20px] bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-[18px] font-extrabold tracking-[-0.02em]">
                {dialog.kind === "nuevo"
                  ? "Nuevo repuesto"
                  : dialog.kind === "editar"
                    ? "Editar repuesto"
                    : dialog.kind === "entrada"
                      ? "Registrar entrada de stock"
                      : "Desactivar repuesto"}
              </h2>
              <button type="button" onClick={() => setDialog(null)} aria-label="Cerrar">
                <X className="h-5 w-5 text-[#6a6a74]" />
              </button>
            </div>

            {(dialog.kind === "nuevo" || dialog.kind === "editar") && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitRepuesto(e.currentTarget, dialog.kind === "editar" ? dialog.item : undefined);
                }}
                className="grid gap-3 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label className={LABEL} htmlFor="rp-nombre">Nombre *</label>
                  <input id="rp-nombre" name="nombre" required maxLength={120} defaultValue={dialog.kind === "editar" ? dialog.item.nombre : ""} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL} htmlFor="rp-sku">SKU / referencia</label>
                  <input id="rp-sku" name="sku" maxLength={40} defaultValue={dialog.kind === "editar" ? dialog.item.sku ?? "" : ""} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL} htmlFor="rp-unidad">Unidad</label>
                  <input id="rp-unidad" name="unidad" maxLength={20} placeholder="und" defaultValue={dialog.kind === "editar" ? dialog.item.unidad : ""} className={INPUT} />
                </div>
                {data.categoriasDisponibles && (
                  <div className="sm:col-span-2">
                    <label className={LABEL} htmlFor="rp-categoria">Categoría</label>
                    <select id="rp-categoria" name="categoria" defaultValue={dialog.kind === "editar" ? dialog.item.categoria ?? "" : ""} className={INPUT}>
                      <option value="">Sin categoría</option>
                      {JAC_REPUESTO_CATEGORIAS.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className={LABEL} htmlFor="rp-precio">Precio de venta ($)</label>
                  <input id="rp-precio" name="precioVenta" type="number" min="0" step="0.01" defaultValue={dialog.kind === "editar" ? dialog.item.precio : 0} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL} htmlFor="rp-stock">Existencia actual</label>
                  <input id="rp-stock" name="stockActual" type="number" min="0" step="0.01" defaultValue={dialog.kind === "editar" ? dialog.item.stock : 0} className={INPUT} />
                </div>
                <div>
                  <label className={LABEL} htmlFor="rp-min">Stock mínimo</label>
                  <input id="rp-min" name="stockMinimo" type="number" min="0" step="0.01" defaultValue={dialog.kind === "editar" ? dialog.item.minimo : 0} className={INPUT} />
                </div>
                {formError && <p className="text-[12.5px] text-[#c8141c] sm:col-span-2">{formError}</p>}
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button type="button" onClick={() => setDialog(null)} className={BTN_LIGHT}>Cancelar</button>
                  <button type="submit" disabled={pending} className={BTN_DARK}>
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {dialog.kind === "editar" ? "Guardar cambios" : "Agregar repuesto"}
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "entrada" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitEntrada(e.currentTarget, dialog.item);
                }}
                className="grid gap-3"
              >
                <p className="text-[13px] text-[#5b5b66]">
                  {dialog.item.nombre}: existencia actual {formatJacRepuestoNumero(dialog.item.stock)} {dialog.item.unidad}.
                  Indique las unidades recibidas; se sumarán a la existencia.
                </p>
                <div>
                  <label className={LABEL} htmlFor="rp-cantidad">Unidades recibidas *</label>
                  <input id="rp-cantidad" name="cantidad" type="number" min="0.01" step="0.01" required className={INPUT} autoFocus />
                </div>
                {formError && <p className="text-[12.5px] text-[#c8141c]">{formError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setDialog(null)} className={BTN_LIGHT}>Cancelar</button>
                  <button type="submit" disabled={pending} className={BTN_DARK}>
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Registrar entrada
                  </button>
                </div>
              </form>
            )}

            {dialog.kind === "desactivar" && (
              <div className="grid gap-3">
                <p className="text-[13px] text-[#5b5b66]">
                  ¿Desea desactivar «{dialog.item.nombre}»? Dejará de aparecer en el catálogo. Las órdenes de servicio donde
                  se utilizó conservan su registro.
                </p>
                {formError && <p className="text-[12.5px] text-[#c8141c]">{formError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setDialog(null)} className={BTN_LIGHT}>Cancelar</button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => confirmDesactivar(dialog.item)}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#c8141c] px-4 text-[13px] font-bold text-white disabled:opacity-60"
                  >
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Desactivar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
