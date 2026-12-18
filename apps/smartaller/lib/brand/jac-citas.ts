import type { JacServiceId } from "@/lib/brand/jac-theme";
import type { CategoriaVehiculoId } from "@/lib/schemas/categoria-vehiculo";
import type { CategoriaSaludResumen } from "@/lib/vehicles/vehicle-health";

export type JacCitaEstado = "confirmada" | "por_confirmar";

export type JacServicioSugerido = {
  categoriaId: JacServiceId;
  titulo: string;
  subtitulo: string;
};

export type JacCategoriaChip = {
  id: JacServiceId;
  label: string;
};

export type JacCitaItem = {
  id: string;
  vehiculoId: string;
  vehiculoNombre: string;
  placa: string;
  color: string | null;
  fechaKey: string;
  kilometrajeObjetivo: number | null;
  tallerNombre: string | null;
  estado: JacCitaEstado;
  servicioSugerido: JacServicioSugerido | null;
  categoriasSugeridas: JacCategoriaChip[];
  recomendacion: string | null;
};

export type JacHistorialItem = {
  id: string;
  vehiculoId: string;
  vehiculoNombre: string;
  placa: string;
  fechaIso: string;
  descripcion: string;
  kilometraje: number | null;
  costo: number | null;
  iconoId: JacServiceId;
};

export type CalendarCell = {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
};

const WEEKDAYS_SHORT = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"] as const;
const WEEKDAYS_LONG = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
] as const;
const MONTHS_SHORT_UPPER = [
  "ENE",
  "FEB",
  "MAR",
  "ABR",
  "MAY",
  "JUN",
  "JUL",
  "AGO",
  "SEP",
  "OCT",
  "NOV",
  "DIC",
] as const;
const MONTHS_SHORT_LOWER = [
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

const MONTHS_TITLE = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

const CATEGORY_CHIP_LABELS: Record<JacServiceId, string> = {
  aceite: "Aceite",
  neumaticos: "Neumáticos",
  cauchos: "Neumáticos",
  frenos: "Frenos",
  bateria: "Batería",
  alineacion: "Alineación",
  fluidos: "Fluidos",
  general: "Revisión general",
};

const CATEGORY_SUGGESTED_SERVICE: Record<
  Exclude<JacServiceId, "cauchos">,
  { titulo: string; subtitulo: string; frase: string }
> = {
  bateria: {
    titulo: "Sustitución de batería",
    subtitulo: "Sugerida por su última revisión de batería",
    frase: "la sustitución de la batería",
  },
  neumaticos: {
    titulo: "Rotación de neumáticos",
    subtitulo: "Sugerida por su última revisión de neumáticos",
    frase: "la rotación de neumáticos",
  },
  frenos: {
    titulo: "Revisión de frenos",
    subtitulo: "Sugerida por su última inspección de frenos",
    frase: "la revisión de frenos",
  },
  aceite: {
    titulo: "Cambio de aceite y filtro",
    subtitulo: "Sugerido por su último servicio de aceite",
    frase: "el cambio de aceite y filtro",
  },
  alineacion: {
    titulo: "Alineación y balanceo",
    subtitulo: "Sugerida por su última revisión",
    frase: "la alineación y el balanceo",
  },
  fluidos: {
    titulo: "Revisión de fluidos",
    subtitulo: "Sugerida por su última inspección de fluidos",
    frase: "la revisión de fluidos",
  },
  general: {
    titulo: "Revisión general",
    subtitulo: "Sugerida según el historial de su vehículo",
    frase: "una revisión general",
  },
};

const ATTENTION_PRIORITY: Exclude<JacServiceId, "cauchos">[] = [
  "bateria",
  "frenos",
  "neumaticos",
  "aceite",
  "alineacion",
  "fluidos",
  "general",
];

/**
 * Extrae la fecha calendario YYYY-MM-DD directamente del texto ISO para evitar
 * corrimientos de un día al convertir fechas sin hora (00:00:00Z) a America/Caracas.
 */
export function extractIsoDateKey(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDateKeyParts(dateKey: string): {
  year: number;
  monthIndex: number;
  day: number;
} | null {
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

export function todayCaracasKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Caracas",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function hourInCaracas(now = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hourCycle: "h23",
    timeZone: "America/Caracas",
  }).format(now);
  return Number.parseInt(hour, 10);
}

export function diffCalendarDays(targetKey: string, fromKey: string): number {
  const a = parseDateKeyParts(targetKey);
  const b = parseDateKeyParts(fromKey);
  if (!a || !b) return 0;
  const msA = Date.UTC(a.year, a.monthIndex, a.day, 12, 0, 0);
  const msB = Date.UTC(b.year, b.monthIndex, b.day, 12, 0, 0);
  return Math.round((msA - msB) / 86_400_000);
}

export function deriveCitaEstado(dateKey: string, todayKey: string): JacCitaEstado {
  const diff = diffCalendarDays(dateKey, todayKey);
  return diff <= 7 ? "confirmada" : "por_confirmar";
}

export function formatCitaDateBadge(dateKey: string): {
  weekday: string;
  day: string;
  month: string;
} {
  const parts = parseDateKeyParts(dateKey);
  if (!parts) return { weekday: "—", day: "—", month: "—" };
  const utc = new Date(Date.UTC(parts.year, parts.monthIndex, parts.day, 12, 0, 0));
  return {
    weekday: WEEKDAYS_SHORT[utc.getUTCDay()] ?? "—",
    day: String(parts.day),
    month: MONTHS_SHORT_UPPER[parts.monthIndex] ?? "—",
  };
}

