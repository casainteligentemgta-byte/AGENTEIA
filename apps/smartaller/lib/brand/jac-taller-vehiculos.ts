import {
  diffCalendarDays,
  formatJacModeloDisplay,
  formatJacTallerNombre,
  formatKmVe,
  toCaracasDateKey,
} from "@/lib/brand/jac-taller-inicio";
import {
  formatFechaLargaCaracas,
  formatMesAnioCaracas,
  inferMantenimientoCategoria,
  type JacMantenimientoCategoria,
} from "@/lib/brand/jac-taller-mantenimientos";

/**
 * Lógica pura de la pantalla combinada «Vehículos» del taller (versión JAC).
 * Todos los datos provienen de registros reales; cuando algo no está registrado
 * se muestra un estado vacío honesto.
 */

export type JacVehiculoEstado = "taller" | "pendiente" | "proximo" | "sin";

export const JAC_VEHICULO_ESTADO_META: Record<
  JacVehiculoEstado,
  { label: string; bg: string; fg: string }
> = {
  taller: { label: "En taller hoy", bg: "#e8eefe", fg: "#3b5bdb" },
  pendiente: { label: "Servicio para hoy", bg: "#fff3d8", fg: "#a86f0a" },
  proximo: { label: "Servicio próximo", bg: "#e3f5f3", fg: "#0f7d72" },
  sin: { label: "Sin programar", bg: "#eef0f5", fg: "#5b5b66" },
};

export type JacVehiculoRow = {
  id: string;
  placa: string | null;
  nombre_cliente: string | null;
  telefono_cliente: string | null;
  nick?: string | null;
  marca?: string | null;
  modelo?: string | null;
  color?: string | null;
  anio?: number | null;
  kilometraje_ultimo?: number | null;
  serial_carroceria?: string | null;
  serial_motor?: string | null;
  codigo_reclamo?: string | null;
  user_id?: string | null;
  recepcion_inicial?: Record<string, unknown> | null;
  ultima_orden_recepcion_id?: string | null;
  created_at: string;
};

export type JacVehiculoServicioRow = {
  id: string;
  created_at: string;
  placa: string | null;
  vehiculo_id: string | null;
  kilometraje: number | null;
  descripcion: string | null;
  costo: number | null;
  detalle_revision?: Record<string, unknown> | null;
};

export type JacVehiculoRecordatorioRow = {
  id: string;
  vehiculo_id: string;
  fecha_programada: string;
  kilometraje_objetivo: number | null;
  estado: string | null;
};

export type JacVehiculoRepuestoRow = {
  id: string;
  mantenimiento_id: string;
  nombre: string;
  cantidad: number;
  subtotal: number;
};

export type JacVehiculoServicio = {
  id: string;
  fecha: string;
  descripcion: string;
  kilometraje: number | null;
  costo: number | null;
  categoria: JacMantenimientoCategoria;
};

export type JacVehiculoRevision = {
  categoria: string;
  nombre: string;
  estadoLabel: string;
  tono: "green" | "amber" | "red" | "gray";
  nota: string | null;
};

export type JacVehiculoRecordatorio = {
  id: string;
  fecha: string;
  kmObjetivo: number | null;
  estado: string;
};

export type JacVehiculoItem = {
  id: string;
  placa: string;
  modelo: string;
  anio: number | null;
  color: string | null;
  propietario: string;
  telefono: string | null;
  km: number | null;
  serialCarroceria: string | null;
  serialMotor: string | null;
  registradoFecha: string;
  vinculado: boolean;
  codigoReclamo: string | null;
  vehiculosPropietario: number;
  estado: JacVehiculoEstado;
  ultimoServicio: { fecha: string; descripcion: string } | null;
  proximo: {
    fecha: string;
    kmObjetivo: number | null;
    dias: number;
    progreso: number | null;
    faltanKm: number | null;
  } | null;
  recordatorios: JacVehiculoRecordatorio[];
  historial: JacVehiculoServicio[];
  historialTotal: number;
  revision: {
    fecha: string;
    descripcion: string;
    items: JacVehiculoRevision[];
  } | null;
  repuestos: { id: string; nombre: string; cantidad: number; subtotal: number }[];
  inspeccionRegistrada: boolean;
};

