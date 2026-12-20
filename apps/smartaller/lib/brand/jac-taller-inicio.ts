import type { Mantenimiento, Recordatorio, Vehiculo } from "@/lib/data/dashboard";

export const JAC_WORKSHOP_TZ = "America/Caracas";

export type JacWorkshopServiceItem = {
  id: string;
  vehiculoId: string | null;
  modelo: string;
  dueno: string;
  placa: string;
  servicio: string;
  horaCorta: string;
  periodo: string;
  horaCompleta: string;
  fechaCorta: string;
  dateKey: string;
  createdAt: string;
  chip: "bahia" | "anterior";
};

export type JacWorkshopAppointmentItem = {
  id: string;
  vehiculoId: string;
  modelo: string;
  dueno: string;
  placa: string;
  servicio: string;
  fechaKey: string;
  fechaCorta: string;
  esHoy: boolean;
  kilometrajeObjetivo: number | null;
  confirmadoAt: string | null;
  chip: "esperando" | "confirmada" | "porConfirmar";
};

export type JacWorkshopHomeData = {
  tallerNombre: string;
  fechaLarga: string;
  todayKey: string;
  totalVehiculos: number;
  totalCitasPendientes: number;
  serviciosHoy: JacWorkshopServiceItem[];
  enEspera: JacWorkshopAppointmentItem[];
  confirmadas: JacWorkshopAppointmentItem[];
  porConfirmar: JacWorkshopAppointmentItem[];
  serviciosAnteriores: JacWorkshopServiceItem[];
};

const WEEKDAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;
const WEEKDAYS_LONG = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;
const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;
const MONTHS_LONG = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

/**
 * Normaliza el nombre del taller para la versión JAC:
 * elimina la palabra "JAC" del texto visible (la marca va solo en el logotipo).
 * Ej.: "Concesionario JAC Caracas" -> "Concesionario Caracas".
 */
export function formatJacTallerNombre(nombre?: string | null): string {
  const raw = (nombre ?? "").trim();
  if (!raw) return "Concesionario";
  const cleaned = raw
    .replace(/\bjac\b/gi, "")
    .replace(/\s*[-·–—]\s*$/, "")
    .replace(/^\s*[-·–—]\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || "Concesionario";
}

/**
 * Resuelve el nombre del modelo para mostrar en filas y tarjetas sin repetir "JAC".
 */
export function formatJacModeloDisplay(
  modelo?: string | null,
  nick?: string | null
): string {
  const candidate = (modelo ?? "").trim() || (nick ?? "").trim();
  if (!candidate) return "Vehículo";
  const withoutBrand = candidate
    .replace(/^\s*jac\b[\s-]*/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!withoutBrand || /^jac$/i.test(withoutBrand)) return "Vehículo";
  return withoutBrand;
}

/**
 * Devuelve "YYYY-MM-DD" en zona America/Caracas para un Date o timestamp ISO,
 * o preserva directamente una fecha sin hora ("YYYY-MM-DD") sin desplazarla por UTC.
 */
export function toCaracasDateKey(input: Date | string): string {
  if (typeof input === "string") {
    const dateOnly = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) {
      return dateOnly[1] + "-" + dateOnly[2] + "-" + dateOnly[3];
    }
  }
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "1970-01-01";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAC_WORKSHOP_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return year + "-" + month + "-" + day;
}

function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return { year: 1970, month: 1, day: 1 };
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function diffCalendarDays(dateKeyA: string, dateKeyB: string): number {
  const a = parseDateKey(dateKeyA);
  const b = parseDateKey(dateKeyB);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msA - msB) / 86_400_000);
}

export function formatCaracasLongDate(now: Date = new Date()): string {
  const key = toCaracasDateKey(now);
  const { year, month, day } = parseDateKey(key);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAYS_LONG[utc.getUTCDay()];
  const monthName = MONTHS_LONG[month - 1] ?? "";
  return weekday + ", " + day + " de " + monthName + " de " + year;
}

export function formatShortDayMonth(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey);
  const monthShort = MONTHS_SHORT[month - 1] ?? "";
  return day + " " + monthShort;
}

export function formatShortWeekdayDayMonth(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const wd = WEEKDAYS_SHORT[utc.getUTCDay()];
  const monthShort = MONTHS_SHORT[month - 1] ?? "";
  return wd + " " + day + " " + monthShort;
}

