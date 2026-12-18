import Link from "next/link";
import { AppHeader } from "@/components/app/app-header";
import { AppTabs } from "@/components/app/app-tabs";
import { AlertasBanner } from "@/components/app/alertas-banner";
import {
  TimelineCategoriaChips,
  TimelineFiltroCategorias,
} from "@/components/app/timeline-filtro-categorias";
import { JacOwnerCitas } from "@/components/jac/jac-owner-citas";
import { getBrand } from "@/lib/brand";
import {
  deriveCitaEstado,
  deriveCitaRecommendation,
  extractIsoDateKey,
  hourInCaracas,
  inferJacServiceIconId,
  stripJacBrand,
  todayCaracasKey,
  type JacCitaItem,
  type JacHistorialItem,
} from "@/lib/brand/jac-citas";
import { getAlertasUsuario } from "@/lib/data/alertas";
import { getTimelineUsuario } from "@/lib/data/timeline";
import { getUserVehiculos } from "@/lib/data/user-vehicles";
import { getResumenTallerVehiculo } from "@/lib/data/vehicle-history";
import { CATEGORIAS_VEHICULO, type CategoriaVehiculoId } from "@/lib/schemas/categoria-vehiculo";
import { createClient, getUser } from "@/lib/supabase/server";
import { getEtiquetaVehiculo, getValorOdometro } from "@/lib/vehicles/format";
import { etiquetaCategoria } from "@/lib/vehicles/inferir-categorias-evento";
import { buildVehicleHealthSummary } from "@/lib/vehicles/vehicle-health";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: { categoria?: string };
};

function parseCategoriaFiltro(raw?: string): CategoriaVehiculoId | null {
  if (!raw) return null;
  const parsed = CATEGORIAS_VEHICULO.find((c) => c === raw);
  return parsed ?? null;
}

