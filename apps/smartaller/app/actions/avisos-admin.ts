"use server";

import { requireMasterVerTodo } from "@/lib/portal/roles";
import { notifyAdminTelegram, getAdminNotifyChatId } from "@/lib/telegram";

export type TelegramPruebaResult = { ok: true } | { ok: false; error: string };

/** Solo master con ver_todo: manda un Telegram de prueba al chat admin. */
export async function enviarTelegramPruebaAction(): Promise<TelegramPruebaResult> {
  const gate = await requireMasterVerTodo();
  if (!gate.ok) return gate;
  if (!getAdminNotifyChatId()) {
    return { ok: false, error: "Falta TELEGRAM_ADMIN_CHAT_ID en las variables de entorno." };
  }
  const sent = await notifyAdminTelegram(
    "✅ Prueba SmartTaller: los avisos de nuevos registros y pagos están activos."
  );
  return sent
    ? { ok: true }
    : { ok: false, error: "Telegram no aceptó el mensaje. Revisa TELEGRAM_BOT_TOKEN y el chat." };
}
