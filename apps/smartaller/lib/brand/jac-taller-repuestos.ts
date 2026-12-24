import { formatJacTallerNombre, toCaracasDateKey } from "@/lib/brand/jac-taller-inicio";
import { formatFechaLargaCaracas, formatUsdVe } from "@/lib/brand/jac-taller-mantenimientos";

/**
 * Lógica pura de la pantalla combinada «Repuestos» del taller (versión JAC).
 * Todos los datos provienen de registros reales; cuando algo no está registrado
 * se muestra un estado vacío honesto. Los datos de demostración solo se usan en
 * la vista previa de marca y se identifican como «Datos de ejemplo».
 */

export type JacRepuestoCategoria =
  | "aceite"
  | "filtros"
  | "frenos"
  | "bateria"
  | "fluidos"
  | "neumaticos"
  | "electrico"
  | "general";

export const JAC_REPUESTO_CATEGORIAS: {
  id: JacRepuestoCategoria;
  label: string;
  icon: string;
  bg: string;
  fg: string;
}[] = [
  { id: "aceite", label: "Aceites", icon: "aceite", bg: "#fff3d8", fg: "#c48412" },
  { id: "filtros", label: "Filtros", icon: "filtros", bg: "#e5f5f6", fg: "#0e7c86" },
  { id: "frenos", label: "Frenos", icon: "frenos", bg: "#fde8ea", fg: "#c8141c" },
  { id: "bateria", label: "Baterías", icon: "bateria", bg: "#e6f6ec", fg: "#1f8a4c" },
  { id: "fluidos", label: "Fluidos", icon: "fluidos", bg: "#e5f5f6", fg: "#0e7c86" },
  { id: "neumaticos", label: "Neumáticos", icon: "neumaticos", bg: "#e8eefe", fg: "#3b5bdb" },
  { id: "electrico", label: "Eléctrico", icon: "escaner", bg: "#eee8fe", fg: "#5b3fd6" },
  { id: "general", label: "Otros", icon: "general", bg: "#eceef3", fg: "#5b5b66" },
];

export function isJacRepuestoCategoria(value: unknown): value is JacRepuestoCategoria {
  return typeof value === "string" && JAC_REPUESTO_CATEGORIAS.some((c) => c.id === value);
}

export function getJacRepuestoCategoriaMeta(id: string | null | undefined) {
  return (
    JAC_REPUESTO_CATEGORIAS.find((c) => c.id === id) ??
    JAC_REPUESTO_CATEGORIAS[JAC_REPUESTO_CATEGORIAS.length - 1]
  );
}

export type JacRepuestoEstado = "disponible" | "bajo" | "agotado";

export const JAC_REPUESTO_ESTADO_META: Record<
  JacRepuestoEstado,
  { label: string; bg: string; fg: string }
> = {
  disponible: { label: "Disponible", bg: "#e6f6ec", fg: "#1f8a4c" },
  bajo: { label: "Stock bajo", bg: "#fff3d8", fg: "#9a5b00" },
  agotado: { label: "Agotado", bg: "#fde8ea", fg: "#c8141c" },
};

export type JacRepuestoRow = {
  id: string;
  nombre: string;
  sku: string | null;
  unidad: string | null;
  precio_venta: number | null;
  stock_actual: number | null;
  stock_minimo: number | null;
  categoria?: string | null;
  activo?: boolean | null;
  created_at?: string | null;
};

export type JacRepuestoUsoRow = {
  id: string;
  repuesto_id: string | null;
  cantidad: number | null;
  created_at: string | null;
  mantenimiento_id: string;
  mantenimiento_created_at: string | null;
  descripcion: string | null;
  placa: string | null;
  vehiculo_id: string | null;
  nombre_cliente: string | null;
  modelo: string | null;
  vehiculo_placa: string | null;
  vehiculo_nombre_cliente: string | null;
};

