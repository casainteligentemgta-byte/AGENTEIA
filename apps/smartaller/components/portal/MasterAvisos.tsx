import Link from "next/link";
import { marcarNotificacionLeidaAction } from "@/app/actions/pagos";
import { getNotificacionesUsuario } from "@/lib/data/notificaciones";
import { TelegramPruebaButton } from "@/components/portal/TelegramPruebaButton";

/** Avisos in-app del master: registros nuevos y reportes de pago. */
export async function MasterAvisos() {
  const avisos = await getNotificacionesUsuario(10);

  return (
    <section className="mb-8 rounded-2xl border border-sky-900/40 bg-sky-950/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-sky-200">
          Avisos ({avisos.length})
        </h2>
        <TelegramPruebaButton />
      </div>
      {avisos.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-400">
          Sin avisos nuevos. Aquí verás los registros nuevos y los reportes de pago.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {avisos.map((n) => (
            <li
              key={n.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-sky-500/25 bg-sky-950/30 px-4 py-3 text-sm text-sky-100"
            >
              <div className="min-w-0">
                <p className="font-medium">{n.titulo}</p>
                <p className="mt-0.5 break-words text-sky-100/80">{n.cuerpo}</p>
                <p className="mt-0.5 text-xs text-sky-100/50">
                  {new Date(n.created_at).toLocaleString("es-VE", {
                    timeZone: "America/Caracas",
                  })}
                </p>
                {n.enlace && n.enlace.startsWith("/") ? (
                  <Link href={n.enlace} className="mt-1 inline-block text-xs underline">
                    Abrir
                  </Link>
                ) : null}
              </div>
              <form
                action={async () => {
                  "use server";
                  await marcarNotificacionLeidaAction(n.id);
                }}
              >
                <button type="submit" className="text-xs text-sky-200/80 underline">
                  Ocultar
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