export function formatCitaDateLong(dateKey: string): string {
  const parts = parseDateKeyParts(dateKey);
  if (!parts) return "";
  const utc = new Date(Date.UTC(parts.year, parts.monthIndex, parts.day, 12, 0, 0));
  const weekday = WEEKDAYS_LONG[utc.getUTCDay()] ?? "";
  const month = MONTHS_LONG[parts.monthIndex] ?? "";
  return `${weekday} ${parts.day} de ${month}`;
}

export function formatHistoryDate(iso: string): string {
  const dateKey = extractIsoDateKey(iso);
  if (!dateKey) return "—";
  const parts = parseDateKeyParts(dateKey);
  if (!parts) return "—";
  return `${parts.day} ${MONTHS_SHORT_LOWER[parts.monthIndex] ?? ""} ${parts.year}`;
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${MONTHS_TITLE[monthIndex] ?? ""} ${year}`;
}

function toDateKey(year: number, monthIndex: number, day: number): string {
  const d = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/**
 * Construye una cuadrícula mensual iniciando en lunes (7 columnas).
 */
export function buildCalendarMonth(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0, 12, 0, 0)).getUTCDate();
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7;
  const totalCells = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - mondayOffset + 1;
    const d = new Date(Date.UTC(year, monthIndex, dayNum, 12, 0, 0));
    cells.push({
      dateKey: toDateKey(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
      day: d.getUTCDate(),
      inCurrentMonth: dayNum >= 1 && dayNum <= daysInMonth,
    });
  }
  return cells;
}

/**
 * Elimina menciones redundantes a «JAC» en textos visibles (la marca solo va en el logo).
 */
export function stripJacBrand(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/\bJAC\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s*[-·]\s*|\s*[-·]\s*$/g, "")
    .trim();
}

export function inferJacServiceIconId(
  descripcion: string | null | undefined,
  categorias: CategoriaVehiculoId[] = []
): JacServiceId {
  const text = (descripcion ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

  if (/^revision\s+general\b/.test(text)) return "general";
  if (/alineac|balanceo/.test(text)) return "alineacion";
  if (/aceite|filtro\s+de\s+aceite|5w-?30|10w-?40/.test(text)) return "aceite";
  if (/freno|pastilla|disco\s+de\s+freno|balata/.test(text)) return "frenos";
  if (/neumatic|caucho|rotacion|llanta/.test(text)) return "neumaticos";
  if (/fluido|refrigerante|coolant|anticongelante|liquido\s+de\s+freno/.test(text)) {
    return "fluidos";
  }
  if (/bateria|acumulador|alternador/.test(text)) return "bateria";

  if (categorias.includes("aceite")) return "aceite";
  if (categorias.includes("neumaticos")) return "neumaticos";
  if (categorias.includes("bateria")) return "bateria";
  return "general";
}

function normalizeServiceId(id: string): Exclude<JacServiceId, "cauchos"> {
  if (id === "cauchos") return "neumaticos";
  if (id in CATEGORY_SUGGESTED_SERVICE) {
    return id as Exclude<JacServiceId, "cauchos">;
  }
  return "general";
}

function joinSpanishList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

export function deriveCitaRecommendation(categorias: CategoriaSaludResumen[]): {
  servicioSugerido: JacServicioSugerido | null;
  categoriasSugeridas: JacCategoriaChip[];
  recomendacion: string | null;
} {
  const flagged = categorias.filter(
    (c) => c.estado === "critico" || c.estado === "atencion"
  );
  if (flagged.length === 0) {
    return { servicioSugerido: null, categoriasSugeridas: [], recomendacion: null };
  }

  const sorted = [...flagged].sort((a, b) => {
    if (a.estado !== b.estado) {
      return a.estado === "critico" ? -1 : 1;
    }
    const idxA = ATTENTION_PRIORITY.indexOf(normalizeServiceId(a.id));
    const idxB = ATTENTION_PRIORITY.indexOf(normalizeServiceId(b.id));
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  const uniqueIds: Exclude<JacServiceId, "cauchos">[] = [];
  for (const item of sorted) {
    const norm = normalizeServiceId(item.id);
    if (!uniqueIds.includes(norm)) uniqueIds.push(norm);
  }

  const primaryId = uniqueIds[0] ?? "general";
  const primarySpec = CATEGORY_SUGGESTED_SERVICE[primaryId];

  const chips: JacCategoriaChip[] = uniqueIds.slice(0, 3).map((id) => ({
    id,
    label: CATEGORY_CHIP_LABELS[id],
  }));

  const phrases = uniqueIds
    .slice(0, 3)
    .map((id) => CATEGORY_SUGGESTED_SERVICE[id].frase);

  return {
    servicioSugerido: {
      categoriaId: primaryId,
      titulo: primarySpec.titulo,
      subtitulo: primarySpec.subtitulo,
    },
    categoriasSugeridas: chips,
    recomendacion: `Le recomendamos incluir ${joinSpanishList(phrases)} en esta visita.`,
  };
}

export function formatKmVe(km: number): string {
  return `${km.toLocaleString("es-VE")} km`;
}
