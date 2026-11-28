"use server";

import {
  avisarNuevoRegistro,
  esCorreoValido,
  isOrigenRegistro,
} from "@/lib/avisos/admin";

/**
 * Avisa al admin (Telegram + in-app) de un registro recién hecho.
 * Se llama justo después de supabase.auth.signUp. Soft-fail: nunca bloquea el alta.
 * Solo avisa si el correo corresponde a una cuenta creada hace menos de 20 min
 * y no se ha avisado antes (la validación vive en la función SQL).
 */
export async function avisarNuevoRegistroAction(input: {
  email: string;
  origen: string;
}): Promise<{ success: boolean }> {
  const email = (input?.email ?? "").trim().toLowerCase();
  if (!esCorreoValido(email) || !isOrigenRegistro(input?.origen)) {
    return { success: false };
  }
  const res = await avisarNuevoRegistro(email, input.origen);
  return { success: res.avisado };
}
