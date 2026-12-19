import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app/app-header";
import { SmartallerChat } from "@/components/app/chat/smartaller-chat";
import { JacVehicleChat } from "@/components/jac/jac-vehicle-chat";
import { getBrand } from "@/lib/brand";
import {
  buildJacChatCita,
  buildJacMaintenancePlanItems,
  getJacChatGreeting,
} from "@/lib/brand/jac-chat";
import { hourInCaracas, stripJacBrand, todayCaracasKey } from "@/lib/brand/jac-citas";
import { getUserVehiculoById } from "@/lib/data/user-vehicles";
import { getResumenTallerVehiculo } from "@/lib/data/vehicle-history";
import { createClient, getUser } from "@/lib/supabase/server";
import { getEtiquetaVehiculo, getValorOdometro } from "@/lib/vehicles/format";
import { buildVehicleHealthSummary } from "@/lib/vehicles/vehicle-health";

export const dynamic = "force-dynamic";

type PageProps = {
  params: { id: string };
};

export default async function VehiculoChatPage({ params }: PageProps) {
  const vehiculo = await getUserVehiculoById(params.id);

  if (!vehiculo) notFound();

  const brand = getBrand();

  if (brand.id === "jac") {
    const [user, resumen] = await Promise.all([
      getUser(),
      getResumenTallerVehiculo(vehiculo.id, vehiculo.placa),
    ]);

    const rawName =
      (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      user?.email?.split("@")[0] ||
      "";
    const nombre = rawName.split(" ")[0] ?? "";
    const saludo = getJacChatGreeting(hourInCaracas(), nombre);

    let rawTaller = resumen.ultimoCentro;
    if (!rawTaller && vehiculo.taller_id) {
      const supabase = createClient();
      const { data: taller } = await supabase
        .from("talleres")
        .select("nombre")
        .eq("id", vehiculo.taller_id)
        .maybeSingle();
      rawTaller = taller?.nombre ?? null;
    }

    const kmActual = getValorOdometro(vehiculo);
    const salud = buildVehicleHealthSummary(vehiculo.tipo_vehiculo, resumen, kmActual);
    const planItems = buildJacMaintenancePlanItems(salud.categorias);
    const proximaCita = buildJacChatCita({
      recordatorio: resumen.proximoRecordatorio,
      tallerNombre: rawTaller,
      todayKey: todayCaracasKey(),
      categorias: salud.categorias,
    });

    const vehiculoNombre =
      stripJacBrand(vehiculo.modelo) ||
      stripJacBrand(getEtiquetaVehiculo(vehiculo)) ||
      "Vehículo";

    return (
      <JacVehicleChat
        vehiculoId={vehiculo.id}
        vehiculoNombre={vehiculoNombre}
        vehiculoModelo={vehiculo.modelo}
        placa={vehiculo.placa}
        color={vehiculo.color ?? null}
        saludo={saludo}
        logoSrc={brand.assets.logoOnLight}
        logoAlt={brand.copy.name}
        planItems={planItems}
        proximaCita={proximaCita}
      />
    );
  }

  const titulo = getEtiquetaVehiculo(vehiculo);

  return (
    <div className="app-bg-light min-h-screen text-zinc-900">
      <AppHeader
        variant="light"
        showBack
        backHref={`/app/vehiculos/${vehiculo.id}`}
        title={brand.copy.chatName}
        subtitle={titulo}
      />
      <SmartallerChat
        vehiculoId={vehiculo.id}
        tituloVehiculo={titulo}
        placa={vehiculo.placa}
      />
    </div>
  );
}
