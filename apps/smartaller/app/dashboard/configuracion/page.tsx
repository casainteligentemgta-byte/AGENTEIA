import { getUser } from "@/lib/supabase/server";
import { ensureTallerForUser } from "@/lib/taller";
import { getAppBaseUrl } from "@/lib/format";
import { ConfigForm } from "@/components/dashboard/config-form";
import { getBrand } from "@/lib/brand";
import { JacWorkshopConfiguracion } from "@/components/jac/jac-workshop-configuracion";
import { buildJacConfiguracionData } from "@/lib/brand/jac-taller-configuracion";

export const dynamic = "force-dynamic";

export default async function ConfiguracionPage() {
  const user = await getUser();

  if (!user) {
    return (
      <div className="p-8 text-zinc-500">
        Inicia sesión para ver la configuración de tu taller.
      </div>
    );
  }

  const { taller, error } = await ensureTallerForUser(user.id);

  if (!taller) {
    if (getBrand().id === "jac") {
      return (
        <div className="min-h-screen bg-[#f3f4f8] p-4 text-[#1c1c22] sm:p-8">
          <h1 className="text-[26px] font-extrabold tracking-[-0.03em] sm:text-[30px]">Configuración</h1>
          <div className="mt-6 max-w-2xl rounded-[20px] bg-white p-6 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
            <h2 className="font-bold text-[#c8141c]">No se pudo cargar la configuración de su taller</h2>
            <p className="mt-2 text-sm text-[#5b5b66]">
              Intente recargar la página en unos minutos. Si el problema continúa, comuníquese con el administrador.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="p-4 sm:p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Configuración</h1>
          <p className="mt-1 text-zinc-500">Administra tu taller y vincula Telegram</p>
        </div>
        <div className="glass rounded-2xl border border-red-900/50 p-6">
          <h2 className="font-semibold text-red-300">No se pudo crear tu taller</h2>
          <p className="mt-2 text-sm text-zinc-400">
            {error ?? "Error desconocido. Revisa Supabase y las variables de entorno."}
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-zinc-500">
            {error?.includes("SERVICE_ROLE") || error?.includes("ByteString") ? (
              <>
                <li>
                  Vercel → Settings → Environment Variables →{" "}
                  <code className="text-zinc-300">SUPABASE_SERVICE_ROLE_KEY</code>
                </li>
                <li>Supabase → Settings → API → copia <strong>service_role</strong> (secret)</li>
                <li>Debe empezar por <code className="text-zinc-300">eyJ</code>, sin viñetas • ni espacios</li>
                <li>Guarda y haz Redeploy en Vercel</li>
              </>
            ) : error?.includes("telegram_chat_id") ? (
              <>
                <li>
                  En Supabase → SQL Editor, ejecuta:
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs text-zinc-300">
                    alter table public.talleres{"\n"}
                    {"  "}alter column telegram_chat_id drop not null;
                  </pre>
                </li>
                <li>Recarga esta página — deberías ver tu código de vinculación</li>
                <li>Luego envía <code className="text-zinc-300">/vincular TU_CODIGO</code> al bot de Telegram</li>
              </>
            ) : (
              <>
                <li>Ejecuta la migración multi-taller en Supabase → SQL Editor</li>
                <li>Verifica que exista la tabla <code className="text-zinc-300">talleres</code></li>
                <li>Confirma <code className="text-zinc-300">SUPABASE_SERVICE_ROLE_KEY</code> en Vercel</li>
              </>
            )}
          </ul>
        </div>
      </div>
    );
  }

  if (getBrand().id === "jac") {
    const data = buildJacConfiguracionData({
      nombre: taller.nombre,
      tipoIndustria: taller.tipo_industria ?? null,
      telegramChatId: taller.telegram_chat_id,
      codigoVinculo: taller.codigo_vinculo,
      panelUrl: getAppBaseUrl() + "/presidencia/" + taller.id,
    });
    return <JacWorkshopConfiguracion data={data} />;
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Configuración</h1>
        <p className="mt-1 text-zinc-500">Administra tu taller y vincula Telegram</p>
      </div>
      <ConfigForm taller={taller} kioskUrl={`${getAppBaseUrl()}/presidencia/${taller.id}`} />
    </div>
  );
}
