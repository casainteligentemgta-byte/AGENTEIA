import { AddVehicleForm } from "@/components/app/add-vehicle-form";
import { BrandLogo } from "@/components/app/brand-logo";
import { JacAddVehicleForm } from "@/components/jac/jac-add-vehicle-form";
import { getBrand } from "@/lib/brand";

export const dynamic = "force-dynamic";

export default function NuevoVehiculoPage() {
  const jac = getBrand().id === "jac";
  if (jac) {
    // Propuesta 3 «Ficha del vehículo» (solo JAC). el contenido se desplaza en un área propia que termina encima de la barra inferior fija, de modo que la barra nunca tapa filas ni botones.
    return (
      <div className="fixed inset-x-0 top-0 bottom-[88px] mx-auto max-w-lg overflow-y-auto overscroll-contain bg-[#f3f4f8]">
        <header className="px-5 pt-5">
          <div className="flex justify-start">
            <BrandLogo theme="light" size="sm" />
          </div>
        </header>
        <main className="pb-8">
          <JacAddVehicleForm />
        </main>
      </div>
    );
  }
  return (
    <div className="app-bg-dark min-h-screen">
      <header className="px-4 pb-2 pt-6">
        <div className="flex justify-center">
          <BrandLogo theme="dark" />
        </div>
      </header>
      <main className="px-4 pb-10 pt-4">
        <AddVehicleForm />
      </main>
    </div>
  );
}
