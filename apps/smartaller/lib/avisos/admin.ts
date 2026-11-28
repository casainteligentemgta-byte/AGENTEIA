import { createAdminClient } from "@/lib/supabase/admin";
import { notifyAdminTelegram } from "@/lib/telegram";
import { getAppBaseUrl } from "@/lib/app-url";
import { getBrand } from "@/lib/brand";

export const ORIGENES_REGISTRO = [
  "smarttaller_taller",
  "smarttaller_dueno",
  "smartimport",
  "jac",
  "google",
  "email",
] as const;
export type OrigenRegistro = (typeof ORIGENES_REGISTRO)[number];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isOrigenRegistro(value: unknown): value is OrigenRegistro {
  return typeof value === "string" && (ORIGENES_REGISTRO as readonly string[]).includes(value);
}

export function esCorreoValido(email: string): boolean {
  return EMAIL_RE.test(email) && email.length <= 254;
}

/** Texto del Telegram de registro nuevo. */
export function textoTelegramRegistro(params: {
  email: string;
  etiqueta: string;
  baseUrl: string;
  botLabel: string;
  cuando: string;
}): string {
  return [
    "🆕 Nuevo registro",
    `📦 ${params.etiqueta}`,
    `📧 ${params.email}`,
    `🔗 ${params.baseUrl}/portales/master`,
    `🤖 ${params.botLabel}`,
    `🕒 ${params.cuando}`,
  ].join("\n");
}

/**
 * Avisa al admin de un registro nuevo: in-app (a cada master) + Telegram.
 * Soft-fail: nunca lanza ni bloquea el alta. Ignora cuentas demo y duplicados.
 */
export async function avisarNuevoRegistro(
  emailRaw: string,
  origen: OrigenRegistro
): Promise<{ avisado: boolean; motivo?: string }> {
  const email = (emailRaw ?? "").trim().toLowerCase();
  if (!esCorreoValido(email)) return { avisado: false, motivo: "email_invalido" };

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("avisar_registro_nuevo", {
      p_email: email,
      p_origen: origen,
    });
    if (error) {
      console.error("[avisos] avisar_registro_nuevo:", error.message);
      return { avisado: false, motivo: "rpc_error" };
    }
    const res = (data ?? {}) as { nuevo?: boolean; motivo?: string; etiqueta?: string };
    if (!res.nuevo) return { avisado: false, motivo: res.motivo };

    await notifyAdminTelegram(
      textoTelegramRegistro({
        email,
        etiqueta: res.etiqueta ?? "Registro",
        baseUrl: getAppBaseUrl(),
        botLabel: getBrand().copy.telegram.botLabel,
        cuando: new Date().toISOString(),
      })
    );
    return { avisado: true };
  } catch (err) {
    console.error("[avisos] avisarNuevoRegistro falló:", err);
    return { avisado: false, motivo: "error" };
  }
}

/** Crea un aviso in-app para cada master (ver_todo). Soft-fail. */
export async function notificarMasters(params: {
  titulo: string;
  cuerpo: string;
  enlace?: string;
  tipo?: string;
}): Promise<number> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("portal_accesos")
      .select("user_id, roles, ver_todo, aislado_at")
      .eq("ver_todo", true)
      .contains("roles", ["master"]);
    if (error) {
      console.error("[avisos] masters:", error.message);
      return 0;
    }
    const masters = (data ?? []).filter((m) => !m.aislado_at);
    if (masters.length === 0) return 0;
    const { error: insError } = await admin.from("notificaciones_usuario").insert(
      masters.map((m) => ({
        user_id: m.user_id,
        tipo: params.tipo ?? "aviso_admin",
        titulo: params.titulo,
        cuerpo: params.cuerpo,
        enlace: params.enlace ?? null,
      }))
    );
    if (insError) {
      console.error("[avisos] insertar notificaciones:", insError.message);
      return 0;
    }
    return masters.length;
  } catch (err) {
    console.error("[avisos] notificarMasters falló:", err);
    return 0;
  }
}
