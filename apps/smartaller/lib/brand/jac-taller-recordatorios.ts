import {
  diffCalendarDays,
  formatCaracasLongDate,
  formatJacModeloDisplay,
  formatJacTallerNombre,
  toCaracasDateKey,
} from "@/lib/brand/jac-taller-inicio";
import {
  buildRecordatorioMensaje,
  buildRecordatorioWhatsAppUrl,
  formatFechaCortaVe,
} from "@/lib/brand/jac-taller-vehiculos";

/**
 * Lógica pura de la pantalla combinada «Recordatorios» del taller (versión JAC).
 * Todos los datos provienen de registros reales; cuando algo no está registrado
 * se muestra un estado vacío honesto. No existe registro de los mensajes de
 * WhatsApp enviados manualmente por el taller, por lo que no se muestran.
 */

export type JacRecordatorioRow = {
  id: string;
  vehiculo_id: string;
  mantenimiento_id?: string | null;
  fecha_programada: string;
  kilometraje_objetivo: number | null;
  estado: string | null;
  confirmado_at?: string | null;
  created_at?: string | null;
};

export type JacRecordatorioVehiculoRow = {
  id: string;
  placa: string | null;
  nombre_cliente: string | null;
  telefono_cliente: string | null;
  nick?: string | null;
  modelo?: string | null;
  color?: string | null;
  anio?: number | null;
  kilometraje_ultimo?: number | null;
};

export type JacRecordatorioServicioRow = {
  id: string;
  created_at: string;
  placa: string | null;
  vehiculo_id: string | null;
  kilometraje: number | null;
  descripcion: string | null;
};

export type JacRecordatorioEstado = "pendiente" | "enviado" | "completado" | "cancelado";
export type JacRecordatorioGrupo = "vencidos" | "hoy" | "semana" | "proximos";

export const JAC_RECORDATORIO_ESTADO_META: Record<
  JacRecordatorioEstado,
  { label: string; bg: string; fg: string }
> = {
  pendiente: { label: "Pendiente", bg: "#fff3d8", fg: "#a86f0a" },
  enviado: { label: "Enviado", bg: "#e8eefe", fg: "#3b5bdb" },
  completado: { label: "Completado", bg: "#e6f6ec", fg: "#1f8a4c" },
  cancelado: { label: "Cancelado", bg: "#fde8ea", fg: "#c8141c" },
};

export const JAC_RECORDATORIO_GRUPOS: { key: JacRecordatorioGrupo; label: string; sub: string }[] = [
  { key: "vencidos", label: "Vencidos", sub: "Fecha programada anterior a hoy" },
  { key: "hoy", label: "Para hoy", sub: "Programados para hoy" },
  { key: "semana", label: "Esta semana", sub: "En los próximos 7 días" },
  { key: "proximos", label: "Próximos", sub: "A más de 7 días" },
];

export type JacRecordatorioItem = {
  id: string;
  vehiculoId: string;
  placa: string;
  modelo: string;
  anio: number | null;
  color: string | null;
  propietario: string;
  telefono: string | null;
  km: number | null;
  fecha: string;
  dias: number;
  kmObjetivo: number | null;
  estado: JacRecordatorioEstado;
  abierto: boolean;
  grupo: JacRecordatorioGrupo | null;
  confirmadoAt: string | null;
  creadoFecha: string | null;
  origen: { fecha: string; descripcion: string } | null;
  ultimoServicio: { fecha: string; descripcion: string } | null;
  mensaje: string;
  whatsappUrl: string | null;
};