export type JacRepuestoUso = {
  id: string;
  mantenimientoId: string;
  fecha: string;
  fechaLabel: string;
  servicio: string;
  placa: string | null;
  modelo: string | null;
  cliente: string | null;
  cantidad: number;
};

export type JacRepuestoVehiculoUso = {
  key: string;
  modelo: string | null;
  placa: string | null;
  cliente: string | null;
  servicios: number;
};

export type JacRepuestoItem = {
  id: string;
  nombre: string;
  sku: string | null;
  unidad: string;
  precio: number;
  stock: number;
  minimo: number;
  categoria: JacRepuestoCategoria | null;
  estado: JacRepuestoEstado;
  valor: number;
  /** Porcentaje de llenado de la barra (0-100). */
  barraPct: number;
  /** Posición de la marca del mínimo (0-100) o null si no hay mínimo. */
  minimoPct: number | null;
  usos: JacRepuestoUso[];
  unidadesUsadas: number;
  vehiculos: JacRepuestoVehiculoUso[];
};

export type JacRepuestosData = {
  tallerNombre: string;
  fechaLarga: string;
  cargaFallida: boolean;
  /** false cuando la columna categoria aún no existe en la base. */
  categoriasDisponibles: boolean;
  /** false cuando no se pudo consultar el uso en órdenes de servicio. */
  usoDisponible: boolean;
  items: JacRepuestoItem[];
  kpis: {
    total: number;
    bajo: number;
    agotado: number;
    valorInventario: number;
    unidades: number;
  };
  reposicion: { id: string; nombre: string; estado: JacRepuestoEstado }[];
};

export function getJacRepuestoEstado(stock: number, minimo: number): JacRepuestoEstado {
  if (stock <= 0) return "agotado";
  if (minimo > 0 && stock <= minimo) return "bajo";
  return "disponible";
}

/** Barra de existencia con la marca del mínimo, igual que la maqueta aprobada. */
export function getJacRepuestoBarra(stock: number, minimo: number): { barraPct: number; minimoPct: number | null } {
  const s = Math.max(0, stock);
  const m = Math.max(0, minimo);
  if (s <= 0) return { barraPct: 0, minimoPct: m > 0 ? 50 : null };
  const escala = Math.max(s, m * 3, 1);
  const barraPct = Math.max(4, Math.min(100, Math.round((s / escala) * 100)));
  const minimoPct = m > 0 ? Math.min(100, Math.round((m / escala) * 100)) : null;
  return { barraPct, minimoPct };
}

export function formatJacRepuestoNumero(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return new Intl.NumberFormat("es-VE", { maximumFractionDigits: 2 }).format(rounded);
}

