import { z } from "zod";

const categoriaRepuesto = z
  .enum(["aceite", "filtros", "frenos", "bateria", "fluidos", "neumaticos", "electrico", "general"])
  .optional()
  .or(z.literal(""));

export const createRepuestoSchema = z.object({
  categoria: categoriaRepuesto,
  nombre: z.string().trim().min(1, "Nombre obligatorio").max(120),
  sku: z.string().trim().max(40).optional().or(z.literal("")),
  unidad: z.string().trim().max(20).optional().or(z.literal("")),
  precioVenta: z.coerce.number().nonnegative(),
  stockActual: z.coerce.number().nonnegative().optional(),
  stockMinimo: z.coerce.number().nonnegative().optional(),
});

export type CreateRepuestoInput = z.infer<typeof createRepuestoSchema>;

export const updateRepuestoSchema = createRepuestoSchema.extend({
  id: z.string().uuid("ID de repuesto inválido"),
});

export const entradaStockRepuestoSchema = z.object({
  id: z.string().uuid("ID de repuesto inválido"),
  cantidad: z.coerce.number().positive("La cantidad debe ser mayor a 0").max(100000),
});

export type UpdateRepuestoInput = z.infer<typeof updateRepuestoSchema>;

export const repuestoLineaSchema = z.object({
  repuestoId: z.string().uuid().optional(),
  nombre: z.string().trim().min(1, "Nombre del repuesto obligatorio").max(120),
  cantidad: z.coerce.number().positive("Cantidad debe ser mayor a 0"),
  precioUnitario: z.coerce.number().nonnegative(),
});

export const repuestosLineasSchema = z
  .array(repuestoLineaSchema)
  .max(30, "Máximo 30 líneas por orden");

export type RepuestoLineaParsed = z.infer<typeof repuestoLineaSchema>;

export function parseRepuestosLineasJson(raw: string | null | undefined): RepuestoLineaParsed[] {
  if (!raw?.trim()) return [];
  try {
    const data = JSON.parse(raw);
    const parsed = repuestosLineasSchema.safeParse(data);
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}
