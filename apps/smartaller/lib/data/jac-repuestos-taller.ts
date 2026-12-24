import { createClient } from "@/lib/supabase/server";
import { isMissingSchemaError } from "@/lib/db/schema-errors";
import type { JacRepuestoRow, JacRepuestoUsoRow } from "@/lib/brand/jac-taller-repuestos";

/**
 * Carga de datos para la pantalla «Repuestos» del taller (versión JAC).
 * Si la columna categoria todavía no existe (migración pendiente), se consulta
 * sin ella. Si la base no responde, se devuelve un resultado vacío marcado como
 * carga fallida para que la pantalla no se caiga.
 */

export type JacRepuestosTallerSource = {
  repuestos: JacRepuestoRow[];
  usos: JacRepuestoUsoRow[];
  categoriasDisponibles: boolean;
  usoDisponible: boolean;
  cargaFallida: boolean;
};

const BASE_COLUMNS =
  "id, taller_id, nombre, sku, unidad, precio_venta, stock_actual, stock_minimo, activo, created_at";

type Row = Record<string, unknown>;

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function getJacRepuestosTallerSource(): Promise<JacRepuestosTallerSource> {
  const empty: JacRepuestosTallerSource = {
    repuestos: [],
    usos: [],
    categoriasDisponibles: false,
    usoDisponible: false,
    cargaFallida: true,
  };

  try {
    const supabase = createClient();

    let categoriasDisponibles = true;
    let rows: Row[] = [];
    const withCategoria = await supabase
      .from("repuestos")
      .select(BASE_COLUMNS + ", categoria")
      .eq("activo", true)
      .order("nombre");

    if (withCategoria.error) {
      if (!isMissingSchemaError(withCategoria.error.message)) {
        console.error("getJacRepuestosTallerSource repuestos:", withCategoria.error.message);
        return empty;
      }
      categoriasDisponibles = false;
      const without = await supabase
        .from("repuestos")
        .select(BASE_COLUMNS)
        .eq("activo", true)
        .order("nombre");
      if (without.error) {
        console.error("getJacRepuestosTallerSource repuestos:", without.error.message);
        return empty;
      }
      rows = (without.data ?? []) as unknown as Row[];
    } else {
      rows = (withCategoria.data ?? []) as unknown as Row[];
    }

    const repuestos: JacRepuestoRow[] = rows.map((row) => ({
      id: String(row.id),
      nombre: String(row.nombre ?? ""),
      sku: (row.sku as string | null) ?? null,
      unidad: (row.unidad as string | null) ?? null,
      precio_venta: row.precio_venta != null ? Number(row.precio_venta) : 0,
      stock_actual: row.stock_actual != null ? Number(row.stock_actual) : 0,
      stock_minimo: row.stock_minimo != null ? Number(row.stock_minimo) : 0,
      categoria: categoriasDisponibles ? ((row.categoria as string | null) ?? null) : null,
      activo: (row.activo as boolean | null) ?? true,
      created_at: (row.created_at as string | null) ?? null,
    }));

    let usos: JacRepuestoUsoRow[] = [];
    let usoDisponible = true;
    const ids = repuestos.map((r) => r.id);
    if (ids.length > 0) {
      try {
        const { data, error } = await supabase
          .from("mantenimiento_repuestos")
          .select(
            "id, repuesto_id, cantidad, created_at, mantenimiento_id, mantenimientos(id, created_at, descripcion, descripcion_servicio, placa, vehiculo_id, nombre_cliente, vehiculos(placa, modelo, nombre_cliente))"
          )
          .in("repuesto_id", ids)
          .limit(5000);
        if (error) {
          usoDisponible = false;
          console.error("getJacRepuestosTallerSource usos:", error.message);
        } else {
          usos = ((data ?? []) as unknown as Row[]).map((row) => {
            const mant = one(row.mantenimientos as Row | Row[] | null);
            const veh = mant ? one(mant.vehiculos as Row | Row[] | null) : null;
            return {
              id: String(row.id),
              repuesto_id: (row.repuesto_id as string | null) ?? null,
              cantidad: row.cantidad != null ? Number(row.cantidad) : 0,
              created_at: (row.created_at as string | null) ?? null,
              mantenimiento_id: String(row.mantenimiento_id ?? ""),
              mantenimiento_created_at: (mant?.created_at as string | null) ?? null,
              descripcion:
                ((mant?.descripcion as string | null) ?? null) ||
                ((mant?.descripcion_servicio as string | null) ?? null),
              placa: (mant?.placa as string | null) ?? null,
              vehiculo_id: (mant?.vehiculo_id as string | null) ?? null,
              nombre_cliente: (mant?.nombre_cliente as string | null) ?? null,
              modelo: (veh?.modelo as string | null) ?? null,
              vehiculo_placa: (veh?.placa as string | null) ?? null,
              vehiculo_nombre_cliente: (veh?.nombre_cliente as string | null) ?? null,
            };
          });
        }
      } catch (err) {
        usoDisponible = false;
        console.error("getJacRepuestosTallerSource usos:", err instanceof Error ? err.message : err);
      }
    }

    return { repuestos, usos, categoriasDisponibles, usoDisponible, cargaFallida: false };
  } catch (err) {
    console.error("getJacRepuestosTallerSource:", err instanceof Error ? err.message : err);
    return empty;
  }
}