export type JacVehiculosData = {
  tallerNombre: string;
  fechaLarga: string;
  mesActualLabel: string;
  cargaFallida: boolean;
  kpis: {
    vehiculosRegistrados: number;
    servicioPendienteOProximo: number;
    atendidosMes: number;
    propietarios: number;
  };
  items: JacVehiculoItem[];
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** «28 oct 2026» a partir de una clave YYYY-MM-DD. */
export function formatFechaCortaVe(dateKey: string): string {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateKey;
  return String(Number(m[3])) + " " + MESES[Number(m[2]) - 1] + " " + m[1];
}

/** Texto relativo formal para la fecha del próximo servicio. */
export function formatDiasRelativos(dias: number): string {
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Ayer";
  if (dias < 0) return "Hace " + String(Math.abs(dias)) + " días";
  return "En " + String(dias) + " días";
}

export function formatKmVehiculo(km: number | null | undefined): string {
  return formatKmVe(km ?? null) ?? "Sin registrar";
}

function normalizePlaca(placa: string | null | undefined): string {
  return (placa ?? "").replace(/\s+/g, "").toUpperCase();
}

function ownerKey(row: JacVehiculoRow): string | null {
  const tel = (row.telefono_cliente ?? "").replace(/\D/g, "");
  if (tel) return "t:" + tel;
  const nombre = (row.nombre_cliente ?? "").trim().toLowerCase();
  return nombre ? "n:" + nombre : null;
}

const REVISION_LABELS: Record<string, string> = {
  aceite: "Aceite",
  neumaticos: "Neumáticos",
  bateria: "Batería",
  frenos: "Frenos",
  alineacion: "Alineación",
  fluidos: "Fluidos",
  general: "Revisión general",
};

const REVISION_ORDEN = ["aceite", "neumaticos", "bateria", "frenos", "alineacion", "fluidos", "general"];

function revisionEstado(estado: unknown): { label: string; tono: JacVehiculoRevision["tono"] } {
  switch (estado) {
    case "bien":
      return { label: "En orden", tono: "green" };
    case "atencion":
    case "proximo":
      return { label: "Atención", tono: "amber" };
    case "critico":
    case "mal":
      return { label: "Requiere atención", tono: "red" };
    default:
      return { label: "Sin evaluar", tono: "gray" };
  }
}

export function extractRevisionItems(
  detalle: Record<string, unknown> | null | undefined
): JacVehiculoRevision[] {
  if (!detalle || typeof detalle !== "object") return [];
  const categorias = detalle.categorias;
  if (!categorias || typeof categorias !== "object") return [];
  const entries = Object.entries(categorias as Record<string, unknown>);
  entries.sort((a, b) => {
    const ia = REVISION_ORDEN.indexOf(a[0]);
    const ib = REVISION_ORDEN.indexOf(b[0]);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const out: JacVehiculoRevision[] = [];
  for (const [key, raw] of entries) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const { label, tono } = revisionEstado(item.estado);
    const nota = typeof item.notas === "string" && item.notas.trim() ? item.notas.trim() : null;
    out.push({
      categoria: key,
      nombre: REVISION_LABELS[key] ?? key,
      estadoLabel: label,
      tono,
      nota,
    });
  }
  return out;
}

function tieneRecepcion(raw: Record<string, unknown> | null | undefined): boolean {
  if (!raw || typeof raw !== "object") return false;
  return Object.values(raw).some((v) => {
    if (v == null) return false;
    if (typeof v === "string") return v.trim().length > 0;
    if (typeof v === "object") return Object.keys(v as object).length > 0;
    return true;
  });
}

export function buildJacVehiculosData(input: {
  tallerNombre?: string | null;
  vehiculos: JacVehiculoRow[];
  servicios: JacVehiculoServicioRow[];
  recordatorios: JacVehiculoRecordatorioRow[];
  repuestos?: JacVehiculoRepuestoRow[];
  cargaFallida?: boolean;
  now?: Date;
}): JacVehiculosData {
  const now = input.now ?? new Date();
  const hoy = toCaracasDateKey(now);
  const mesActual = hoy.slice(0, 7);

  const placaToId = new Map<string, string>();
  for (const v of input.vehiculos) {
    const p = normalizePlaca(v.placa);
    if (p && !placaToId.has(p)) placaToId.set(p, v.id);
  }
  const serviciosPorVehiculo = new Map<string, JacVehiculoServicioRow[]>();
  for (const s of input.servicios) {
    const vid = s.vehiculo_id ?? placaToId.get(normalizePlaca(s.placa)) ?? null;
    if (!vid) continue;
    const list = serviciosPorVehiculo.get(vid) ?? [];
    list.push(s);
    serviciosPorVehiculo.set(vid, list);
  }
  for (const list of serviciosPorVehiculo.values()) {
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const recordatoriosPorVehiculo = new Map<string, JacVehiculoRecordatorioRow[]>();
  for (const r of input.recordatorios) {
    if (r.estado && r.estado !== "pendiente" && r.estado !== "enviado") continue;
    const list = recordatoriosPorVehiculo.get(r.vehiculo_id) ?? [];
    list.push(r);
    recordatoriosPorVehiculo.set(r.vehiculo_id, list);
  }
  for (const list of recordatoriosPorVehiculo.values()) {
    list.sort((a, b) => a.fecha_programada.localeCompare(b.fecha_programada));
  }

  const repuestosPorServicio = new Map<string, JacVehiculoRepuestoRow[]>();
  for (const rp of input.repuestos ?? []) {
    const list = repuestosPorServicio.get(rp.mantenimiento_id) ?? [];
    list.push(rp);
    repuestosPorServicio.set(rp.mantenimiento_id, list);
  }

  const ownerCounts = new Map<string, number>();
  for (const v of input.vehiculos) {
    const k = ownerKey(v);
    if (k) ownerCounts.set(k, (ownerCounts.get(k) ?? 0) + 1);
  }

  const atendidosMes = new Set<string>();

  const items: JacVehiculoItem[] = input.vehiculos.map((v) => {
    const servicios = serviciosPorVehiculo.get(v.id) ?? [];
    const ultimo = servicios[0] ?? null;
    const servicioHoy = servicios.some((s) => toCaracasDateKey(s.created_at) === hoy);
    for (const s of servicios) {
      if (toCaracasDateKey(s.created_at).slice(0, 7) === mesActual) atendidosMes.add(v.id);
    }

    const recs = recordatoriosPorVehiculo.get(v.id) ?? [];
    const proximoRow = recs[0] ?? null;
    const proximoFecha = proximoRow ? toCaracasDateKey(proximoRow.fecha_programada) : null;
    const dias = proximoFecha ? diffCalendarDays(proximoFecha, hoy) : null;

    let estado: JacVehiculoEstado = "sin";
    if (servicioHoy) estado = "taller";
    else if (dias != null && dias <= 0) estado = "pendiente";
    else if (dias != null) estado = "proximo";

    const km = v.kilometraje_ultimo ?? null;
    const objetivo = proximoRow?.kilometraje_objetivo ?? null;
    const progreso =
      objetivo && objetivo > 0 && km != null
        ? Math.max(4, Math.min(100, Math.round((km / objetivo) * 100)))
        : null;

    const historial: JacVehiculoServicio[] = servicios.map((s) => {
      const descripcion = s.descripcion?.trim() || "Servicio registrado";
      return {
        id: s.id,
        fecha: toCaracasDateKey(s.created_at),
        descripcion,
        kilometraje: s.kilometraje ?? null,
        costo: s.costo != null ? Number(s.costo) : null,
        categoria: inferMantenimientoCategoria(descripcion),
      };
    });

    let revision: JacVehiculoItem["revision"] = null;
    for (const s of servicios) {
      const revItems = extractRevisionItems(s.detalle_revision);
      if (revItems.length > 0) {
        revision = {
          fecha: toCaracasDateKey(s.created_at),
          descripcion: s.descripcion?.trim() || "Servicio registrado",
          items: revItems,
        };
        break;
      }
    }

    const repuestos = servicios.flatMap((s) =>
      (repuestosPorServicio.get(s.id) ?? []).map((rp) => ({
        id: rp.id,
        nombre: rp.nombre,
        cantidad: rp.cantidad,
        subtotal: Number(rp.subtotal) || 0,
      }))
    );

    const k = ownerKey(v);

    return {
      id: v.id,
      placa: v.placa ?? "",
      modelo: formatJacModeloDisplay(v.modelo, v.nick),
      anio: typeof v.anio === "number" ? v.anio : null,
      color: v.color?.trim() || null,
      propietario: v.nombre_cliente?.trim() || "Sin propietario registrado",
      telefono: v.telefono_cliente?.trim() || null,
      km,
      serialCarroceria: v.serial_carroceria?.trim() || null,
      serialMotor: v.serial_motor?.trim() || null,
      registradoFecha: toCaracasDateKey(v.created_at),
      vinculado: Boolean(v.user_id),
      codigoReclamo: v.codigo_reclamo?.trim() || null,
      vehiculosPropietario: k ? ownerCounts.get(k) ?? 1 : 1,
      estado,
      ultimoServicio: ultimo
        ? {
            fecha: toCaracasDateKey(ultimo.created_at),
            descripcion: ultimo.descripcion?.trim() || "Servicio registrado",
          }
        : null,
      proximo:
        proximoRow && proximoFecha && dias != null
          ? {
              fecha: proximoFecha,
              kmObjetivo: objetivo,
              dias,
              progreso,
              faltanKm: objetivo != null && km != null ? Math.max(0, objetivo - km) : null,
            }
          : null,
      recordatorios: recs.map((r) => ({
        id: r.id,
        fecha: toCaracasDateKey(r.fecha_programada),
        kmObjetivo: r.kilometraje_objetivo ?? null,
        estado: r.estado ?? "pendiente",
      })),
      historial,
      historialTotal: historial.reduce((acc, h) => acc + (h.costo ?? 0), 0),
      revision,
      repuestos,
      inspeccionRegistrada:
        Boolean(v.ultima_orden_recepcion_id) || tieneRecepcion(v.recepcion_inicial),
    };
  });

  return {
    tallerNombre: formatJacTallerNombre(input.tallerNombre),
    fechaLarga: formatFechaLargaCaracas(now),
    mesActualLabel: formatMesAnioCaracas(now),
    cargaFallida: Boolean(input.cargaFallida),
    kpis: {
      vehiculosRegistrados: items.length,
      servicioPendienteOProximo: items.filter((i) => i.proximo != null).length,
      atendidosMes: atendidosMes.size,
      propietarios: ownerCounts.size,
    },
    items,
  };
}

export type JacVehiculosFiltros = {
  query?: string;
  estado?: "todos" | JacVehiculoEstado;
  modelo?: string;
  anio?: string;
};

function norm(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesJacVehiculoSearch(item: JacVehiculoItem, query: string): boolean {
  const q = norm(query).replace(/\s+/g, "");
  if (!q) return true;
  const haystack = [
    item.placa,
    item.propietario,
    item.modelo,
    item.serialCarroceria ?? "",
    item.serialMotor ?? "",
    item.telefono ?? "",
  ]
    .map((v) => norm(v).replace(/\s+/g, ""))
    .join("|");
  return haystack.includes(q);
}

/** Filtra por búsqueda, modelo y año (sin la pastilla de estado, para contar). */
export function filterJacVehiculosBase(
  items: JacVehiculoItem[],
  filtros: JacVehiculosFiltros
): JacVehiculoItem[] {
  return items.filter((item) => {
    if (filtros.query && !matchesJacVehiculoSearch(item, filtros.query)) return false;
    if (filtros.modelo && filtros.modelo !== "todos" && item.modelo !== filtros.modelo) return false;
    if (filtros.anio && filtros.anio !== "todos" && String(item.anio ?? "") !== filtros.anio)
      return false;
    return true;
  });
}

export function filterJacVehiculos(
  items: JacVehiculoItem[],
  filtros: JacVehiculosFiltros
): JacVehiculoItem[] {
  const base = filterJacVehiculosBase(items, filtros);
  if (!filtros.estado || filtros.estado === "todos") return base;
  return base.filter((item) => item.estado === filtros.estado);
}

export function countJacVehiculosPorEstado(
  items: JacVehiculoItem[]
): Record<"todos" | JacVehiculoEstado, number> {
  const counts: Record<"todos" | JacVehiculoEstado, number> = {
    todos: items.length,
    taller: 0,
    pendiente: 0,
    proximo: 0,
    sin: 0,
  };
  for (const item of items) counts[item.estado] += 1;
  return counts;
}

function firstName(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? "";
}

/** Mensaje formal (trato de «usted») para el recordatorio del próximo servicio. */
export function buildRecordatorioMensaje(
  item: Pick<JacVehiculoItem, "propietario" | "modelo" | "placa" | "proximo">,
  tallerNombre: string
): string {
  const saludo =
    item.propietario && item.propietario !== "Sin propietario registrado"
      ? "Estimado/a " + firstName(item.propietario) + ", reciba un cordial saludo."
      : "Estimado/a cliente, reciba un cordial saludo.";
  const vehiculo = "su " + item.modelo + " (placa " + item.placa + ")";
  let cuerpo: string;
  if (item.proximo) {
    const fecha = formatFechaCortaVe(item.proximo.fecha);
    const km =
      item.proximo.kmObjetivo != null
        ? ", a los " + formatKmVehiculo(item.proximo.kmObjetivo)
        : "";
    cuerpo =
      "Le recordamos que el próximo servicio de " + vehiculo + " está programado para el " + fecha + km + ".";
  } else {
    cuerpo = "Le escribimos para coordinar el próximo servicio de " + vehiculo + ".";
  }
  return (
    saludo +
    " " +
    cuerpo +
    " Si desea confirmar o reprogramar su cita, con gusto le atenderemos. Atentamente, " +
    tallerNombre +
    "."
  );
}

/** Enlace wa.me al teléfono del propietario con el mensaje precargado, o null si no hay teléfono válido. */
export function buildRecordatorioWhatsAppUrl(
  item: Pick<JacVehiculoItem, "propietario" | "modelo" | "placa" | "proximo" | "telefono">,
  tallerNombre: string
): string | null {
  if (!item.telefono) return null;
  const digits = item.telefono.replace(/\D/g, "");
  if (digits.length < 7) return null;
  let phone = digits;
  if (phone.startsWith("00")) phone = phone.slice(2);
  else if (phone.startsWith("0")) phone = "58" + phone.slice(1);
  else if (phone.length === 10 && phone.startsWith("4")) phone = "58" + phone;
  const text = encodeURIComponent(buildRecordatorioMensaje(item, tallerNombre));
  return "https://wa.me/" + phone + "?text=" + text;
}

/**
 * Datos de demostración para la vista previa de marca (/preview-marca).
 * Tomados de seed-demo.sql; no incluyen historial inventado.
 */
export function buildJacVehiculosDemoData(now: Date = new Date("2026-12-22T10:00:00-04:00")): JacVehiculosData {
  const day = (offset: number, time = "10:00") => {
    const d = new Date(now.getTime() + offset * 86_400_000);
    return toCaracasDateKey(d) + "T" + time + ":00-04:00";
  };
  const dateOnly = (offset: number) => toCaracasDateKey(new Date(now.getTime() + offset * 86_400_000));

  const defs: Array<{
    placa: string;
    modelo: string;
    anio: number;
    color: string;
    cli: string;
    tel: string;
    km: number;
    reg: number;
    owner?: boolean;
  }> = [
    { placa: "AA90T01", modelo: "Tepuy Pro", anio: 2026, color: "Blanco", cli: "Carlos Méndez", tel: "04141234567", km: 42150, reg: -20, owner: true },
    { placa: "AA90A02", modelo: "Arena Pro", anio: 2025, color: "Gris plata", cli: "Carlos Méndez", tel: "04141234567", km: 28500, reg: -40, owner: true },
    { placa: "AB10G03", modelo: "GX7", anio: 2025, color: "Negro", cli: "María López", tel: "04145551234", km: 31200, reg: -90 },
    { placa: "AB11N04", modelo: "Nevado Pro", anio: 2026, color: "Blanco", cli: "Pedro Rivas", tel: "04146662345", km: 18400, reg: -80 },
    { placa: "AB12S05", modelo: "Savanna", anio: 2024, color: "Azul", cli: "Ana Contreras", tel: "04147773456", km: 45600, reg: -70 },
    { placa: "AB13A06", modelo: "Aventura Pro", anio: 2025, color: "Rojo", cli: "Ricardo Blanco", tel: "04148884567", km: 22100, reg: -60 },
    { placa: "AB14V07", modelo: "La Venezolana Pro", anio: 2026, color: "Blanco", cli: "Sofía Díaz", tel: "04149995678", km: 15800, reg: -50 },
    { placa: "AB15S08", modelo: "Arena Sport", anio: 2025, color: "Gris", cli: "Miguel Torres", tel: "04241116789", km: 27300, reg: -45 },
    { placa: "AB16T09", modelo: "Tepuy Pro", anio: 2026, color: "Negro", cli: "Elena Rivas", tel: "04242227890", km: 9100, reg: -30 },
    { placa: "AB17N10", modelo: "Nevado", anio: 2024, color: "Plata", cli: "José Herrera", tel: "04243338901", km: 33800, reg: -25 },
    { placa: "AB18A11", modelo: "Aventura", anio: 2025, color: "Verde", cli: "Carla Núñez", tel: "04244449012", km: 19450, reg: -18 },
    { placa: "AB19G12", modelo: "GX7", anio: 2024, color: "Blanco", cli: "Daniel Palacios", tel: "04245550123", km: 40200, reg: -12 },
  ];

  const vehiculos: JacVehiculoRow[] = defs.map((d, i) => ({
    id: "demo-veh-" + String(i + 1),
    placa: d.placa,
    nombre_cliente: d.cli,
    telefono_cliente: d.tel,
    modelo: d.modelo,
    marca: null,
    color: d.color,
    anio: d.anio,
    kilometraje_ultimo: d.km,
    serial_carroceria: null,
    serial_motor: null,
    codigo_reclamo: null,
    user_id: d.owner ? "demo-owner" : null,
    recepcion_inicial: null,
    ultima_orden_recepcion_id: null,
    created_at: day(d.reg, "09:00"),
  }));
  const idOf = (placa: string) => vehiculos.find((v) => v.placa === placa)!.id;

  const svc = (
    n: number,
    placa: string,
    offset: number,
    time: string,
    km: number,
    descripcion: string,
    costo: number,
    detalle: Record<string, unknown> | null = null
  ): JacVehiculoServicioRow => ({
    id: "demo-svc-" + String(n),
    created_at: day(offset, time),
    placa,
    vehiculo_id: idOf(placa),
    kilometraje: km,
    descripcion,
    costo,
    detalle_revision: detalle,
  });

  const servicios: JacVehiculoServicioRow[] = [
    svc(1, "AA90T01", -380, "10:00", 24800, "Sustitución de batería 12 V", 180),
    svc(2, "AA90T01", -240, "11:30", 31200, "Cambio de fluidos (frenos y refrigerante)", 95),
    svc(3, "AA90T01", -150, "09:15", 35800, "Cambio de aceite y filtro 5W-30", 85),
    svc(4, "AA90T01", -120, "14:00", 37200, "Rotación de neumáticos", 40),
    svc(5, "AA90T01", -120, "15:10", 37200, "Alineación y balanceo", 70),
    svc(6, "AA90T01", -55, "10:40", 39800, "Revisión general y diagnóstico de batería", 60, {
      voltaje_bateria: 12.0,
      categorias: {
        aceite: { estado: "bien", notas: "Nivel y color correctos" },
        neumaticos: { estado: "atencion", notas: "Rotación recomendada en los próximos 2.000 km" },
        bateria: { estado: "critico", notas: "12,0 V — programar sustitución" },
        general: { estado: "atencion" },
      },
    }),
    svc(7, "AA90A02", -300, "09:00", 14200, "Cambio de aceite y filtro", 80),
    svc(8, "AA90A02", -210, "11:00", 18600, "Inspección de batería", 25),
    svc(9, "AA90A02", -140, "13:20", 21400, "Rotación de neumáticos y revisión de fluidos", 55),
    svc(10, "AA90A02", -140, "14:00", 21400, "Alineación", 65),
    svc(11, "AA90A02", -70, "10:15", 24100, "Cambio de aceite 5W-30 y revisión de frenos", 110, {
      categorias: {
        aceite: { estado: "atencion", notas: "Próximo cambio cercano por kilometraje" },
        neumaticos: { estado: "bien" },
        bateria: { estado: "bien", notas: "12,6 V" },
        general: { estado: "bien" },
      },
    }),
    svc(12, "AB10G03", 0, "08:15", 31200, "Cambio de aceite y filtro", 90),
    svc(13, "AB11N04", 0, "09:40", 18400, "Revisión de frenos", 120),
    svc(14, "AB12S05", 0, "11:05", 45600, "Diagnóstico eléctrico", 75),
    svc(15, "AB13A06", 0, "13:30", 22100, "Alineación y balanceo", 80),
  ];

  const rec = (n: number, placa: string, offset: number, km: number): JacVehiculoRecordatorioRow => ({
    id: "demo-rec-" + String(n),
    vehiculo_id: idOf(placa),
    fecha_programada: dateOnly(offset),
    kilometraje_objetivo: km,
    estado: "pendiente",
  });
  const recordatorios: JacVehiculoRecordatorioRow[] = [
    rec(1, "AB14V07", 0, 17000),
    rec(2, "AB15S08", 0, 28000),
    rec(3, "AB16T09", 0, 10000),
    rec(4, "AA90T01", 2, 45000),
    rec(5, "AB17N10", 4, 35000),
    rec(6, "AB18A11", 6, 21000),
    rec(7, "AB19G12", 10, 42000),
    rec(8, "AA90A02", 14, 33000),
  ];

  return buildJacVehiculosData({
    tallerNombre: "Concesionario JAC Caracas",
    vehiculos,
    servicios,
    recordatorios,
    repuestos: [],
    now,
  });
}