export type JacRecordatoriosData = {
  tallerNombre: string;
  fechaLarga: string;
  hoy: string;
  cargaFallida: boolean;
  confirmacionDisponible: boolean;
  items: JacRecordatorioItem[];
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES_LARGOS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function parseKey(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

/** «23 dic» (agrega el año si es distinto al año de referencia). */
export function formatDiaMesCorto(dateKey: string, refYear?: number): string {
  const { y, m, d } = parseKey(dateKey);
  const base = String(d) + " " + MESES[m - 1];
  return refYear != null && refYear !== y ? base + " " + String(y) : base;
}

/** «Viernes 25 dic» */
export function formatDiaSemanaCorto(dateKey: string): string {
  const { y, m, d } = parseKey(dateKey);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const name = DIAS[wd];
  return name.charAt(0).toUpperCase() + name.slice(1) + " " + String(d) + " " + MESES[m - 1];
}

/** «Diciembre de 2026» */
export function formatMesAnio(year: number, month: number): string {
  const name = MESES_LARGOS[month - 1];
  return name.charAt(0).toUpperCase() + name.slice(1) + " de " + String(year);
}

/** Texto relativo formal para la fecha programada. */
export function formatRelativoRecordatorio(dias: number): string {
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Ayer";
  if (dias < 0) return "Hace " + String(Math.abs(dias)) + " días";
  return "En " + String(dias) + " días";
}

export function normalizeEstado(estado: string | null | undefined): JacRecordatorioEstado {
  const e = (estado ?? "").trim().toLowerCase();
  if (e === "enviado" || e === "completado" || e === "cancelado") return e;
  return "pendiente";
}

export function grupoPorDias(dias: number): JacRecordatorioGrupo {
  if (dias < 0) return "vencidos";
  if (dias === 0) return "hoy";
  if (dias <= 7) return "semana";
  return "proximos";
}

function normalizePlaca(placa: string | null | undefined): string {
  return (placa ?? "").replace(/\s+/g, "").toUpperCase();
}

export function buildJacRecordatoriosData(input: {
  tallerNombre?: string | null;
  recordatorios: JacRecordatorioRow[];
  vehiculos: JacRecordatorioVehiculoRow[];
  servicios: JacRecordatorioServicioRow[];
  cargaFallida?: boolean;
  confirmacionDisponible?: boolean;
  now?: Date;
}): JacRecordatoriosData {
  const now = input.now ?? new Date();
  const hoy = toCaracasDateKey(now);
  const tallerNombre = formatJacTallerNombre(input.tallerNombre);

  const byId = new Map<string, JacRecordatorioVehiculoRow>();
  const byPlaca = new Map<string, JacRecordatorioVehiculoRow>();
  for (const v of input.vehiculos) {
    byId.set(v.id, v);
    const p = normalizePlaca(v.placa);
    if (p && !byPlaca.has(p)) byPlaca.set(p, v);
  }

  const serviciosPorVehiculo = new Map<string, JacRecordatorioServicioRow[]>();
  const servicioPorId = new Map<string, JacRecordatorioServicioRow>();
  for (const s of input.servicios) {
    servicioPorId.set(s.id, s);
    let vid = s.vehiculo_id ?? null;
    if (!vid || !byId.has(vid)) {
      const v = byPlaca.get(normalizePlaca(s.placa));
      vid = v?.id ?? vid;
    }
    if (!vid) continue;
    const list = serviciosPorVehiculo.get(vid) ?? [];
    list.push(s);
    serviciosPorVehiculo.set(vid, list);
  }

  const items: JacRecordatorioItem[] = input.recordatorios.map((r) => {
    const v = byId.get(r.vehiculo_id) ?? null;
    const fecha = toCaracasDateKey(r.fecha_programada);
    const dias = diffCalendarDays(fecha, hoy);
    const estado = normalizeEstado(r.estado);
    const abierto = estado === "pendiente" || estado === "enviado";
    const placa = (v?.placa ?? "").trim() || "Sin placa";
    const modelo = formatJacModeloDisplay(v?.modelo, v?.nick);
    const propietario = v?.nombre_cliente?.trim() || "Sin propietario registrado";
    const telefono = v?.telefono_cliente?.trim() || null;

    const serviciosVehiculo = (v ? serviciosPorVehiculo.get(v.id) ?? [] : [])
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const ultimo = serviciosVehiculo[0];
    const origenRow = r.mantenimiento_id ? servicioPorId.get(r.mantenimiento_id) ?? null : null;

    const mensaje = buildRecordatorioMensaje(
      {
        propietario,
        modelo,
        placa,
        proximo: { fecha, kmObjetivo: r.kilometraje_objetivo ?? null, dias, progreso: null, faltanKm: null },
      },
      tallerNombre
    );
    const whatsappUrl = buildRecordatorioWhatsAppUrl(
      {
        propietario,
        modelo,
        placa,
        telefono,
        proximo: { fecha, kmObjetivo: r.kilometraje_objetivo ?? null, dias, progreso: null, faltanKm: null },
      },
      tallerNombre
    );

    return {
      id: r.id,
      vehiculoId: r.vehiculo_id,
      placa,
      modelo,
      anio: v?.anio ?? null,
      color: v?.color?.trim() || null,
      propietario,
      telefono,
      km: v?.kilometraje_ultimo ?? null,
      fecha,
      dias,
      kmObjetivo: r.kilometraje_objetivo ?? null,
      estado,
      abierto,
      grupo: abierto ? grupoPorDias(dias) : null,
      confirmadoAt: r.confirmado_at ?? null,
      creadoFecha: r.created_at ? toCaracasDateKey(r.created_at) : null,
      origen: origenRow
        ? {
            fecha: toCaracasDateKey(origenRow.created_at),
            descripcion: origenRow.descripcion?.trim() || "Servicio registrado",
          }
        : null,
      ultimoServicio: ultimo
        ? {
            fecha: toCaracasDateKey(ultimo.created_at),
            descripcion: ultimo.descripcion?.trim() || "Servicio registrado",
          }
        : null,
      mensaje,
      whatsappUrl,
    };
  });

  items.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.placa.localeCompare(b.placa));

  return {
    tallerNombre,
    fechaLarga: formatCaracasLongDate(now),
    hoy,
    cargaFallida: input.cargaFallida ?? false,
    confirmacionDisponible: input.confirmacionDisponible ?? true,
    items,
  };
}

export type JacRecordatorioFiltro =
  | "todos"
  | "vencidos"
  | "hoy"
  | "semana"
  | "proximos"
  | "completados"
  | "cancelados";

export type JacRecordatorioFiltros = {
  query: string;
  estado: "todos" | JacRecordatorioEstado;
  confirmacion: "todas" | "confirmadas" | "sin";
  pill: JacRecordatorioFiltro;
};

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Filtros de búsqueda, estado y confirmación (sin la pastilla de grupo). */
export function filterRecordatoriosBase(
  items: JacRecordatorioItem[],
  f: Pick<JacRecordatorioFiltros, "query" | "estado" | "confirmacion">
): JacRecordatorioItem[] {
  const q = norm(f.query.trim()).replace(/\s+/g, "");
  return items.filter((i) => {
    if (f.estado !== "todos" && i.estado !== f.estado) return false;
    if (f.confirmacion === "confirmadas" && !i.confirmadoAt) return false;
    if (f.confirmacion === "sin" && i.confirmadoAt) return false;
    if (!q) return true;
    const hay = norm([i.placa, i.propietario, i.modelo].join(" ")).replace(/\s+/g, "");
    return hay.includes(q);
  });
}

export function matchesPill(i: JacRecordatorioItem, pill: JacRecordatorioFiltro): boolean {
  if (pill === "todos") return true;
  if (pill === "completados") return i.estado === "completado";
  if (pill === "cancelados") return i.estado === "cancelado";
  return i.grupo === pill;
}

export function countPills(items: JacRecordatorioItem[]): Record<JacRecordatorioFiltro, number> {
  const c: Record<JacRecordatorioFiltro, number> = {
    todos: items.length,
    vencidos: 0,
    hoy: 0,
    semana: 0,
    proximos: 0,
    completados: 0,
    cancelados: 0,
  };
  for (const i of items) {
    if (i.grupo) c[i.grupo]++;
    if (i.estado === "completado") c.completados++;
    if (i.estado === "cancelado") c.cancelados++;
  }
  return c;
}

export function computeKpis(items: JacRecordatorioItem[]) {
  const abiertos = items.filter((i) => i.abierto);
  return {
    vencidos: abiertos.filter((i) => i.grupo === "vencidos").length,
    hoy: abiertos.filter((i) => i.grupo === "hoy").length,
    semana: abiertos.filter((i) => i.grupo === "semana").length,
    pendientes: abiertos.length,
  };
}

/** Cuadrícula mensual (lunes primero) con claves YYYY-MM-DD; month es 1–12. */
export function monthGrid(year: number, month: number): string[][] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const start = new Date(first.getTime() - offset * 86_400_000);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const out: string[][] = [];
  for (let w = 0; w < weeks; w++) {
    const row: string[] = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 86_400_000);
      row.push(dt.toISOString().slice(0, 10));
    }
    out.push(row);
  }
  return out;
}

