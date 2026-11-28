"use client";

import { useState, useTransition } from "react";
import { enviarTelegramPruebaAction } from "@/app/actions/avisos-admin";

export function TelegramPruebaButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await enviarTelegramPruebaAction();
            setMsg(
              res.ok
                ? { ok: true, text: "Enviado: revisa tu Telegram." }
                : { ok: false, text: res.error }
            );
          })
        }
        className="rounded-lg border border-sky-700/50 bg-sky-950/40 px-3 py-1.5 text-xs text-sky-100 hover:bg-sky-950/60 disabled:opacity-60"
      >
        {pending ? "Enviando…" : "Enviar Telegram de prueba"}
      </button>
      {msg ? (
        <span className={msg.ok ? "text-xs text-emerald-300" : "text-xs text-red-300"}>
          {msg.text}
        </span>
      ) : null}
    </div>
  );
}