export function formatJacRepuestoPrecio(n: number | null | undefined): string {
  return formatUsdVe(n ?? 0);
}

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function clean(value: string | null | undefined): string | null {
  const v = (value ?? "").trim();
  return v ? v : null;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function formatJacRepuestoFechaUso(fechaKey: string, hoyKey: string): string {
  if (fechaKey === hoyKey) return "Hoy";
  const m = fechaKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return fechaKey;
  return Number(m[3]) + " " + MESES[Number(m[2]) - 1] + " " + m[1];
}

export function buildJacRepuestosData(input: {
  tallerNombre?: string | null;
  repuestos: JacRepuestoRow[];
  usos: JacRepuestoUsoRow[];
  categoriasDisponibles: boolean;
  usoDisponible?: boolean;
  cargaFallida?: boolean;
  now?: Date;
}): JacRepuestosData {
  const now = input.now ?? new Date();
  const hoyKey = toCaracasDateKey(now);

  const usosPorRepuesto = new Map<string, JacRepuestoUsoRow[]>();
  for (const uso of input.usos) {
    if (!uso.repuesto_id) continue;
    const list = usosPorRepuesto.get(uso.repuesto_id) ?? [];
    list.push(uso);
    usosPorRepuesto.set(uso.repuesto_id, list);
  }

  const items: JacRepuestoItem[] = input.repuestos
    .filter((r) => r.activo !== false)
    .map((r) => {
      const stock = num(r.stock_actual);
      const minimo = num(r.stock_minimo);
      const precio = num(r.precio_venta);
      const categoria = isJacRepuestoCategoria(r.categoria) ? r.categoria : null;

      const usos: JacRepuestoUso[] = (usosPorRepuesto.get(r.id) ?? [])
        .map((u) => {
          const fecha = toCaracasDateKey(u.mantenimiento_created_at ?? u.created_at ?? "");
          return {
            id: u.id,
            mantenimientoId: u.mantenimiento_id,
            fecha,
            fechaLabel: formatJacRepuestoFechaUso(fecha, hoyKey),
            servicio: clean(u.descripcion) ?? "Orden de servicio",
            placa: clean(u.vehiculo_placa) ?? clean(u.placa),
            modelo: clean(u.modelo),
            cliente: clean(u.vehiculo_nombre_cliente) ?? clean(u.nombre_cliente),
            cantidad: num(u.cantidad),
          };
        })
        .sort((a, b) => b.fecha.localeCompare(a.fecha));

      const vehiculosMap = new Map<string, JacRepuestoVehiculoUso>();
      for (const u of usos) {
        if (!u.placa && !u.modelo) continue;
        const key = u.placa ?? u.modelo ?? u.mantenimientoId;
        const prev = vehiculosMap.get(key);
        if (prev) prev.servicios += 1;
        else
          vehiculosMap.set(key, {
            key,
            modelo: u.modelo,
            placa: u.placa,
            cliente: u.cliente,
            servicios: 1,
          });
      }

      const barra = getJacRepuestoBarra(stock, minimo);
      return {
        id: r.id,
        nombre: clean(r.nombre) ?? "Repuesto sin nombre",
        sku: clean(r.sku),
        unidad: clean(r.unidad) ?? "und",
        precio,
        stock,
        minimo,
        categoria,
        estado: getJacRepuestoEstado(stock, minimo),
        valor: Math.round(stock * precio * 100) / 100,
        barraPct: barra.barraPct,
        minimoPct: barra.minimoPct,
        usos,
        unidadesUsadas: usos.reduce((sum, u) => sum + u.cantidad, 0),
        vehiculos: Array.from(vehiculosMap.values()).sort((a, b) => b.servicios - a.servicios),
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const reposicion = items
    .filter((i) => i.estado !== "disponible")
    .sort((a, b) => (a.estado === b.estado ? 0 : a.estado === "agotado" ? 1 : -1))
    .map((i) => ({ id: i.id, nombre: i.nombre, estado: i.estado }));

  return {
    tallerNombre: formatJacTallerNombre(input.tallerNombre),
    fechaLarga: formatFechaLargaCaracas(now),
    cargaFallida: Boolean(input.cargaFallida),
    categoriasDisponibles: input.categoriasDisponibles,
    usoDisponible: input.usoDisponible !== false,
    items,
    kpis: {
      total: items.length,
      bajo: items.filter((i) => i.estado === "bajo").length,
      agotado: items.filter((i) => i.estado === "agotado").length,
      valorInventario: Math.round(items.reduce((s, i) => s + i.valor, 0) * 100) / 100,
      unidades: items.reduce((s, i) => s + i.stock, 0),
    },
    reposicion,
  };
}

export type JacRepuestosFiltros = {
  query?: string;
  categoria?: string;
  estado?: "todos" | JacRepuestoEstado;
};

function normalizar(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesJacRepuestoSearch(item: JacRepuestoItem, query: string): boolean {
  const q = normalizar(query);
  if (!q) return true;
  return normalizar(item.nombre).includes(q) || normalizar(item.sku ?? "").includes(q);
}

/** Filtro por búsqueda y categoría (base para contar las pastillas de estado). */
export function filterJacRepuestosBase(
  items: JacRepuestoItem[],
  filtros: JacRepuestosFiltros
): JacRepuestoItem[] {
  return items.filter((item) => {
    if (!matchesJacRepuestoSearch(item, filtros.query ?? "")) return false;
    if (filtros.categoria && filtros.categoria !== "todas") {
      const cat = item.categoria ?? "general";
      if (cat !== filtros.categoria) return false;
    }
    return true;
  });
}

export function filterJacRepuestos(
  items: JacRepuestoItem[],
  filtros: JacRepuestosFiltros
): JacRepuestoItem[] {
  const base = filterJacRepuestosBase(items, filtros);
  if (!filtros.estado || filtros.estado === "todos") return base;
  return base.filter((i) => i.estado === filtros.estado);
}

export function countJacRepuestosPorEstado(items: JacRepuestoItem[]) {
  return {
    todos: items.length,
    disponible: items.filter((i) => i.estado === "disponible").length,
    bajo: items.filter((i) => i.estado === "bajo").length,
    agotado: items.filter((i) => i.estado === "agotado").length,
  };
}

export function countJacRepuestosPorCategoria(items: JacRepuestoItem[]) {
  const counts = new Map<string, { total: number; reposicion: number }>();
  for (const item of items) {
    const cat = item.categoria ?? "general";
    const prev = counts.get(cat) ?? { total: 0, reposicion: 0 };
    prev.total += 1;
    if (item.estado !== "disponible") prev.reposicion += 1;
    counts.set(cat, prev);
  }
  return counts;
}

export type JacRepuestoOrden = "nombre" | "stock" | "valor";

export function sortJacRepuestos(items: JacRepuestoItem[], orden: JacRepuestoOrden): JacRepuestoItem[] {
  const copy = [...items];
  if (orden === "stock") return copy.sort((a, b) => a.stock - b.stock || a.nombre.localeCompare(b.nombre, "es"));
  if (orden === "valor") return copy.sort((a, b) => b.valor - a.valor || a.nombre.localeCompare(b.nombre, "es"));
  return copy.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function buildJacRepuestosCsv(items: JacRepuestoItem[], incluirCategoria: boolean): string {
  const headers = [
    "Repuesto",
    "SKU",
    ...(incluirCategoria ? ["Categoría"] : []),
    "Unidad",
    "Existencia",
    "Mínimo",
    "Precio de venta ($)",
    "Valor ($)",
    "Estado",
  ];
  const rows = items.map((i) => [
    i.nombre,
    i.sku ?? "",
    ...(incluirCategoria ? [i.categoria ? getJacRepuestoCategoriaMeta(i.categoria).label : ""] : []),
    i.unidad,
    i.stock,
    i.minimo,
    i.precio,
    i.valor,
    JAC_REPUESTO_ESTADO_META[i.estado].label,
  ]);
  return "\uFEFF" + [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}

/** Texto formal del aviso de reposición. */
export function buildJacReposicionTexto(
  reposicion: { nombre: string; estado: JacRepuestoEstado }[]
): string {
  const bajos = reposicion.filter((r) => r.estado === "bajo").map((r) => r.nombre);
  const agotados = reposicion.filter((r) => r.estado === "agotado").map((r) => r.nombre);
  const listar = (nombres: string[]) => {
    if (nombres.length <= 1) return nombres.join("");
    return nombres.slice(0, -1).join(", ") + " y " + nombres[nombres.length - 1];
  };
  const partes: string[] = [];
  if (bajos.length > 0) {
    partes.push(
      listar(bajos) + (bajos.length === 1 ? " está por debajo del mínimo" : " están por debajo del mínimo")
    );
  }
  if (agotados.length > 0) {
    partes.push(listar(agotados) + (agotados.length === 1 ? " no tiene existencias" : " no tienen existencias"));
  }
  const texto = partes.join("; ");
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) + "." : "";
}

// ---------------------------------------------------------------------------
// Datos de ejemplo para la vista previa de marca (/preview-marca).
// Nombres, SKU, existencias, precios y categorías son ejemplos ilustrativos;
// los vehículos, placas y propietarios citados provienen del seed de demostración.
// ---------------------------------------------------------------------------

const DEMO_REPUESTOS: [string, string, JacRepuestoCategoria, string, number, number, number][] = [
  ["Aceite de motor 5W-30 sintético", "AC-5W30", "aceite", "L", 48, 12, 9],
  ["Aceite de motor 10W-40 semisintético", "AC-10W40", "aceite", "L", 26, 10, 7],
  ["Filtro de aceite", "FA-1021", "filtros", "und", 18, 6, 6],
  ["Filtro de aire del motor", "FA-2044", "filtros", "und", 5, 6, 12],
  ["Filtro de cabina", "FC-3010", "filtros", "und", 9, 4, 10],
  ["Pastillas de freno delanteras", "PF-2041", "frenos", "juego", 7, 4, 38],
  ["Pastillas de freno traseras", "PF-2042", "frenos", "juego", 3, 4, 32],
  ["Discos de freno delanteros", "DF-2100", "frenos", "par", 4, 2, 85],
  ["Batería 12 V 60 Ah", "BT-1260", "bateria", "und", 6, 3, 120],
  ["Batería 12 V 45 Ah", "BT-1245", "bateria", "und", 0, 2, 95],
  ["Líquido de frenos DOT 4", "LF-DOT4", "fluidos", "L", 14, 5, 8],
  ["Refrigerante concentrado", "RF-0500", "fluidos", "L", 11, 5, 7],
  ["Neumático 265/65 R17", "NM-2656", "neumaticos", "und", 8, 4, 145],
  ["Escobillas limpiaparabrisas", "EL-0450", "general", "par", 10, 4, 14],
];

const DEMO_USOS_FA: [string, string, string, string, string][] = [
  ["2026-12-23T08:15:00-04:00", "GX7", "AB10G03", "María López", "Cambio de aceite y filtro"],
  ["2026-10-14T10:00:00-04:00", "Arena Pro", "AA90A02", "Carlos Méndez", "Cambio de aceite 5W-30 y revisión de frenos"],
  ["2026-07-26T10:00:00-04:00", "Tepuy Pro", "AA90T01", "Carlos Méndez", "Cambio de aceite y filtro 5W-30"],
  ["2026-02-26T10:00:00-04:00", "Arena Pro", "AA90A02", "Carlos Méndez", "Cambio de aceite y filtro"],
];

export function buildJacRepuestosDemoData(
  now: Date = new Date("2026-12-23T10:00:00-04:00"),
  options: { categoriasDisponibles?: boolean } = {}
): JacRepuestosData {
  const repuestos: JacRepuestoRow[] = DEMO_REPUESTOS.map(([nombre, sku, categoria, unidad, stock, minimo, precio], i) => ({
    id: "demo-r-" + (i + 1),
    nombre,
    sku,
    unidad,
    precio_venta: precio,
    stock_actual: stock,
    stock_minimo: minimo,
    categoria: options.categoriasDisponibles === false ? null : categoria,
    activo: true,
  }));
  const filtroAceite = repuestos[2].id;
  const usos: JacRepuestoUsoRow[] = DEMO_USOS_FA.map(([fecha, modelo, placa, cliente, servicio], i) => ({
    id: "demo-u-" + (i + 1),
    repuesto_id: filtroAceite,
    cantidad: 1,
    created_at: fecha,
    mantenimiento_id: "demo-m-" + (i + 1),
    mantenimiento_created_at: fecha,
    descripcion: servicio,
    placa,
    vehiculo_id: null,
    nombre_cliente: cliente,
    modelo,
    vehiculo_placa: placa,
    vehiculo_nombre_cliente: cliente,
  }));
  return buildJacRepuestosData({
    tallerNombre: "Concesionario JAC Caracas",
    repuestos,
    usos,
    categoriasDisponibles: options.categoriasDisponibles !== false,
    now,
  });
}