export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export { formatFechaCortaVe };

/**
 * Mensaje formal (trato de «usted») para el envío automático diario.
 * Se usa únicamente en la versión JAC; SmartTaller conserva su texto.
 */
export function buildRecordatorioAutomaticoFormal(params: {
  nombre: string | null | undefined;
  modelo?: string | null;
  placa: string;
  fecha: string;
  kilometrajeObjetivo?: number | null;
  tallerNombre?: string | null;
  portalUrl?: string | null;
  formatKm?: (km: number) => string;
}): string {
  const nombre = (params.nombre ?? "").trim();
  const saludo =
    nombre && nombre.toLowerCase() !== "cliente"
      ? "Estimado/a " + (nombre.split(/\s+/)[0] ?? nombre) + ", reciba un cordial saludo."
      : "Estimado/a cliente, reciba un cordial saludo.";
  const modelo = formatJacModeloDisplay(params.modelo, null);
  const vehiculo =
    modelo !== "Vehículo" ? "su " + modelo + " (placa " + params.placa + ")" : "su vehículo " + params.placa;
  const km =
    params.kilometrajeObjetivo != null && params.formatKm
      ? ", a los " + params.formatKm(params.kilometrajeObjetivo)
      : "";
  const fecha = formatFechaCortaVe(toCaracasDateKey(params.fecha));
  const taller = formatJacTallerNombre(params.tallerNombre);
  let texto =
    saludo +
    " Le recordamos que el próximo servicio de " +
    vehiculo +
    " está programado para el " +
    fecha +
    km +
    ". Si desea confirmar o reprogramar su cita, con gusto le atenderemos. Atentamente, " +
    taller +
    ".";
  if (params.portalUrl) texto += "\n\nConsulte su historial: " + params.portalUrl;
  return texto;
}

