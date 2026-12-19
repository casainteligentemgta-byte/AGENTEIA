import { createClient } from "@/lib/supabase/server";
import type { VehiculoUsuario } from "@/lib/vehicles/types";

export async function getUserVehiculos(): Promise<VehiculoUsuario[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("vehiculos")
    .select(
      "id, tipo_vehiculo, tipo_activo, serial_alternativo, nick, marca, modelo, color, placa, kilometraje_ultimo, horas_motor_ultimo, horometro_actual, unidad_odometro, taller_id, created_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getUserVehiculos:", error.message);
    return [];
  }

  return (data ?? []) as VehiculoUsuario[];
}

export async function getUserVehiculoById(id: string): Promise<VehiculoUsuario | null> {
  const supac = createClient();
  const {
    data: { user },
  } = await supac.auth.getUser();

  if (!user) return null;

  const { data, error } = await supac
    .from("vehiculos")
    .select(
      "id, tipo_vehiculo, tipo_activo, serial_alternativo, nick, marca, modelo, color, anio, placa, kilometraje_ultimo, horas_motor_ultimo, horometro_actual, unidad_odometro, taller_id, created_at"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!error) {
    return (data ?? null) as VehiculoUsuario | null;
  }

  // Fallback si la columna anio aún no existe en el entorno
  const { data: fallbackData, error: fallbackError } = await supac
    .from("vehiculos")
    .select(
      "id, tipo_vehiculo, tipo_activo, serial_alternativo, nick, marca, modelo, color, placa, kilometraje_ultimo, horas_motor_ultimo, horometro_actual, unidad_odometro, taller_id, created_at"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fallbackError || !fallbackData) return null;
  return fallbackData as VehiculoUsuario;
}
