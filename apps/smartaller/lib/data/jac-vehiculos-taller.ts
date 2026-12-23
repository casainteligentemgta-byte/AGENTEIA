import { createClient } from "@/lib/supabase/server";
import { isMissingSchemaError } from "@/lib/db/schema-errors";
import type {
  JacVehiculoRecordatorioRow,
  JacVehiculoRepuestoRow,
  JacVehiculoRow,
  JacVehiculoServicioRow,
} from "@/lib/brand/jac-taller-vehiculos";

/**
 * Carga de datos para la pantalla «Vehículos» del taller (versión JAC).
 * Si una columna o relación todavía no existe, se reintenta con una selección
 * más pequeña; si la base no responde, se devuelve un resultado vacío marcado
 * como carga fallida para que la pantalla no se caiga.
 */

export type JacVehiculosTallerSource = {
  vehiculos: JacVehiculoRow[];
  servicios: JacVehiculoServicioRow[];
  recordatorios: JacVehiculoRecordatorioRow[];
  repuestos: JacVehiculoRepuestoRow[];
  cargaFallida: boolean;
};

const VEHICULO_VARIANTS = [
  "id, placa, nombre_cliente, telefono_cliente, nick, marca, modelo, color, anio, kilometraje_ultimo, serial_carroceria, serial_motor, codigo_reclamo, user_id, recepcion_inicial, ultima_orden_recepcion_id, created_at",
  "id, placa, nombre_cliente, telefono_cliente, nick, marca, modelo, color, anio, kilometraje_ultimo, serial_carroceria, serial_motor, user_id, created_at",
  "id, placa, nombre_cliente, telefono_cliente, nick, marca, modelo, color, kilometraje_ultimo, serial_carroceria, serial_motor, created_at",
  "id, placa, nombre_cliente, telefono_cliente, nick, marca, modelo, kilometraje_ultimo, created_at",
  "id, placa, nombre_cliente, telefono_cliente, modelo, kilometraje_ultimo, created_at",
];

const SERVICIO_VARIANTS = [
  "id, created_at, placa, vehiculo_id, kilometraje, descripcion, costo, detalle_revision",
  "id, created_at, placa, vehiculo_id, kilometraje, descripcion_servicio, costo",
  "id, created_at, placa, vehiculo_id, costo, descripcion",
];

type QueryResult = { data: unknown; error: { message: string } | null };

async function selectWithFallback(
  variants: string[],
  run: (columns: string) => PromiseLike<QueryResult>,
  label: string
): Promise<Record<string, unknown>[] | null> {
  for (const columns of variants) {
    const { data, error } = await run(columns);
    if (!error) return (data ?? []) as Record<string, unknown>[];
    if (!isMissingSchemaError(error.message)) {
      console.error(label + ":", error.message);
      return null;
    }
  }
  console.error(label + ": ninguna variante de columnas disponible");
  return null;
}

export async function getJacVehiculosTallerSource(): Promise<JacVehiculosTallerSource> {
  const empty: JacVehiculosTallerSource = {
    vehiculos: [],
    servicios: [],
    recordatorios: [],
    repuestos: [],
    cargaFallida: true,
  };

  try {
    const supabase = createClient();

    const vehiculos = await selectWithFallback(
      VEHICULO_VARIANTS,
      (columns) =>
        supabase
          .from("vehiculos")
          .select(columns)
          .order("created_at", { ascending: false }) as unknown as PromiseLike<QueryResult>,
      "getJacVehiculosTallerSource vehiculos"
    );
    if (!vehiculos) return empty;

    const servicios = await selectWithFallback(
      SERVICIO_VARIANTS,
      (columns) =>
        supabase
          .from("mantenimientos")
          .select(columns)
          .order("created_at", { ascending: false })
          .limit(2000) as unknown as PromiseLike<QueryResult>,
      "getJacVehiculosTallerSource mantenimientos"
    );

    const recordatorios = await selectWithFallback(
      ["id, vehiculo_id, fecha_programada, kilometraje_objetivo, estado"],
      (columns) =>
        supabase
          .from("recordatorios")
          .select(columns)
          .order("fecha_programada", { ascending: true }) as unknown as PromiseLike<QueryResult>,
      "getJacVehiculosTallerSource recordatorios"
    );

    const servicioRows: JacVehiculoServicioRow[] = (servicios ?? []).map((row) => ({
      id: String(row.id),
      created_at: String(row.created_at ?? ""),
      placa: (row.placa as string | null) ?? null,
      vehiculo_id: (row.vehiculo_id as string | null) ?? null,
      kilometraje: (row.kilometraje as number | null) ?? null,
      descripcion:
        (row.descripcion as string | null) ??
        (row.descripcion_servicio as string | null) ??
        null,
      costo: row.costo != null ? Number(row.costo) : null,
      detalle_revision: (row.detalle_revision as Record<string, unknown> | null) ?? null,
    }));

    let repuestos: JacVehiculoRepuestoRow[] = [];
    const ids = servicioRows.map((s) => s.id);
    if (ids.length > 0) {
      try {
        const { data, error } = await supabase
          .from("mantenimiento_repuestos")
          .select("id, mantenimiento_id, nombre, cantidad, subtotal")
          .in("mantenimiento_id", ids);
        if (!error) {
          repuestos = ((data ?? []) as Record<string, unknown>[]).map((row) => ({
            id: String(row.id),
            mantenimiento_id: String(row.mantenimiento_id),
            nombre: String(row.nombre ?? "Repuesto"),
            cantidad: Number(row.cantidad ?? 1),
            subtotal: Number(row.subtotal ?? 0),
          }));
        }
      } catch {
        repuestos = [];
      }
    }

    return {
      vehiculos: vehiculos as unknown as JacVehiculoRow[],
      servicios: servicioRows,
      recordatorios: ((recordatorios ?? []) as unknown as JacVehiculoRecordatorioRow[]),
      repuestos,
      cargaFallida: false,
    };
  } catch (err) {
    console.error(
      "getJacVehiculosTallerSource:",
      err instanceof Error ? err.message : err
    );
    return empty;
  }
}