/** Versión HTML del mismo mensaje formal para el correo automático (versión JAC). */
export function buildRecordatorioAutomaticoFormalHtml(params: {
  nombre: string | null | undefined;
  modelo?: string | null;
  placa: string;
  fecha: string;
  kilometrajeObjetivo?: number | null;
  tallerNombre?: string | null;
  formatKm?: (km: number) => string;
}): string {
  const texto = buildRecordatorioAutomaticoFormal({ ...params, portalUrl: null });
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return '<div style="font-family:sans-serif;max-width:480px;color:#18181b"><p>' + esc(texto) + "</p></div>";
}

/**
 * Datos de demostración para la vista previa de marca (/preview-marca).
 * Recordatorios, placas, modelos, propietarios y teléfonos tomados de
 * seed-demo.sql (8 recordatorios pendientes). No incluyen historial inventado
 * ni confirmaciones.
 */
export function buildJacRecordatoriosDemoData(
  now: Date = new Date("2026-12-23T10:00:00-04:00")
): JacRecordatoriosData {
  const day = (offset: number, time = "10:00") =>
    toCaracasDateKey(new Date(now.getTime() + offset * 86_400_000)) + "T" + time + ":00-04:00";
  const dateOnly = (offset: number) =>
    toCaracasDateKey(new Date(now.getTime() + offset * 86_400_000));

  const defs = [
    { placa: "AA90T01", modelo: "Tepuy Pro", anio: 2026, color: "Blanco", cli: "Carlos Méndez", tel: "04141234567", km: 42150 },
    { placa: "AA90A02", modelo: "Arena Pro", anio: 2025, color: "Gris plata", cli: "Carlos Méndez", tel: "04141234567", km: 28500 },
    { placa: "AB10G03", modelo: "GX7", anio: 2025, color: "Negro", cli: "María López", tel: "04145551234", km: 31200 },
    { placa: "AB11N04", modelo: "Nevado Pro", anio: 2026, color: "Blanco", cli: "Pedro Rivas", tel: "04146662345", km: 18400 },
    { placa: "AB12S05", modelo: "Savanna", anio: 2024, color: "Azul", cli: "Ana Contreras", tel: "04147773456", km: 45600 },
    { placa: "AB13A06", modelo: "Aventura Pro", anio: 2025, color: "Rojo", cli: "Ricardo Blanco", tel: "04148884567", km: 22100 },
    { placa: "AB14V07", modelo: "La Venezolana Pro", anio: 2026, color: "Blanco", cli: "Sofía Díaz", tel: "04149995678", km: 15800 },
    { placa: "AB15S08", modelo: "Arena Sport", anio: 2025, color: "Gris", cli: "Miguel Torres", tel: "04241116789", km: 27300 },
    { placa: "AB16T09", modelo: "Tepuy Pro", anio: 2026, color: "Negro", cli: "Elena Rivas", tel: "04242227890", km: 9100 },
    { placa: "AB17N10", modelo: "Nevado", anio: 2024, color: "Plata", cli: "José Herrera", tel: "04243338901", km: 33800 },
    { placa: "AB18A11", modelo: "Aventura", anio: 2025, color: "Verde", cli: "Carla Núñez", tel: "04244449012", km: 19450 },
    { placa: "AB19G12", modelo: "GX7", anio: 2024, color: "Blanco", cli: "Daniel Palacios", tel: "04245550123", km: 40200 },
  ];
  const vehiculos: JacRecordatorioVehiculoRow[] = defs.map((d, i) => ({
    id: "demo-veh-" + String(i + 1),
    placa: d.placa,
    nombre_cliente: d.cli,
    telefono_cliente: d.tel,
    modelo: d.modelo,
    nick: null,
    color: d.color,
    anio: d.anio,
    kilometraje_ultimo: d.km,
  }));
  const idOf = (placa: string) => vehiculos.find((v) => v.placa === placa)!.id;

  // Servicios del seed (solo para «último servicio»); los recordatorios del seed
  // no están vinculados a un mantenimiento.
  const svc = (n: number, placa: string, offset: number, km: number, descripcion: string): JacRecordatorioServicioRow => ({
    id: "demo-svc-" + String(n),
    created_at: day(offset),
    placa,
    vehiculo_id: idOf(placa),
    kilometraje: km,
    descripcion,
  });
  const servicios: JacRecordatorioServicioRow[] = [
    svc(1, "AA90T01", -380, 24800, "Sustitución de batería 12 V"),
    svc(2, "AA90T01", -240, 31200, "Cambio de fluidos (frenos y refrigerante)"),
    svc(3, "AA90T01", -150, 35800, "Cambio de aceite y filtro 5W-30"),
    svc(4, "AA90T01", -120, 37200, "Rotación de neumáticos"),
    svc(5, "AA90T01", -120, 37200, "Alineación y balanceo"),
    svc(6, "AA90T01", -55, 39800, "Revisión general y diagnóstico de batería"),
    svc(7, "AA90A02", -300, 14200, "Cambio de aceite y filtro"),
    svc(8, "AA90A02", -210, 18600, "Inspección de batería"),
    svc(9, "AA90A02", -140, 21400, "Rotación de neumáticos y revisión de fluidos"),
    svc(10, "AA90A02", -140, 21400, "Alineación"),
    svc(11, "AA90A02", -70, 24100, "Cambio de aceite 5W-30 y revisión de frenos"),
    svc(12, "AB10G03", 0, 31200, "Cambio de aceite y filtro"),
    svc(13, "AB11N04", 0, 18400, "Revisión de frenos"),
    svc(14, "AB12S05", 0, 45600, "Diagnóstico eléctrico"),
    svc(15, "AB13A06", 0, 22100, "Alineación y balanceo"),
  ];

  const rec = (n: number, placa: string, offset: number, km: number): JacRecordatorioRow => ({
    id: "demo-rec-" + String(n),
    vehiculo_id: idOf(placa),
    mantenimiento_id: null,
    fecha_programada: dateOnly(offset),
    kilometraje_objetivo: km,
    estado: "pendiente",
    confirmado_at: null,
    created_at: null,
  });
  const recordatorios: JacRecordatorioRow[] = [
    rec(1, "AB14V07", 0, 17000),
    rec(2, "AB15S08", 0, 28000),
    rec(3, "AB16T09", 0, 10000),
    rec(4, "AA90T01", 2, 45000),
    rec(5, "AB17N10", 4, 35000),
    rec(6, "AB18A11", 6, 21000),
    rec(7, "AB19G12", 10, 42000),
    rec(8, "AA90A02", 14, 33000),
  ];

  return buildJacRecordatoriosData({
    tallerNombre: "Concesionario JAC Caracas",
    recordatorios,
    vehiculos,
    servicios,
    now,
  });
}
