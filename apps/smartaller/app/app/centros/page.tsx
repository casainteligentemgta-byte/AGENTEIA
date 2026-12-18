import { ServiceCentersView } from "@/components/app/service-centers/service-centers-view";
import { JacOwnerTalleres } from "@/components/jac/jac-owner-talleres";
import { getBrand } from "@/lib/brand";
import { getOwnerAvatarInitial } from "@/lib/brand/jac-talleres";
import { getCentrosServicio } from "@/lib/data/service-centers";
import { getUserVehiculos } from "@/lib/data/user-vehicles";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CentrosPage() {
  const brand = getBrand();

  if (brand.id === "jac") {
    const [centros, user, vehiculos] = await Promise.all([
      getCentrosServicio(),
      getUser(),
      getUserVehiculos(),
    ]);

    const fullName =
      typeof user?.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : null;
    const avatarInitial = getOwnerAvatarInitial(fullName, user?.email ?? null);
    const primaryVehiculoId = vehiculos[0]?.id ?? null;

    return (
      <JacOwnerTalleres
        logoSrc={brand.assets.logoOnLight}
        avatarInitial={avatarInitial}
        centros={centros}
        primaryVehiculoId={primaryVehiculoId}
      />
    );
  }

  const centros = await getCentrosServicio();

  return <ServiceCentersView centros={centros} />;
}
