import { getModuleInterval } from "@/lib/brand";
import { stripJacBrand } from "@/lib/brand/jac-citas";
import type { MantenimientoHistorial, RecordatorioUsuario } from "@/lib/data/vehicle-history";
import { PALABRAS_MODULO } from "@/lib/vehicles/module-keywords";
import { isRecepcionMantenimiento } from "@/lib/vehicles/recepcion-historial";
import type {
  ModuloMantenimiento,
  ModuloMantenimientoId,
  UnidadOdometro,
  VehiculoUsuario,
} from "@/lib/vehicles/types";
import type { EstadoCategoriaValue } from "@/lib/vehicles/vehicle-health";

const MESES_CORTOS = [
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

export type JacModuleVisualTheme = {
  bg: string;
  fg: string;
  bar: string;
};

export const JAC_DETAIL_MODULE_THEME: Record<string, JacModuleVisualTheme> = {
  aceite: { bg: "#fff3d8", fg: "#c48412", bar: "#c48412" },
  balanceo: { bg: "#eee8fe", fg: "#5b3fd6", bar: "#5b3fd6" },
  rotacion: { bg: "#e8eefe", fg: "#3b5bdb", bar: "#3b5bdb" },
  alineacion: { bg: "#eee8fe", fg: "#5b3fd6", bar: "#5b3fd6" },
  bateria: { bg: "#e6f6ec", fg: "#1f8a4c", bar: "#1f8a4c" },
  fluidos: { bg: "#e5f5f6", fg: "#0e7c86", bar: "#0e7c86" },
  neumaticos: { bg: "#e8eefe", fg: "#3b5bdb", bar: "#3b5bdb" },
  frenos: { bg: "#fde8ea", fg: "#c8141c", bar: "#c8141c" },
  general: { bg: "#eceef3", fg: "#5b5b66", bar: "#5b5b66" },
};

export function getJacDetailModuleTheme(id: string): JacModuleVisualTheme {
  return JAC_DETAIL_MODULE_THEME[id] ?? JAC_DETAIL_MODULE_THEME.general;
}

export const JAC_DETAIL_STATUS_META: Record<
  EstadoCategoriaValue,
  { label: string; pillBg: string; pillFg: string; dotColor: string }
> = {
  bien: {
    label: "En orden",
    pillBg: "#e6f6ec",
    pillFg: "#2f7d4a",
    dotColor: "#2f7d4a",
  },
  atencion: {
    label: "Próximo",
    pillBg: "#e8eefe",
    pillFg: "#3b5bdb",
    dotColor: "#3b5bdb",
  },
  critico: {
    label: "Requiere atención",
    pillBg: "#fff1e6",
    pillFg: "#b4530f",
    dotColor: "#c45a12",
  },
};

export function formatJacNumber(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}${digits}`;
}

export function formatJacOdometer(
  value: number | null | undefined,
  unit: UnidadOdometro = "km"
): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const formatted = formatJacNumber(value);
  return unit === "horas" ? `${formatted} h` : `${formatted} km`;
}

export function formatJacFechaCorta(iso: string | null | undefined): string {
  if (!iso) return "";
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const monthIndex = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    if (monthIndex >= 0 && monthIndex < 12 && day >= 1 && day <= 31) {
      return `${day} de ${MESES_CORTOS[monthIndex]} de ${year}`;
    }
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} de ${MESES_CORTOS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

export function formatJacCentroNombre(nombre: string | null | undefined): string {
  const cleaned = stripJacBrand(nombre);
  return cleaned || "Sin registrar";
}

export function formatJacModeloTitulo(
  vehiculo: Pick<VehiculoUsuario, "modelo" | "nick" | "placa">
): string {
  const modelo = stripJacBrand(vehiculo.modelo);
  if (modelo) return modelo;
  const nick = vehiculo.nick?.trim();
  if (nick) return nick;
  return vehiculo.placa;
}

export function formatJacFichaSubtitulo(
  vehiculo: Pick<VehiculoUsuario, "nick" | "color" | "anio">
): string {
  const parts: string[] = [];
  const nick = vehiculo.nick?.trim();
  if (nick) parts.push(`Alias: ${nick}`);
  const color = vehiculo.color?.trim();
  if (color) parts.push(color);
  if (vehiculo.anio != null && Number.isFinite(vehiculo.anio)) {
    parts.push(String(vehiculo.anio));
  }
  return parts.join(" · ");
}

export function formatJacVisitasTexto(totalVisitas: number): string {
  return totalVisitas === 1 ? "1 visita" : `${totalVisitas} visitas`;
}

export function formatJacEventosTexto(totalEventos: number): string {
  return totalEventos === 1 ? "1 evento" : `${totalEventos} eventos`;
}

export function formatJacRecordatoriosTexto(count: number): string {
  return count === 1
    ? "1 recordatorio requiere atención"
    : `${count} recordatorios requieren atención`;
}

export function buscarUltimoServicioModuloJac(
  moduloId: ModuloMantenimientoId | string,
  historial: MantenimientoHistorial[]
): MantenimientoHistorial | null {
  const palabras = PALABRAS_MODULO[moduloId] ?? [moduloId];
  for (const m of historial) {
    if (m.esRecepcion || isRecepcionMantenimiento(m)) continue;
    const texto = (m.descripcion ?? "").toLowerCase();
    if (palabras.some((p) => texto.includes(p))) return m;
  }
  return null;
}

export function calcularProgresoModuloJac(
  ultimoKm: number | null,
  actualKm: number | null,
  moduleId: string
): number {
  if (ultimoKm == null || actualKm == null) return 0;
  const diff = actualKm - ultimoKm;
  const intervalKm = getModuleInterval(moduleId).km || 1;
  return Math.min(100, Math.max(0, Math.round((diff / intervalKm) * 100)));
}

export type JacModuleCardData = {
  id: ModuloMantenimientoId;
  label: string;
  pendiente: boolean;
  disponibleDesdeVisita?: number;
  ultimoKm: number | null;
  ultimoFecha: string | null;
  proximoKm: number | null;
  proximoFecha: string | null;
  progreso: number;
  tieneUltimo: boolean;
  theme: JacModuleVisualTheme;
};

export function buildJacModuleCardData(
  modulo: ModuloMantenimiento,
  label: string,
  visitasRegistradas: number,
  historialSinRecepcion: MantenimientoHistorial[],
  kmActual: number | null,
  proximoRecordatorio: RecordatorioUsuario | null
): JacModuleCardData {
  const pendiente =
    modulo.disponibleDesdeVisita != null &&
    visitasRegistradas < modulo.disponibleDesdeVisita;
  const ultimo = buscarUltimoServicioModuloJac(modulo.id, historialSinRecepcion);
  const proximoKm =
    proximoRecordatorio?.kilometraje_objetivo ??
    (ultimo?.kilometraje != null
      ? ultimo.kilometraje + getModuleInterval(modulo.id).km
      : null);
  const proximoFecha = proximoRecordatorio?.fecha_programada ?? null;
  const progreso = calcularProgresoModuloJac(
    ultimo?.kilometraje ?? null,
    kmActual,
    modulo.id
  );

  return {
    id: modulo.id,
    label,
    pendiente,
    disponibleDesdeVisita: modulo.disponibleDesdeVisita,
    ultimoKm: ultimo?.kilometraje ?? null,
    ultimoFecha: ultimo?.created_at ?? null,
    proximoKm,
    proximoFecha,
    progreso,
    tieneUltimo: ultimo != null,
    theme: getJacDetailModuleTheme(modulo.id),
  };
}
