import type { MantenimientoDetallado, MantenimientoEtapa, Vehiculo } from "@/lib/data/dashboard";
import type { MantenimientoRepuestoLinea } from "@/lib/repuestos/types";
import { parseMediaFromDetalle } from "@/lib/schemas/diagnostico-media";
import {
  formatJacModeloDisplay,
  formatJacTallerNombre,
  formatKmVe,
} from "@/lib/brand/jac-taller-inicio";

export type JacMantenimientoEtapa = MantenimientoEtapa;

export type JacMantenimientoCategoria =
  | "aceite"
  | "frenos"
  | "bateria"
  | "neumaticos"
  | "alineacion"
  | "fluidos"
  | "general";

export type JacMantenimientoRepuesto = {
  id: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
};

export type JacMantenimientoEvidencia = {
  url: string;
  type: "image" | "video";
  caption?: string;
};

export type JacMantenimientoItem = {
  id: string;
  createdAt: string;
  fechaCorta: string;
  horaCorta: string;
  fechaDetalle: string;
  esHoy: boolean;
  vehiculoId: string | null;
  placa: string;
  modelo: string;
  cliente: string;
  telefono: string | null;
  servicio: string;
  notas: string | null;
  categoria: JacMantenimientoCategoria;
  etapa: JacMantenimientoEtapa;
  etapaPersistida: boolean;
  kilometraje: number | null;
  voltajeBateria: number | null;
  costo: number | null;
  repuestos: JacMantenimientoRepuesto[];
  evidencias: JacMantenimientoEvidencia[];
  fotoSrc?: string;
};

export type JacMantenimientosData = {
  tallerNombre: string;
  fechaLarga: string;
  mesActualLabel: string;
  kpis: {
    serviciosHoy: number;
    serviciosMes: number;
    vehiculosAtendidosMes: number;
    importeMes: number;
  };
  items: JacMantenimientoItem[];
};

export type JacMantenimientoFiltros = {
  query?: string;
  etapa?: "todas" | JacMantenimientoEtapa;
  categoria?: "todas" | JacMantenimientoCategoria;
  periodoDias?: 30 | 90 | 365 | "todos";
  now?: Date;
};

export const JAC_ETAPAS_ORDEN: readonly JacMantenimientoEtapa[] = [
  "recibido",
  "en_servicio",
  "listo_entrega",
  "entregado",
] as const;

export const JAC_ETAPA_META: Record<
  JacMantenimientoEtapa,
  {
    label: string;
    shortLabel: string;
    bg: string;
    fg: string;
    nextEtapa: JacMantenimientoEtapa | null;
    nextActionLabel: string | null;
  }
> = {
  recibido: {
    label: "Recibido",
    shortLabel: "Recibido",
    bg: "#fff3d8",
    fg: "#9a5b00",
    nextEtapa: "en_servicio",
    nextActionLabel: "Iniciar servicio",
  },
  en_servicio: {
    label: "En servicio",
    shortLabel: "En servicio",
    bg: "#e6f6ec",
    fg: "#1f8a4c",
    nextEtapa: "listo_entrega",
    nextActionLabel: "Marcar como listo",
  },
  listo_entrega: {
    label: "Listo para entrega",
    shortLabel: "Listo",
    bg: "#e8eefe",
    fg: "#3b5bdb",
    nextEtapa: "entregado",
    nextActionLabel: "Marcar entregado",
  },
  entregado: {
    label: "Entregado",
    shortLabel: "Entregado",
    bg: "#eceef3",
    fg: "#5b5b66",
    nextEtapa: null,
    nextActionLabel: null,
  },
};

export const JAC_CATEGORIA_LABELS: Record<JacMantenimientoCategoria, string> = {
  aceite: "Aceite",
  frenos: "Frenos",
  bateria: "Batería",
  neumaticos: "Neumáticos",
  alineacion: "Alineación",
  fluidos: "Fluidos",
  general: "General",
};

const TZ = "America/Caracas";

function caracasDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatFechaLargaCaracas(date: Date): string {
  const formatted = new Intl.DateTimeFormat("es-VE", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  return capitalize(formatted);
}

export function formatMesAnioCaracas(date: Date): string {
  const formatted = new Intl.DateTimeFormat("es-VE", {
    timeZone: TZ,
    month: "long",
    year: "numeric",
  }).format(date);
  return capitalize(formatted);
}

export function formatUsdVe(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  const rounded = Math.round(amount * 100) / 100;
  const hasDecimals = Math.abs(rounded % 1) > 0.001;
  const formatted = new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(rounded);
  return `$ ${formatted}`;
}

export function formatVoltajeVe(voltaje: number | null | undefined): string {
  if (voltaje == null || !Number.isFinite(voltaje)) return "—";
  const formatted = new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(voltaje);
  return `${formatted} V`;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function inferMantenimientoCategoria(descripcion: string | null): JacMantenimientoCategoria {
  const text = normalizeText(descripcion ?? "");
  if (!text) return "general";
  if (/freno|pastilla|disco|balata/.test(text)) return "frenos";
  if (/aceite|lubric|filtro/.test(text)) return "aceite";
  if (/bater|electr|alternador|arranque|voltaje|diagnostico/.test(text)) return "bateria";
  if (/neumat|caucho|llanta|rotacion/.test(text)) return "neumaticos";
  if (/alineac|balanceo|suspens|amortiguad|tren delantero/.test(text)) return "alineacion";
  if (/fluido|refrigerant|coolant|transmis|hidraul|caja/.test(text)) return "fluidos";
  return "general";
}

export function isValidEtapa(value: unknown): value is JacMantenimientoEtapa {
  return (
    value === "recibido" ||
    value === "en_servicio" ||
    value === "listo_entrega" ||
    value === "entregado"
  );
}

export function inferMantenimientoEtapa(
  etapa: string | null | undefined,
  createdAt: string,
  now: Date = new Date()
): { etapa: JacMantenimientoEtapa; persistida: boolean } {
  if (isValidEtapa(etapa)) {
    return { etapa, persistida: true };
  }
  const d = new Date(createdAt);
  if (!Number.isNaN(d.getTime())) {
    const a = caracasDateParts(d);
    const b = caracasDateParts(now);
    if (a.year === b.year && a.month === b.month && a.day === b.day) {
      return { etapa: "en_servicio", persistida: false };
    }
  }
  return { etapa: "entregado", persistida: false };
}

export function extractVoltajeBateria(
  detalle: Record<string, unknown> | null | undefined
): number | null {
  if (!detalle || typeof detalle !== "object") return null;
  const raw = detalle.voltaje_bateria;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const n = Number(raw.replace(",", "."));
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export function extractNotasDetalle(
  detalle: Record<string, unknown> | null | undefined
): string | null {
  if (!detalle || typeof detalle !== "object") return null;
  const raw = detalle.notas ?? detalle.observaciones;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return null;
}

function normalizePlaca(placa: string | null | undefined): string {
  return (placa ?? "").replace(/\s+/g, "").toUpperCase();
}

export function buildJacMantenimientosData(input: {
  tallerNombre?: string | null;
  mantenimientos: MantenimientoDetallado[];
  vehiculos: Vehiculo[];
  repuestosPorMantenimiento?: Map<string, MantenimientoRepuestoLinea[]>;
  now?: Date;
}): JacMantenimientosData {
  const now = input.now ?? new Date();
  const today = caracasDateParts(now);

  const vehById = new Map<string, Vehiculo>();
  const vehByPlaca = new Map<string, Vehiculo>();
  for (const v of input.vehiculos) {
    vehById.set(v.id, v);
    const p = normalizePlaca(v.placa);
    if (p) vehByPlaca.set(p, v);
  }

  let serviciosHoy = 0;
  let serviciosMes = 0;
  let importeMes = 0;
  const vehiculosMes = new Set<string>();

  const items: JacMantenimientoItem[] = input.mantenimientos.map((m) => {
    const d = new Date(m.created_at);
    const validDate = !Number.isNaN(d.getTime());
    const dp = validDate ? caracasDateParts(d) : null;
    const esHoy =
      dp !== null &&
      dp.year === today.year &&
      dp.month === today.month &&
      dp.day === today.day;
    const esMesActual =
      dp !== null && dp.year === today.year && dp.month === today.month;

    const veh =
      (m.vehiculo_id ? vehById.get(m.vehiculo_id) : undefined) ??
      vehByPlaca.get(normalizePlaca(m.placa));

    const placa = normalizePlaca(m.placa || veh?.placa) || "SIN PLACA";
    const modelo = formatJacModeloDisplay(veh?.modelo, veh?.nick);
    const cliente = (m.nombre_cliente || veh?.nombre_cliente || "Cliente registrado").trim();
    const telefono = m.telefono_cliente || veh?.telefono_cliente || null;
    const servicio = (m.descripcion || m.descripcion_servicio || "Servicio de mantenimiento").trim();
    const categoria = inferMantenimientoCategoria(servicio);
    const { etapa, persistida } = inferMantenimientoEtapa(m.etapa, m.created_at, now);

    const repLines = (input.repuestosPorMantenimiento?.get(m.id) ?? []).map((r) => ({
      id: r.id,
      nombre: r.nombre,
      cantidad: Number(r.cantidad) || 0,
      precioUnitario: Number(r.precio_unitario) || 0,
      subtotal: Number(r.subtotal) || 0,
    }));

    const repTotal = repLines.reduce((acc, r) => acc + r.subtotal, 0);
    const costo =
      m.costo != null && Number.isFinite(Number(m.costo))
        ? Number(m.costo)
        : repTotal > 0
          ? repTotal
          : null;

    if (esHoy) serviciosHoy += 1;
    if (esMesActual) {
      serviciosMes += 1;
      if (costo != null) importeMes += costo;
      vehiculosMes.add(m.vehiculo_id ?? veh?.id ?? placa);
    }

    const horaCorta = validDate
      ? new Intl.DateTimeFormat("es-VE", {
          timeZone: TZ,
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(d)
      : "—";

    const fechaCorta = validDate
      ? esHoy
        ? "Hoy"
        : new Intl.DateTimeFormat("es-VE", {
            timeZone: TZ,
            day: "numeric",
            month: "short",
          }).format(d)
      : "—";

    const fechaDetalle = validDate
      ? esHoy
        ? `Hoy, ${horaCorta}`
        : `${fechaCorta}, ${horaCorta}`
      : "Fecha no disponible";

    const evidencias = parseMediaFromDetalle(m.detalle_revision).map((item) => ({
      url: item.url,
      type: item.type,
      caption: item.caption,
    }));

    return {
      id: m.id,
      createdAt: m.created_at,
      fechaCorta,
      horaCorta,
      fechaDetalle,
      esHoy,
      vehiculoId: m.vehiculo_id ?? veh?.id ?? null,
      placa,
      modelo,
      cliente,
      telefono,
      servicio,
      notas: extractNotasDetalle(m.detalle_revision),
      categoria,
      etapa,
      etapaPersistida: persistida,
      kilometraje: m.kilometraje != null ? Number(m.kilometraje) : null,
      voltajeBateria: extractVoltajeBateria(m.detalle_revision),
      costo,
      repuestos: repLines,
      evidencias,
    };
  });

  return {
    tallerNombre: formatJacTallerNombre(input.tallerNombre),
    fechaLarga: formatFechaLargaCaracas(now),
    mesActualLabel: formatMesAnioCaracas(now),
    kpis: {
      serviciosHoy,
      serviciosMes,
      vehiculosAtendidosMes: vehiculosMes.size,
      importeMes,
    },
    items,
  };
}

export function filterJacMantenimientos(
  items: JacMantenimientoItem[],
  filtros: JacMantenimientoFiltros
): JacMantenimientoItem[] {
  const now = filtros.now ?? new Date();
  const q = normalizeText(filtros.query ?? "");
  const etapa = filtros.etapa ?? "todas";
  const categoria = filtros.categoria ?? "todas";
  const periodo = filtros.periodoDias ?? 90;

  return items.filter((item) => {
    if (etapa !== "todas" && item.etapa !== etapa) return false;
    if (categoria !== "todas" && item.categoria !== categoria) return false;

    if (periodo !== "todos") {
      const d = new Date(item.createdAt);
      if (!Number.isNaN(d.getTime())) {
        const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > periodo) return false;
      }
    }

    if (q) {
      const haystack = normalizeText(
        `${item.placa} ${item.cliente} ${item.modelo} ${item.servicio} ${JAC_CATEGORIA_LABELS[item.categoria]}`
      );
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

function csvCell(value: string | null | undefined): string {
  const safe = (value ?? "").replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

export function buildMantenimientosCsv(items: JacMantenimientoItem[]): string {
  const headers = [
    "Fecha",
    "Hora",
    "Placa",
    "Vehículo",
    "Cliente",
    "Servicio",
    "Categoría",
    "Etapa",
    "Kilometraje",
    "Voltaje de batería",
    "Costo",
  ];
  const rows = items.map((item) => [
    item.fechaCorta,
    item.horaCorta,
    item.placa,
    item.modelo,
    item.cliente,
    item.servicio,
    JAC_CATEGORIA_LABELS[item.categoria],
    JAC_ETAPA_META[item.etapa].label,
    item.kilometraje != null ? formatKmVe(item.kilometraje) : "",
    item.voltajeBateria != null ? formatVoltajeVe(item.voltajeBateria) : "",
    item.costo != null ? formatUsdVe(item.costo) : "",
  ]);
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}

/**
 * Datos de ejemplo SOLO para la vista previa local (/preview-marca).
 * Nunca se muestran en el dashboard real.
 */
export function buildJacMantenimientosDemoData(): JacMantenimientosData {
  const now = new Date("2026-12-20T15:30:00-04:00");
  const demoVehiculos: Vehiculo[] = [
    {
      id: "demo-v-1",
      placa: "AB11N04",
      nombre_cliente: "Pedro Rivas",
      telefono_cliente: "0414 666 2345",
      kilometraje_ultimo: 18400,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: "Nevado Pro",
      marca: "JAC",
      modelo: "Nevado Pro",
      unidad_odometro: "km",
      created_at: "2026-09-01T12:00:00Z",
    },
    {
      id: "demo-v-2",
      placa: "AB12S05",
      nombre_cliente: "Ana Contreras",
      telefono_cliente: "0412 555 8810",
      kilometraje_ultimo: 12800,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: "Savanna",
      marca: "JAC",
      modelo: "Savanna",
      unidad_odometro: "km",
      created_at: "2026-09-02T12:00:00Z",
    },
    {
      id: "demo-v-3",
      placa: "AB10G03",
      nombre_cliente: "María López",
      telefono_cliente: "0424 301 9920",
      kilometraje_ultimo: 24100,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: "GX7",
      marca: "JAC",
      modelo: "GX7",
      unidad_odometro: "km",
      created_at: "2026-09-03T12:00:00Z",
    },
    {
      id: "demo-v-4",
      placa: "AB14V07",
      nombre_cliente: "Sofía Díaz",
      telefono_cliente: "0414 780 1122",
      kilometraje_ultimo: 9500,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: "La Venezolana Pro",
      marca: "JAC",
      modelo: "La Venezolana Pro",
      unidad_odometro: "km",
      created_at: "2026-09-04T12:00:00Z",
    },
    {
      id: "demo-v-5",
      placa: "AB15S08",
      nombre_cliente: "Miguel Torres",
      telefono_cliente: "0412 900 4433",
      kilometraje_ultimo: 31200,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: "Arena Sport",
      marca: "JAC",
      modelo: "Arena Sport",
      unidad_odometro: "km",
      created_at: "2026-09-05T12:00:00Z",
    },
    {
      id: "demo-v-6",
      placa: "AB13A06",
      nombre_cliente: "Carlos Mendoza",
      telefono_cliente: "0414 210 6655",
      kilometraje_ultimo: 15900,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: "Aventura",
      marca: "JAC",
      modelo: "Aventura",
      unidad_odometro: "km",
      created_at: "2026-09-06T12:00:00Z",
    },
  ];

  const demoMants: MantenimientoDetallado[] = [
    {
      id: "00000000-0000-4000-8000-000000000001",
      created_at: "2026-12-20T13:40:00Z",
      placa: "AB11N04",
      kilometraje: 18400,
      descripcion: "Revisión de frenos",
      costo: 120,
      nombre_cliente: "Pedro Rivas",
      vehiculo_id: "demo-v-1",
      etapa: "en_servicio",
      detalle_revision: {
        voltaje_bateria: 12.5,
        notas:
          "Se sustituyeron las pastillas delanteras y se revisó el líquido de frenos. Frenado correcto al finalizar.",
      },
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      created_at: "2026-12-20T15:05:00Z",
      placa: "AB12S05",
      kilometraje: 12800,
      descripcion: "Diagnóstico eléctrico",
      costo: 85,
      nombre_cliente: "Ana Contreras",
      vehiculo_id: "demo-v-2",
      etapa: "en_servicio",
      detalle_revision: {
        voltaje_bateria: 12.3,
        notas: "Revisión de alternador y bornes de batería. Carga estable en ralentí.",
      },
    },
    {
      id: "00000000-0000-4000-8000-000000000003",
      created_at: "2026-12-20T12:15:00Z",
      placa: "AB10G03",
      kilometraje: 24100,
      descripcion: "Cambio de aceite y filtro",
      costo: 95,
      nombre_cliente: "María López",
      vehiculo_id: "demo-v-3",
      etapa: "listo_entrega",
      detalle_revision: {
        voltaje_bateria: 12.6,
        notas: "Aceite sintético 5W-30 y filtro original instalados. Niveles verificados.",
      },
    },
    {
      id: "00000000-0000-4000-8000-000000000004",
      created_at: "2026-12-20T11:30:00Z",
      placa: "AB14V07",
      kilometraje: 9500,
      descripcion: "Mantenimiento preventivo 10.000 km",
      costo: 140,
      nombre_cliente: "Sofía Díaz",
      vehiculo_id: "demo-v-4",
      etapa: "recibido",
      detalle_revision: {
        voltaje_bateria: 12.7,
        notas: "Vehículo recibido en recepción. Pendiente por asignar a bahía.",
      },
    },
    {
      id: "00000000-0000-4000-8000-000000000005",
      created_at: "2026-12-18T14:20:00Z",
      placa: "AB15S08",
      kilometraje: 31200,
      descripcion: "Alineación y balanceo",
      costo: 65,
      nombre_cliente: "Miguel Torres",
      vehiculo_id: "demo-v-5",
      etapa: "entregado",
      detalle_revision: {
        voltaje_bateria: 12.5,
        notas: "Alineación de tren delantero y balanceo de cuatro ruedas completado.",
      },
    },
    {
      id: "00000000-0000-4000-8000-000000000006",
      created_at: "2026-12-14T16:10:00Z",
      placa: "AB13A06",
      kilometraje: 15900,
      descripcion: "Cambio de fluidos y refrigerante",
      costo: 110,
      nombre_cliente: "Carlos Mendoza",
      vehiculo_id: "demo-v-6",
      etapa: "entregado",
      detalle_revision: {
        voltaje_bateria: 12.6,
        notas: "Purga y recarga de sistema de refrigeración. Sin fugas detectadas.",
      },
    },
  ];

  const repMap = new Map<string, MantenimientoRepuestoLinea[]>([
    [
      "00000000-0000-4000-8000-000000000001",
      [
        {
          id: "r1",
          mantenimiento_id: "00000000-0000-4000-8000-000000000001",
          repuesto_id: null,
          nombre: "Pastillas de freno delanteras",
          cantidad: 1,
          precio_unitario: 70,
          subtotal: 70,
          created_at: "2026-12-20T13:40:00Z",
        },
        {
          id: "r2",
          mantenimiento_id: "00000000-0000-4000-8000-000000000001",
          repuesto_id: null,
          nombre: "Líquido de frenos DOT 4",
          cantidad: 1,
          precio_unitario: 15,
          subtotal: 15,
          created_at: "2026-12-20T13:40:00Z",
        },
        {
          id: "r3",
          mantenimiento_id: "00000000-0000-4000-8000-000000000001",
          repuesto_id: null,
          nombre: "Mano de obra",
          cantidad: 1,
          precio_unitario: 35,
          subtotal: 35,
          created_at: "2026-12-20T13:40:00Z",
        },
      ],
    ],
  ]);

  return buildJacMantenimientosData({
    tallerNombre: "Concesionario JAC Caracas",
    mantenimientos: demoMants,
    vehiculos: demoVehiculos,
    repuestosPorMantenimiento: repMap,
    now,
  });
}