async function renderJacCitasPage() {
  const brand = getBrand();
  const [user, vehiculos, eventos] = await Promise.all([
    getUser(),
    getUserVehiculos(),
    getTimelineUsuario(null),
  ]);

  const rawName =
    (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
    user?.email?.split("@")[0] ||
    "";
  const nombre = rawName.split(" ")[0] ?? "";
  const todayKey = todayCaracasKey();
  const hour = hourInCaracas();
  const saludo = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  const resumenes = await Promise.all(
    vehiculos.map(async (vehiculo) => {
      const resumen = await getResumenTallerVehiculo(vehiculo.id, vehiculo.placa);
      const kmActual = getValorOdometro(vehiculo);
      const salud = buildVehicleHealthSummary(vehiculo.tipo_vehiculo, resumen, kmActual);
      return { vehiculo, resumen, salud };
    })
  );

  // Resolver nombres de talleres para vehículos que tengan taller_id pero sin ultimoCentro
  const missingTallerIds = [
    ...new Set(
      resumenes
        .filter((r) => !r.resumen.ultimoCentro && r.vehiculo.taller_id)
        .map((r) => r.vehiculo.taller_id as string)
    ),
  ];

  const tallerNames = new Map<string, string>();
  if (missingTallerIds.length > 0) {
    const supabase = createClient();
    const { data: talleres } = await supabase
      .from("talleres")
      .select("id, nombre")
      .in("id", missingTallerIds);
    for (const t of talleres ?? []) {
      if (t.id && t.nombre) tallerNames.set(t.id, t.nombre);
    }
  }

  const citas: JacCitaItem[] = [];
  for (const { vehiculo, resumen, salud } of resumenes) {
    const vehiculoNombre =
      stripJacBrand(vehiculo.modelo) ||
      stripJacBrand(getEtiquetaVehiculo(vehiculo)) ||
      "Vehículo";
    const rawTaller =
      resumen.ultimoCentro ||
      (vehiculo.taller_id ? tallerNames.get(vehiculo.taller_id) ?? null : null);
    const tallerNombre = rawTaller ? stripJacBrand(rawTaller) || rawTaller : null;
    const { servicioSugerido, categoriasSugeridas, recomendacion } =
      deriveCitaRecommendation(salud.categorias);

    for (const rec of resumen.recordatoriosPendientes) {
      const fechaKey = extractIsoDateKey(rec.fecha_programada);
      if (!fechaKey) continue;
      citas.push({
        id: rec.id,
        vehiculoId: vehiculo.id,
        vehiculoNombre,
        placa: vehiculo.placa,
        color: vehiculo.color ?? null,
        fechaKey,
        kilometrajeObjetivo: rec.kilometraje_objetivo,
        tallerNombre,
        estado: deriveCitaEstado(fechaKey, todayKey),
        servicioSugerido,
        categoriasSugeridas,
        recomendacion,
      });
    }
  }

  citas.sort((a, b) => a.fechaKey.localeCompare(b.fechaKey));

  const vehiculoModeloById = new Map(
    vehiculos.map((v) => [
      v.id,
      stripJacBrand(v.modelo) || stripJacBrand(getEtiquetaVehiculo(v)) || "Vehículo",
    ])
  );

  const historial: JacHistorialItem[] = eventos.map((e) => ({
    id: e.id,
    vehiculoId: e.vehiculoId,
    vehiculoNombre:
      vehiculoModeloById.get(e.vehiculoId) || stripJacBrand(e.vehiculoLabel) || "Vehículo",
    placa: e.placa,
    fechaIso: e.fecha,
    descripcion: e.descripcion,
    kilometraje: e.kilometraje,
    costo: e.costo,
    iconoId: inferJacServiceIconId(e.descripcion, e.categorias),
  }));

  return (
    <JacOwnerCitas
      logoSrc={brand.assets.logoOnLight}
      logoAlt={brand.copy.name}
      nombre={nombre}
      saludo={saludo}
      todayKey={todayKey}
      citas={citas}
      historial={historial}
      primaryVehiculoId={vehiculos[0]?.id ?? null}
    />
  );
}

export default async function TimelinePage({ searchParams }: PageProps) {
  if (getBrand().id === "jac") {
    return renderJacCitasPage();
  }

  const categoriaFiltro = parseCategoriaFiltro(searchParams.categoria);
  const [eventos, alertas] = await Promise.all([
    getTimelineUsuario(categoriaFiltro),
    getAlertasUsuario(5),
  ]);

  const tituloFiltro = categoriaFiltro ? etiquetaCategoria(categoriaFiltro) : null;

  return (
    <>
      <AppHeader centered />

      <main className="px-4 pb-10 pt-2">
        <AlertasBanner alertas={alertas} />

        <div className="my-5">
          <AppTabs active="timeline" />
        </div>

        <TimelineFiltroCategorias activo={categoriaFiltro} />

        <div className="space-y-3 rounded-3xl bg-[#0f1f38]/90 p-4 ring-1 ring-white/5">
          {eventos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-600/60 px-6 py-12 text-center">
              <p className="text-zinc-200">
                {tituloFiltro
                  ? `Sin eventos de ${tituloFiltro.toLowerCase()}`
                  : "Sin eventos en tu timeline"}
              </p>
              <p className="mt-2 text-sm text-zinc-500">
                {tituloFiltro
                  ? "Prueba otro filtro o registra un mantenimiento con esa categoría."
                  : "Los mantenimientos de taller o los que registres manualmente aparecerán aquí."}
              </p>
              {tituloFiltro ? (
                <Link
                  href="/app/timeline"
                  className="app-cta-btn mt-6 inline-flex px-5 py-2.5 text-sm"
                >
                  Ver todos
                </Link>
              ) : (
                <Link
                  href="/app/vehiculos/nuevo"
                  className="app-cta-btn mt-6 inline-flex px-5 py-2.5 text-sm"
                >
                  Agregar vehículo
                </Link>
              )}
            </div>
          ) : (
            eventos.map((evento) => (
              <Link
                key={evento.id}
                href={`/app/vehiculos/${evento.vehiculoId}`}
                className="block rounded-2xl border border-white/5 bg-[#1a3055]/60 p-4 transition hover:border-blue-500/30 hover:bg-[#1a3055]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {evento.descripcion}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {evento.vehiculoLabel} · {evento.placa}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      evento.origen === "taller"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-blue-500/15 text-blue-300"
                    }`}
                  >
                    {evento.origen === "taller" ? "Taller" : "Propio"}
                  </span>
                </div>

                <TimelineCategoriaChips categorias={evento.categorias} />

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                  <span>{formatDate(evento.fecha)}</span>
                  {evento.kilometraje != null && (
                    <span>{evento.kilometraje.toLocaleString("es-CO")} km</span>
                  )}
                  {evento.costo != null && (
                    <span className="text-zinc-300">{formatCurrency(Number(evento.costo))}</span>
                  )}
                </div>
              </Link>
            ))
          )}
        </div>
      </main>
    </>
  );
}
