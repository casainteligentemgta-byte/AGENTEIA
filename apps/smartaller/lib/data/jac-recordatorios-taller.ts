import { createClient } from "@/lib/supabase/server";
import { isMissingSchemaError } from "@/lib/db/schema-errors";
import type {
  JacRecordatorioRow,
  JacRecordatorioServicioRow,
  JacRecordatorioVehiculoRow,
} from "@/lib/brand/jac-taller-recordatorios";

/**
 * Carga de datos para la pantalla «Recordatorios» del taller (versión JAC).
 * Si una columna todavía no existe (por ejemplo confirmado_at o
 * mantenimiento_id), se reintenta con una selección más pequeña; si la base no
 * responde, se devuelve un resultado vacío marcado como carga fallida.
 */

export type JacRecordatoriosTallerSource = {
  recordatorios: JacRecordatorioRow[];
  vehiculos: JacRecordatorioVehiculoRow[];
  servicios: JacRecordatorioServicioRow[];
  cargaFallida: boolean;
  confirmacionDisponible: boolean;
};

const RECORDATORIO_VARIANTS: { columns: string; confirmacion: boolean }[] = [
  {
    columns:
      "id, vehiculo_id, mantenimiento_id, fecha_programada, kilometraje_objetivo, estado, confirmado_at, created_at",
    confirmacion: true,
  },
  {
    columns:
      "id, vehiculo_id, mantenimiento_id, fecha_programada, kilometraje_objetivo, estado, created_at",
    confirmacion: false,
  },
  {
    columns: "id, vehiculo_id, fecha_programada, kilometraje_objetivo, estado, created_at",
    confirmacion: false,
  },
  {
    columns: "id, vehiculo_id, fecha_programada, kilometraje_objetivo, estado",
    confirmacion: false,
  },
];

const VEHICULO_VARIANTS = [
  "id, placa, nombre_cliente, telefono_cliente, nick, modelo, color, anio, kilometraje_ultimo",
  "id, placa, nombre_cliente, telefono_cliente, modelo, color, anio, kilometraje_ultimo",
  "id, placa, nombre_cliente, telefono_cliente, modelo, kilometraje_ultimo",
  "id, placa, nombre_cliente, telefono_cliente",
];

const SERVICIO_VARIANTS = [
  "id, created_at, placa, vehiculo_id, kilometraje, descripcion",
  "id, created_at, placa, vehiculo_id, kilometraje, descripcion_servicio",
  "id, created_at, placa, vehiculo_id, descripcion",
];

type QueryResult = { data: unknown; error: { message: string } | null };

async function selectWithFallback<T extends { columns: string } | string>(
  variants: T[],
  run: (columns: string) => PromiseLike<QueryResult>,
  label: string
): Promise<{ rows: Record<string, unknown>[]; variant: T } | null> {
  for (const variant of variants) {
    const columns = typeof variant === "string" ? variant : variant.columns;
    const { data, error } = await run(columns);
    if (!error) return { rows: (data ?? []) as Record<string, unknown>[], variant };
    if (!isMissingSchemaError(error.message)) {
      console.error(label + ":", error.message);
      return null;
    }
  }
  console.error(label + ": ninguna variante de columnas disponible");
  return null;
}

export async function getJacRecordatoriosTallerSource(): Promise<JacRecordatoriosTallerSource> {
  const empty: JacRecordatoriosTallerSource = {
    recordatorios: [],
    vehiculos: [],
    servicios: [],
    cargaFallida: true,
    confirmacionDisponible: false,
  };

  try {
    const supabase = createClient();

    const recs = await selectWithFallback(
      RECORDATORIO_VARIANTS,
      (columns) =>
        supabase
          .from("recordatorios")
          .select(columns)
          .order("fecha_programada", { ascending: true }) as unknown as PromiseLike<QueryResult>,
      "getJacRecordatoriosTallerSource recordatorios"
    );
    if (!recs) return empty;

    const vehs = await selectWithFallback(
      VEHICULO_VARIANTS,
      (columns) =>
        supabase.from("vehiculos").select(columns) as unknown as PromiseLike<QueryResult>,
      "getJacRecordatoriosTallerSource vehiculos"
    );

    const svcs = await selectWithFallback(
      SERVICIO_VARIANTS,
      (columns) =>
        supabase
          .from("mantenimientos")
          .select(columns)
          .order("created_at", { ascending: false })
          .limit(3000) as unknown as PromiseLike<QueryResult>,
      "getJacRecordatoriosTallerSource mantenimientos"
    );

    const recordatorios: JacRecordatorioRow[] = recs.rows.map((row) => ({
      id: String(row.id),
      vehiculo_id: String(row.vehiculo_id ?? ""),
      mantenimiento_id: (row.mantenimiento_id as string | null | undefined) ?? null,
      fecha_programada: String(row.fecha_programada ?? ""),
      kilometraje_objetivo: row.kilometraje_objetivo != null ? Number(row.kilometraje_objetivo) : null,
      estado: (row.estado as string | null) ?? null,
      confirmado_at: (row.confirmado_at as string | null | undefined) ?? null,
      created_at: (row.created_at as string | null | undefined) ?? null,
    }));

    const vehiculos: JacRecordatorioVehiculoRow[] = (vehs?.rows ?? []).map((row) => ({
      id: String(row.id),
      placa: (row.placa as string | null) ?? null,
      nombre_cliente: (row.nombre_cliente as string | null) ?? null,
      telefono_cliente: (row.telefono_cliente as string | null) ?? null,
      nick: (row.nick as string | null | undefined) ?? null,
      modelo: (row.modelo as string | null | undefined) ?? null,
      color: (row.color as string | null | undefined) ?? null,
      anio: row.anio != null ? Number(row.anio) : null,
      kilometraje_ultimo: row.kilometraje_ultimo != null ? Number(row.kilometraje_ultimo) : null,
    }));

    const servicios: JacRecordatorioServicioRow[] = (svcs?.rows ?? []).map((row) => ({
      id: String(row.id),
      created_at: String(row.created_at ?? ""),
      placa: (row.placa as string | null) ?? null,
      vehiculo_id: (row.vehiculo_id as string | null) ?? null,
      kilometraje: row.kilometraje != null ? Number(row.kilometraje) : null,
      descripcion:
        (row.descripcion as string | null | undefined) ??
        (row.descripcion_servicio as string | null | undefined) ??
        null,
    }));

    return {
      recordatorios,
      vehiculos,
      servicios,
      cargaFallida: false,
      confirmacionDisponible: recs.variant.confirmacion,
    };
  } catch (err) {
    console.error(
      "getJacRecordatoriosTallerSource:",
      err instanceof Error ? err.message : err
    );
    return empty;
  }
}