export function formatCaracasShortTime(iso: string): {
  horaCorta: string;
  periodo: string;
  horaCompleta: string;
} {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { horaCorta: "—", periodo: "", horaCompleta: "—" };
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: JAC_WORKSHOP_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === "hour")?.value ?? "12";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const dayPeriodRaw = (parts.find((p) => p.type === "dayPeriod")?.value ?? "AM").toUpperCase();
  const periodo = dayPeriodRaw === "PM" ? "p. m." : "a. m.";
  const horaCorta = hour + ":" + minute;
  return {
    horaCorta,
    periodo,
    horaCompleta: horaCorta + " " + periodo,
  };
}

export function formatKmVe(km?: number | null): string | null {
  if (km == null || !Number.isFinite(km)) return null;
  const formatted = Math.round(km)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return formatted + " km";
}

export function buildJacWorkshopHomeData(params: {
  tallerNombre?: string | null;
  vehiculos: Vehiculo[];
  mantenimientos: Mantenimiento[];
  recordatorios: Recordatorio[];
  now?: Date;
}): JacWorkshopHomeData {
  const now = params.now ?? new Date();
  const todayKey = toCaracasDateKey(now);

  const byId = new Map<string, Vehiculo>();
  const byPlaca = new Map<string, Vehiculo>();
  for (const v of params.vehiculos) {
    byId.set(v.id, v);
    const key = v.placa?.trim().toUpperCase();
    if (key) byPlaca.set(key, v);
  }

  const serviciosHoy: JacWorkshopServiceItem[] = [];
  const serviciosAnteriores: JacWorkshopServiceItem[] = [];

  for (const m of params.mantenimientos) {
    const placa = m.placa?.trim() || "Sin placa";
    const vehiculo = byPlaca.get(placa.toUpperCase()) ?? null;
    const dateKey = toCaracasDateKey(m.created_at);
    const time = formatCaracasShortTime(m.created_at);
    const isToday = dateKey === todayKey;

    const item: JacWorkshopServiceItem = {
      id: m.id,
      vehiculoId: vehiculo?.id ?? null,
      modelo: formatJacModeloDisplay(vehiculo?.modelo, vehiculo?.nick),
      dueno: m.nombre_cliente?.trim() || vehiculo?.nombre_cliente?.trim() || "Cliente",
      placa,
      servicio:
        m.descripcion?.trim() ||
        m.descripcion_servicio?.trim() ||
        "Mantenimiento general",
      horaCorta: time.horaCorta,
      periodo: time.periodo,
      horaCompleta: time.horaCompleta,
      fechaCorta: formatShortDayMonth(dateKey),
      dateKey,
      createdAt: m.created_at,
      chip: isToday ? "bahia" : "anterior",
    };

    if (isToday) {
      serviciosHoy.push(item);
    } else if (dateKey < todayKey) {
      serviciosAnteriores.push(item);
    }
  }

  // Hoy en orden cronológico (más temprano primero)
  serviciosHoy.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  // Anteriores del más reciente al más antiguo
  serviciosAnteriores.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pendientes = params.recordatorios.filter((r) => r.estado === "pendiente");
  const enEspera: JacWorkshopAppointmentItem[] = [];
  const confirmadas: JacWorkshopAppointmentItem[] = [];
  const porConfirmar: JacWorkshopAppointmentItem[] = [];

  for (const r of pendientes) {
    const placaRaw = r.vehiculos?.placa?.trim() || "";
    const vehiculo =
      byId.get(r.vehiculo_id) ??
      (placaRaw ? byPlaca.get(placaRaw.toUpperCase()) : undefined) ??
      null;
    const placa = placaRaw || vehiculo?.placa?.trim() || "Sin placa";
    const dueno =
      r.vehiculos?.nombre_cliente?.trim() ||
      vehiculo?.nombre_cliente?.trim() ||
      "Cliente";
    const fechaKey = toCaracasDateKey(r.fecha_programada);
    const diff = diffCalendarDays(fechaKey, todayKey);
    const esHoy = diff === 0;
    const confirmadoAt = r.confirmado_at ?? null;

    let chip: JacWorkshopAppointmentItem["chip"];
    if (diff <= 0) {
      chip = "esperando";
    } else if (confirmadoAt != null || diff <= 7) {
      chip = "confirmada";
    } else {
      chip = "porConfirmar";
    }

    const item: JacWorkshopAppointmentItem = {
      id: r.id,
      vehiculoId: r.vehiculo_id,
      modelo: formatJacModeloDisplay(vehiculo?.modelo, vehiculo?.nick),
      dueno,
      placa,
      servicio: "Cita de servicio",
      fechaKey,
      fechaCorta: esHoy ? "Hoy" : formatShortWeekdayDayMonth(fechaKey),
      esHoy,
      kilometrajeObjetivo: r.kilometraje_objetivo ?? null,
      confirmadoAt,
      chip,
    };

    if (chip === "esperando") {
      enEspera.push(item);
    } else if (chip === "confirmada") {
      confirmadas.push(item);
    } else {
      porConfirmar.push(item);
    }
  }

  const byDateAsc = (a: JacWorkshopAppointmentItem, b: JacWorkshopAppointmentItem) =>
    a.fechaKey.localeCompare(b.fechaKey) || a.placa.localeCompare(b.placa);
  enEspera.sort(byDateAsc);
  confirmadas.sort(byDateAsc);
  porConfirmar.sort(byDateAsc);

  return {
    tallerNombre: formatJacTallerNombre(params.tallerNombre),
    fechaLarga: formatCaracasLongDate(now),
    todayKey,
    totalVehiculos: params.vehiculos.length,
    totalCitasPendientes: pendientes.length,
    serviciosHoy,
    enEspera,
    confirmadas,
    porConfirmar,
    serviciosAnteriores,
  };
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesWorkshopSearch(
  item: { modelo: string; dueno: string; placa: string; servicio?: string },
  query: string
): boolean {
  const needle = normalizeSearch(query);
  if (!needle) return true;
  const haystack = normalizeSearch(
    item.modelo + " " + item.dueno + " " + item.placa + " " + (item.servicio ?? "")
  );
  return haystack.includes(needle);
}

/**
 * Datos de demostración alineados con seed-demo.sql para /preview-marca.
 */
export function buildJacWorkshopDemoData(): JacWorkshopHomeData {
  const now = new Date("2026-12-19T14:00:00-04:00");
  const vehiculos: Vehiculo[] = [
    { id: "v1", placa: "AB10G03", nombre_cliente: "María López", telefono_cliente: null, kilometraje_ultimo: 18400, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "GX7", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v2", placa: "AB11N04", nombre_cliente: "Pedro Rivas", telefono_cliente: null, kilometraje_ultimo: 24200, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Nevado Pro", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v3", placa: "AB12S05", nombre_cliente: "Ana Contreras", telefono_cliente: null, kilometraje_ultimo: 31100, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Savanna", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v4", placa: "AB13A06", nombre_cliente: "Ricardo Blanco", telefono_cliente: null, kilometraje_ultimo: 14500, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Aventura Pro", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v5", placa: "AB14V07", nombre_cliente: "Sofía Díaz", telefono_cliente: null, kilometraje_ultimo: 15800, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "La Venezolana Pro", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v6", placa: "AB15S08", nombre_cliente: "Miguel Torres", telefono_cliente: null, kilometraje_ultimo: 27300, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Arena Sport", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v7", placa: "AB16T09", nombre_cliente: "Elena Rivas", telefono_cliente: null, kilometraje_ultimo: 9100, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Tepuy Pro", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v8", placa: "AA90T01", nombre_cliente: "Carlos Méndez", telefono_cliente: null, kilometraje_ultimo: 42150, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Tepuy Pro", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v9", placa: "AB17N10", nombre_cliente: "José Herrera", telefono_cliente: null, kilometraje_ultimo: 33000, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Nevado", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v10", placa: "AB18A11", nombre_cliente: "Carla Núñez", telefono_cliente: null, kilometraje_ultimo: 19200, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Aventura", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v11", placa: "AB19G12", nombre_cliente: "Daniel Palacios", telefono_cliente: null, kilometraje_ultimo: 40500, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "GX7", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
    { id: "v12", placa: "AA90A02", nombre_cliente: "Carlos Méndez", telefono_cliente: null, kilometraje_ultimo: 31800, horas_motor_ultimo: null, tipo_vehiculo: "auto", nick: null, marca: "JAC", modelo: "Arena Pro", unidad_odometro: "km", created_at: "2026-08-01T12:00:00Z" },
  ];

  const mantenimientos: Mantenimiento[] = [
    { id: "m1", created_at: "2026-12-19T08:15:00-04:00", placa: "AB10G03", kilometraje: 18400, descripcion: "Cambio de aceite y filtro", costo: 95, nombre_cliente: "María López" },
    { id: "m2", created_at: "2026-12-19T09:40:00-04:00", placa: "AB11N04", kilometraje: 24200, descripcion: "Revisión de frenos", costo: 140, nombre_cliente: "Pedro Rivas" },
    { id: "m3", created_at: "2026-12-19T11:05:00-04:00", placa: "AB12S05", kilometraje: 31100, descripcion: "Diagnóstico eléctrico", costo: 85, nombre_cliente: "Ana Contreras" },
    { id: "m4", created_at: "2026-12-19T13:30:00-04:00", placa: "AB13A06", kilometraje: 14500, descripcion: "Alineación y balanceo", costo: 70, nombre_cliente: "Ricardo Blanco" },
    { id: "m5", created_at: "2026-10-25T10:00:00-04:00", placa: "AA90T01", kilometraje: 42150, descripcion: "Revisión general y diagnóstico de batería", costo: 160, nombre_cliente: "Carlos Méndez" },
    { id: "m6", created_at: "2026-10-10T11:00:00-04:00", placa: "AA90A02", kilometraje: 31800, descripcion: "Cambio de aceite 5W-30 y revisión de frenos", costo: 130, nombre_cliente: "Carlos Méndez" },
    { id: "m7", created_at: "2026-08-21T14:00:00-04:00", placa: "AA90T01", kilometraje: 38900, descripcion: "Alineación y balanceo", costo: 65, nombre_cliente: "Carlos Méndez" },
    { id: "m8", created_at: "2026-08-21T09:00:00-04:00", placa: "AA90T01", kilometraje: 38900, descripcion: "Rotación de neumáticos", costo: 40, nombre_cliente: "Carlos Méndez" },
  ];

  const recordatorios: Recordatorio[] = [
    { id: "r1", fecha_programada: "2026-12-19", kilometraje_objetivo: 17000, estado: "pendiente", vehiculo_id: "v5", confirmado_at: null, vehiculos: { placa: "AB14V07", nombre_cliente: "Sofía Díaz" } },
    { id: "r2", fecha_programada: "2026-12-19", kilometraje_objetivo: 28000, estado: "pendiente", vehiculo_id: "v6", confirmado_at: null, vehiculos: { placa: "AB15S08", nombre_cliente: "Miguel Torres" } },
    { id: "r3", fecha_programada: "2026-12-19", kilometraje_objetivo: 10000, estado: "pendiente", vehiculo_id: "v7", confirmado_at: null, vehiculos: { placa: "AB16T09", nombre_cliente: "Elena Rivas" } },
    { id: "r4", fecha_programada: "2026-12-21", kilometraje_objetivo: 45000, estado: "pendiente", vehiculo_id: "v8", confirmado_at: null, vehiculos: { placa: "AA90T01", nombre_cliente: "Carlos Méndez" } },
    { id: "r5", fecha_programada: "2026-12-23", kilometraje_objetivo: 35000, estado: "pendiente", vehiculo_id: "v9", confirmado_at: null, vehiculos: { placa: "AB17N10", nombre_cliente: "José Herrera" } },
    { id: "r6", fecha_programada: "2026-12-25", kilometraje_objetivo: 21000, estado: "pendiente", vehiculo_id: "v10", confirmado_at: null, vehiculos: { placa: "AB18A11", nombre_cliente: "Carla Núñez" } },
    { id: "r7", fecha_programada: "2026-12-29", kilometraje_objetivo: 42000, estado: "pendiente", vehiculo_id: "v11", confirmado_at: null, vehiculos: { placa: "AB19G12", nombre_cliente: "Daniel Palacios" } },
    { id: "r8", fecha_programada: "2027-01-02", kilometraje_objetivo: 33000, estado: "pendiente", vehiculo_id: "v12", confirmado_at: null, vehiculos: { placa: "AA90A02", nombre_cliente: "Carlos Méndez" } },
  ];

  return buildJacWorkshopHomeData({
    tallerNombre: "Concesionario JAC Caracas",
    vehiculos,
    mantenimientos,
    recordatorios,
    now,
  });
}
