import Link from "next/link";
import { ChevronRight, ClipboardCheck, Plus } from "lucide-react";
import { getVehiculos } from "@/lib/data/dashboard";
import { formatDate, formatOdometroDashboard } from "@/lib/utils";
import { getEtiquetaTipo } from "@/lib/vehicles/format";
import type { TipoVehiculo } from "@/lib/vehicles/types";
import { getBrand } from "@/lib/brand";
import { JacWorkshopVehiculos } from "@/components/jac/jac-workshop-vehiculos";
import { buildJacVehiculosData } from "@/lib/brand/jac-taller-vehiculos";
import { getJacVehiculosTallerSource } from "@/lib/data/jac-vehiculos-taller";
import { getRepuestosTaller } from "@/lib/data/repuestos";
import { getMyTaller } from "@/lib/taller";
import type { TipoIndustria } from "@/lib/platform/types";

export const dynamic = "force-dynamic";

export default async function VehiculosPage() {
  if (getBrand().id === "jac") {
    const [source, taller, catalogoRepuestos] = await Promise.all([
      getJacVehiculosTallerSource(),
      getMyTaller(),
      getRepuestosTaller(),
    ]);
    const tipoIndustria: TipoIndustria = taller?.tipo_industria ?? "concesionario";
    const data = buildJacVehiculosData({
      tallerNombre: taller?.nombre ?? getBrand().copy.fallbackTallerNombre,
      vehiculos: source.vehiculos,
      servicios: source.servicios,
      recordatorios: source.recordatorios,
      repuestos: source.repuestos,
      cargaFallida: source.cargaFallida,
    });
    return (
      <JacWorkshopVehiculos
        data={data}
        tipoIndustria={tipoIndustria}
        vehiculos={source.vehiculos.map((v) => ({
          id: v.id,
          placa: v.placa ?? "",
          nombre_cliente: v.nombre_cliente,
        }))}
        catalogoRepuestos={catalogoRepuestos}
      />
    );
  }

  const vehiculos = await getVehiculos();

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Vehículos</h1>
          <p className="mt-1 text-zinc-500">Flota registrada en tu taller o concesionario</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/inspeccion"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20"
          >
            <ClipboardCheck className="h-4 w-4" />
            Inspección de ingreso
          </Link>
          <Link
            href="/dashboard/vehiculos/nuevo"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            Registrar vehículo
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {vehiculos.length === 0 ? (
          <div className="glass col-span-full rounded-2xl px-5 py-16 text-center">
            <p className="text-zinc-400">No hay vehículos registrados</p>
            <p className="mt-1 text-sm text-zinc-600">
              Regístralos al vender o también se crean al procesar una factura por Telegram
            </p>
            <Link
              href="/dashboard/vehiculos/nuevo"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Registrar primer vehículo
            </Link>
          </div>
        ) : (
          vehiculos.map((v) => (
            <Link
              key={v.id}
              href={`/dashboard/vehiculos/${v.id}`}
              className="glass group rounded-2xl p-5 transition hover:border-blue-500/30"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-2xl font-bold tracking-wide text-blue-400">{v.placa}</p>
                  <p className="mt-1 text-zinc-300">
                    {v.nick ?? v.nombre_cliente ?? "Sin nombre"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {getEtiquetaTipo(v.tipo_vehiculo as TipoVehiculo)}
                    {v.marca && v.modelo ? ` · ${v.marca} ${v.modelo}` : ""}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="rounded-lg bg-zinc-800 px-2 py-1 text-xs text-zinc-500">
                    {formatOdometroDashboard(v.kilometraje_ultimo, v.horas_motor_ultimo, v.unidad_odometro)}
                  </span>
                  <ChevronRight className="h-5 w-5 text-zinc-600 transition group-hover:text-blue-400" />
                </div>
              </div>
              <div className="mt-4 space-y-1 text-sm text-zinc-500">
                {v.telefono_cliente ? (
                  <p>Tel: {v.telefono_cliente}</p>
                ) : (
                  <p className="text-amber-500/80">Sin teléfono — agregar para WhatsApp</p>
                )}
                <p>Registrado: {formatDate(v.created_at)}</p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
