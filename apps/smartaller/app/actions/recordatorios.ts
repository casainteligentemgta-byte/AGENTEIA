"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import { ensureTallerForUser } from "@/lib/taller";
import { z } from "zod";
import { recordatorioEstadoSchema } from "@/lib/validations/vehiculo";

const confirmarRecordatorioSchema = z.object({
  recordatorioId: z.string().uuid("ID de recordatorio inválido"),
});

export async function updateRecordatorioEstadoAction(input: {
  recordatorioId: string;
  estado: "completado" | "cancelado" | "pendiente";
}): Promise<{ ok: boolean; error?: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "No autenticado" };

  const parsed = recordatorioEstadoSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? "Datos inválidos" };
  }

  const { taller } = await ensureTallerForUser(user.id);
  if (!taller) return { ok: false, error: "No se encontró tu taller" };

  const supabase = createAdminClient();

  const { data: recordatorio } = await supabase
    .from("recordatorios")
    .select("id, vehiculo_id, vehiculos(taller_id)")
    .eq("id", parsed.data.recordatorioId)
    .maybeSingle();

  if (!recordatorio) return { ok: false, error: "Recordatorio no encontrado" };

  const vehiculo = Array.isArray(recordatorio.vehiculos)
    ? recordatorio.vehiculos[0]
    : recordatorio.vehiculos;

  if (!vehiculo || vehiculo.taller_id !== taller.id) {
    return { ok: false, error: "No autorizado" };
  }

  const { error } = await supabase
    .from("recordatorios")
    .update({ estado: parsed.data.estado })
    .eq("id", parsed.data.recordatorioId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/recordatorios");
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/vehiculos/${recordatorio.vehiculo_id}`);
  return { ok: true };
}

export async function confirmarRecordatorioAction(input: {
  recordatorioId: string;
}): Promise<{ ok: boolean; confirmedAt?: string; error?: string; schemaMissing?: boolean }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "No autenticado" };

  const parsed = confirmarRecordatorioSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? "Datos inválidos" };
  }

  const { taller } = await ensureTallerForUser(user.id);
  if (!taller) return { ok: false, error: "No se encontró su taller" };

  const supabase = createAdminClient();

  const { data: recordatorio } = await supabase
    .from("recordatorios")
    .select("id, vehiculo_id, estado, vehiculos(taller_id)")
    .eq("id", parsed.data.recordatorioId)
    .maybeSingle();

  if (!recordatorio) return { ok: false, error: "Cita no encontrada" };

  const vehiculo = Array.isArray(recordatorio.vehiculos)
    ? recordatorio.vehiculos[0]
    : recordatorio.vehiculos;

  if (!vehiculo || vehiculo.taller_id !== taller.id) {
    return { ok: false, error: "No autorizado" };
  }

  const confirmedAt = new Date().toISOString();
  const { error } = await supabase
    .from("recordatorios")
    .update({ confirmado_at: confirmedAt })
    .eq("id", parsed.data.recordatorioId);

  if (error) {
    const missingColumn =
      error.code === "42703" ||
      error.code === "PGRST204" ||
      /confirmado_at/i.test(error.message ?? "");
    if (missingColumn) {
      return {
        ok: false,
        schemaMissing: true,
        error:
          "Por ahora no es posible guardar la confirmación de esta cita. Inténtelo más tarde; si el inconveniente continúa, comuníquese con el administrador.",
      };
    }
    return {
      ok: false,
      error:
        "No se pudo guardar la confirmación de la cita. Inténtelo nuevamente en unos momentos.",
    };
  }

  revalidatePath("/dashboard/recordatorios");
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/vehiculos/${recordatorio.vehiculo_id}`);
  return { ok: true, confirmedAt };
}
