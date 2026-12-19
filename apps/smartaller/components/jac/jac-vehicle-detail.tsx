"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { actualizarCategoriaVehiculoPorVehiculo } from "@/app/actions/mantenimientos";
import { DiagnosticoGaleria, DiagnosticoMediaBadge } from "@/components/app/diagnostico-galeria";
import { MantenimientoB2cForm } from "@/components/app/mantenimiento-b2c-form";
import { RepuestosLista } from "@/components/app/repuestos-lista";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import { getBrand } from "@/lib/brand";
import {
  buildJacModuleCardData,
  formatJacCentroNombre,
  formatJacEventosTexto,
  formatJacFechaCorta,
  formatJacFichaSubtitulo,
  formatJacModeloTitulo,
  formatJacOdometer,
  formatJacRecordatoriosTexto,
  formatJacVisitasTexto,
  getJacDetailModuleTheme,
  JAC_DETAIL_STATUS_META,
} from "@/lib/brand/jac-detalle-vehiculo";
import type { ResumenTallerVehiculo } from "@/lib/data/vehicle-history";
import { parseMediaFromDetalle } from "@/lib/schemas/diagnostico-media";
import { cn } from "@/lib/utils";
import { etiquetaHistorialMantenimiento } from "@/lib/vehicles/recepcion-historial";
import type { ConfigTipoVehiculo, VehiculoUsuario } from "@/lib/vehicles/types";
import type {
  CategoriaSaludResumen,
  EstadoCategoriaValue,
  VehicleHealthSummary,
} from "@/lib/vehicles/vehicle-health";

type JacVehicleDetailProps = {
  vehiculo: VehiculoUsuario;
  resumen: ResumenTallerVehiculo;
  salud: VehicleHealthSummary;
  config: ConfigTipoVehiculo;
  kmActual: number | null;
  puedeEditarCategorias: boolean;
  puedeRegistrarMantenimiento: boolean;
};

function DuotoneBackIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M15 5.5 8.5 12l6.5 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DuotoneChatIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.6c-.5.4-1.4 0-1.4-.7V5.5z"
        fill="currentColor"
        opacity={0.28}
      />
      <circle cx="8.5" cy="9.5" r="1.1" fill="currentColor" />
      <circle cx="12" cy="9.5" r="1.1" fill="currentColor" />
      <circle cx="15.5" cy="9.5" r="1.1" fill="currentColor" />
    </svg>
  );
}

function DuotoneKmIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M3.6 16.4a8.4 8.4 0 1 1 16.8 0v1.4a1.4 1.4 0 0 1-1.4 1.4H5a1.4 1.4 0 0 1-1.4-1.4z"
        fill="currentColor"
        opacity={0.28}
      />
      <path
        d="M12.9 15.6 16.4 10a.9.9 0 0 0-1.5-.9l-3.6 5.4a1.4 1.4 0 1 0 1.6 1.1z"
        fill="currentColor"
      />
    </svg>
  );
}

function DuotoneCalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="3.4" y="5.4" width="17.2" height="15.2" rx="2.2" fill="currentColor" opacity={0.28} />
      <path d="M8 3.6h1.6v3.2H8zm6.4 0H16v3.2h-1.6z" fill="currentColor" />
      <path d="M4.8 9.2h14.4v1.4H4.8zm3.2 3.2h2.2v2.2H8zm5.8 0h2.2v2.2h-2.2z" fill="currentColor" />
    </svg>
  );
}

function DuotonePinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 2.6a7.2 7.2 0 0 0-7.2 7.2c0 5.1 7.2 11.6 7.2 11.6s7.2-6.5 7.2-11.6A7.2 7.2 0 0 0 12 2.6z"
        fill="currentColor"
        opacity={0.28}
      />
      <circle cx="12" cy="9.8" r="2.6" fill="currentColor" />
    </svg>
  );
}

function DuotoneCheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="currentColor" opacity={0.28} />
      <path
        d="M7.6 12.3 10.5 15.2 16.5 8.8"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DuotoneAlertIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M12 3.2 3.3 19.2h17.4L12 3.2z" fill="currentColor" opacity={0.28} />
      <path
        d="M12 9v4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.5" r="1.05" fill="currentColor" />
    </svg>
  );
}

function DuotoneEditIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M4 20h4l10.5-10.5-4-4L4 16z" fill="currentColor" opacity={0.28} />
      <path
        d="M13.2 6.8l4 4 1.6-1.6a1.4 1.4 0 0 0 0-2l-2-2a1.4 1.4 0 0 0-2 0z"
        fill="currentColor"
      />
      <path d="M4 20h4l1.2-1.2-2.8-2.8L4 16z" fill="currentColor" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M6.5 9.5 12 15l5.5-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ModuleDuotoneIcon({ id, className }: { id: string; className?: string }) {
  if (id === "balanceo") {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        aria-hidden="true"
        focusable="false"
        style={{ overflow: "visible" }}
      >
        <circle cx="32" cy="32" r="23" fill="currentColor" opacity={0.22} stroke="none" />
        <circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="32" r="4" fill="currentColor" stroke="none" />
        <rect x="27" y="12" width="10" height="5" rx="1.5" fill="currentColor" stroke="none" />
        <path d="M32 18v10M32 36v10M18 32h10M36 32h10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "rotacion") {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        aria-hidden="true"
        focusable="false"
        style={{ overflow: "visible" }}
      >
        <circle cx="32" cy="32" r="21" fill="currentColor" opacity={0.22} stroke="none" />
        <path d="M50 24a20 20 0 0 0-35-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 40a20 20 0 0 0 35 5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M53 12v14H39z" fill="currentColor" stroke="none" />
        <path d="M11 52V38h14z" fill="currentColor" stroke="none" />
        <circle cx="32" cy="32" r="7" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  const known = ["aceite", "neumaticos", "cauchos", "frenos", "bateria", "alineacion", "fluidos", "general"];
  return <JacCategoryIcon id={known.includes(id) ? id : "general"} className={className} />;
}

function StatusPill({ estado }: { estado: EstadoCategoriaValue | null }) {
  if (!estado) {
    return (
      <span className="inline-flex items-center gap-[5px] whitespace-nowrap rounded-full bg-[#f1f2f6] px-[9px] py-[3px] text-[11.5px] font-bold text-[#6a6a74]">
        <i className="h-[6px] w-[6px] rounded-full bg-current" />
        Sin evaluar
      </span>
    );
  }
  const meta = JAC_DETAIL_STATUS_META[estado];
  return (
    <span
      className="inline-flex items-center gap-[5px] whitespace-nowrap rounded-full px-[9px] py-[3px] text-[11.5px] font-bold"
      style={{ backgroundColor: meta.pillBg, color: meta.pillFg }}
    >
      <i className="h-[6px] w-[6px] rounded-full bg-current" />
      {meta.label}
    </span>
  );
}

const ESTADOS_OPCIONES: { value: EstadoCategoriaValue; label: string }[] = [
  { value: "bien", label: "En orden" },
  { value: "atencion", label: "Próximo" },
  { value: "critico", label: "Requiere atención" },
];

function JacCategoriaForm({
  vehiculoId,
  categoria,
}: {
  vehiculoId: string;
  categoria: CategoriaSaludResumen;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [estado, setEstado] = useState<EstadoCategoriaValue>(categoria.estado ?? "bien");
  const [fecha, setFecha] = useState(categoria.fechaRevision?.slice(0, 10) ?? "");
  const [notas, setNotas] = useState(categoria.notas ?? "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      const result = await actualizarCategoriaVehiculoPorVehiculo(vehiculoId, categoria.id, {
        estado,
        fecha_revision: fecha.trim() ? fecha : null,
        notas: notas.trim() || undefined,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setSuccess(true);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#ececf1] px-4 py-3.5">
      <p className="text-[14px] font-bold text-[#1c1c22]">{categoria.label}</p>

      <div className="grid grid-cols-3 gap-2">
        {ESTADOS_OPCIONES.map((opt) => {
          const active = estado === opt.value;
          const meta = JAC_DETAIL_STATUS_META[opt.value];
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setEstado(opt.value)}
              style={
                active
                  ? { backgroundColor: meta.pillBg, color: meta.pillFg, borderColor: meta.dotColor }
                  : undefined
              }
              className={cn(
                "rounded-[12px] border py-2 text-[11.5px] font-bold transition",
                !active && "border-[#e4e5ec] bg-[#f6f7fa] text-[#5b5b66]"
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div>
        <label className="mb-1 block text-[11.5px] font-semibold text-[#5b5b66]">
          Fecha de revisión
        </label>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="w-full rounded-[12px] border border-[#e4e5ec] bg-[#f6f7fa] px-3 py-2 text-[13px] text-[#1c1c22] outline-none focus:border-[#1c1c22] focus:bg-white"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11.5px] font-semibold text-[#5b5b66]">Notas</label>
        <input
          type="text"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Opcional"
          className="w-full rounded-[12px] border border-[#e4e5ec] bg-[#f6f7fa] px-3 py-2 text-[13px] text-[#1c1c22] outline-none focus:border-[#1c1c22] focus:bg-white"
        />
      </div>

      {error && (
        <p className="rounded-[12px] bg-[#fde8ea] px-3 py-2 text-[12px] font-medium text-[#b91c1c]">
          {error}
        </p>
      )}
      {success && (
        <p className="rounded-[12px] bg-[#e6f6ec] px-3 py-2 text-[12px] font-semibold text-[#2f7d4a]">
          Estado actualizado.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[#1c1c22] py-2.5 text-[13.5px] font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Guardar {categoria.label.toLowerCase()}
      </button>
    </form>
  );
}

export function JacVehicleDetail({
  vehiculo,
  resumen,
  salud,
  config,
  kmActual,
  puedeEditarCategorias,
  puedeRegistrarMantenimiento,
}: JacVehicleDetailProps) {
  const [abiertoCategorias, setAbiertoCategorias] = useState(false);

  const brand = getBrand();
  const chatHref = `/app/vehiculos/${vehiculo.id}/chat`;
  const modeloTitulo = formatJacModeloTitulo(vehiculo);
  const fichaSubtitulo = formatJacFichaSubtitulo(vehiculo);
  const placa = vehiculo.placa.toUpperCase();

  const odometroLabel = vehiculo.unidad_odometro === "horas" ? "Horas de motor" : "Kilometraje";
  const odometroValor = formatJacOdometer(kmActual, vehiculo.unidad_odometro);
  const ultimaVisitaValor = resumen.ultimaVisita
    ? formatJacFechaCorta(resumen.ultimaVisita)
    : "Sin visitas";
  const ultimoCentroValor = formatJacCentroNombre(resumen.ultimoCentro);

  const modulosSinNeumaticos = config.modulos.filter((m) => m.id !== "neumaticos");
  const tieneNeumaticos = config.modulos.some((m) => m.id === "neumaticos");
  const historialSinRecepcion = resumen.mantenimientos.filter((m) => !m.esRecepcion);
  const categoryLabels = brand.copy.categories;

  const moduleCards = modulosSinNeumaticos.map((modulo) => {
    const label =
      categoryLabels[modulo.id as keyof typeof categoryLabels] ?? modulo.label;
    return buildJacModuleCardData(
      modulo,
      label,
      resumen.totalServicios,
      historialSinRecepcion,
      kmActual,
      resumen.proximoRecordatorio
    );
  });

  const ruedasLista = Array.from({ length: config.ruedas }, (_, idx) => idx + 1);
  const eventos = resumen.mantenimientos;

  const proximoServicioTexto = resumen.proximoRecordatorio
    ? [
        resumen.proximoRecordatorio.fecha_programada
          ? formatJacFechaCorta(resumen.proximoRecordatorio.fecha_programada)
          : null,
        resumen.proximoRecordatorio.kilometraje_objetivo != null
          ? formatJacOdometer(resumen.proximoRecordatorio.kilometraje_objetivo, "km")
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return (
    <div className="min-h-screen bg-[#f3f4f8] pb-8 font-medium leading-[normal] text-[#1c1c22]">
      {/* Barra superior: volver, logotipo negro centrado y chat circular */}
      <header className="flex items-center justify-between px-5 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link
          href="/app"
          aria-label="Volver al inicio"
          className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.08)]"
        >
          <DuotoneBackIcon className="h-5 w-5" />
        </Link>
        <Image
          src={brand.assets.logoOnLight}
          alt={brand.copy.name}
          width={112}
          height={28}
          className="h-7 w-auto"
          priority
        />
        <Link
          href={chatHref}
          aria-label="Chat del vehículo"
          className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.08)]"
        >
          <DuotoneChatIcon className="h-5 w-5" />
        </Link>
      </header>

      {/* Título y subtítulo */}
      <div className="px-5 pt-3">
        <h1 className="jac-title text-[26px] font-bold leading-[1.2] tracking-[-0.035em] ![letter-spacing:-0.035em] text-[#1c1c22]">
          Detalle del vehículo
        </h1>
        <p className="mt-1 text-[13.5px] font-medium text-[#5b5b66]">
          Consulte el estado, el mantenimiento y el historial de su vehículo.
        </p>
      </div>

      {/* Tarjeta oscura FICHA DEL VEHÍCULO */}
      <section className="relative mx-5 mt-3 h-[148px] overflow-hidden rounded-[24px] bg-[#1c1c22] text-white">
        <JacCarPhoto
          modelo={vehiculo.modelo}
          alt={modeloTitulo}
          className="object-cover object-[center_56%]"
          sizes="(max-width: 512px) 100vw, 480px"
          priority
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(12,12,16,0.15) 0%, rgba(12,12,16,0.05) 30%, rgba(18,18,24,0.82) 72%, rgba(22,22,28,0.96) 100%)",
          }}
        />
        <div className="absolute inset-x-[18px] bottom-4 z-[2]">
          <div className="text-[11px] font-bold tracking-[0.16em] text-[#cfcfd8]">
            FICHA DEL VEHÍCULO
          </div>
          <div className="mt-1 flex items-end justify-between gap-2.5">
            <div className="min-w-0">
              <div className="jac-title truncate text-[26px] font-bold leading-[1.15] tracking-[-0.035em] ![letter-spacing:-0.035em] text-white">
                {modeloTitulo}
              </div>
              {fichaSubtitulo && (
                <div className="mt-1 truncate text-[13px] font-medium text-[#e2e2e8]">
                  {fichaSubtitulo}
                </div>
              )}
            </div>
            <div className="shrink-0 rounded-[8px] border-[1.5px] border-white/55 px-3 py-1 text-[13px] font-bold tracking-[0.12em] text-white">
              {placa}
            </div>
          </div>
        </div>
      </section>

      {/* Tres tarjetas KPI: Kilometraje, Última visita, Último centro */}
      <div className="mx-5 mt-2 grid grid-cols-3 gap-2">
        <div className="rounded-[22px] bg-white px-2.5 py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
          <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
            <DuotoneKmIcon className="h-[62%] w-[62%]" />
          </span>
          <div className="mt-2 text-[11px] font-semibold text-[#6a6a74]">{odometroLabel}</div>
          <div className="mt-0.5 text-[13.5px] font-bold leading-[1.25] text-[#1c1c22]">
            {odometroValor}
          </div>
        </div>

        <div className="rounded-[22px] bg-white px-2.5 py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
          <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
            <DuotoneCalendarIcon className="h-[62%] w-[62%]" />
          </span>
          <div className="mt-2 text-[11px] font-semibold text-[#6a6a74]">Última visita</div>
          <div className="mt-0.5 text-[13.5px] font-bold leading-[1.25] text-[#1c1c22]">
            {ultimaVisitaValor}
          </div>
        </div>

        <div className="rounded-[22px] bg-white px-2.5 py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
          <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
            <DuotonePinIcon className="h-[62%] w-[62%]" />
          </span>
          <div className="mt-2 text-[11px] font-semibold text-[#6a6a74]">Último centro</div>
          <div className="mt-0.5 text-[13.5px] font-bold leading-[1.25] text-[#1c1c22]">
            {ultimoCentroValor}
          </div>
        </div>
      </div>

      {/* Botones Chat del vehículo y Ver citas */}
      <div className="mx-5 mt-2 flex gap-2.5">
        <Link
          href={chatHref}
          className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-[#1c1c22] text-[14px] font-semibold text-white"
        >
          <span className="inline-flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full bg-white/15 text-white">
            <DuotoneChatIcon className="h-[62%] w-[62%]" />
          </span>
          Chat del vehículo
        </Link>
        <Link
          href="/app/timeline"
          className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-white text-[14px] font-semibold text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.06)]"
        >
          <DuotoneCalendarIcon className="h-5 w-5" />
          Ver citas
        </Link>
      </div>

      {/* Franja verde de sincronización */}
      {resumen.vinculado && (
        <div className="mx-5 mt-2 flex items-center justify-center gap-2 rounded-[16px] bg-[#eef8f1] px-3.5 py-[9px] text-[12.5px] font-semibold text-[#2f7d4a]">
          <span className="inline-flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-[#d9f0e0] text-[#2f7d4a]">
            <DuotoneCheckIcon className="h-[62%] w-[62%]" />
          </span>
          <span>
            Sincronizado con su taller · {formatJacVisitasTexto(resumen.totalVisitas)}
          </span>
        </div>
      )}

      {/* Estado del vehículo */}
      <div className="mx-5 mt-4 flex items-baseline justify-between">
        <h2 className="jac-title text-[17px] font-bold tracking-[-0.025em] ![letter-spacing:-0.025em] text-[#1c1c22]">
          Estado del vehículo
        </h2>
        {salud.peorEstado && <StatusPill estado={salud.peorEstado} />}
      </div>

      <div className="mx-5 mt-2.5 grid grid-cols-2 gap-2.5">
        {salud.categorias.map((cat) => {
          const theme = getJacDetailModuleTheme(cat.id);
          const dotColor = cat.estado ? JAC_DETAIL_STATUS_META[cat.estado].dotColor : "#d4d4dc";
          const fechaLabel = cat.fechaRevision
            ? cat.fuente === "recordatorio"
              ? `Próxima: ${formatJacFechaCorta(cat.fechaRevision)}`
              : `Última revisión: ${formatJacFechaCorta(cat.fechaRevision)}`
            : "Sin revisión registrada";

          return (
            <div
              key={cat.id}
              className="rounded-[22px] bg-white p-3.5 shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
            >
              <div className="flex items-start justify-between">
                <span
                  className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.bg, color: theme.fg }}
                >
                  <JacCategoryIcon id={cat.id} className="h-[62%] w-[62%]" />
                </span>
                <span
                  className="mt-1 h-[9px] w-[9px] flex-none rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
              </div>
              <div className="mt-2.5 text-[14.5px] font-bold text-[#1c1c22]">{cat.label}</div>
              <div className="mt-1.5">
                <StatusPill estado={cat.estado} />
              </div>
              <div className="mt-2 text-[11.5px] text-[#6a6a74]">{fechaLabel}</div>
              {cat.notas && (
                <div className="mt-[3px] text-[11.5px] leading-[1.35] text-[#4a4a54]">
                  {cat.notas}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Aviso de recordatorios urgentes */}
      {salud.recordatoriosUrgentes > 0 && (
        <div className="mx-5 mt-2.5 flex items-center gap-2.5 rounded-[16px] bg-[#fff6ea] px-3.5 py-[11px] text-[12.5px] font-semibold text-[#8a4b0c]">
          <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#ffe6c7] text-[#b4530f]">
            <DuotoneAlertIcon className="h-[62%] w-[62%]" />
          </span>
          <span>{formatJacRecordatoriosTexto(salud.recordatoriosUrgentes)}</span>
        </div>
      )}

      {/* Actualizar estado por categoría (plegable) */}
      {puedeEditarCategorias && (
        <section className="mx-5 mt-2.5 overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
          <button
            type="button"
            onClick={() => setAbiertoCategorias((v) => !v)}
            aria-expanded={abiertoCategorias}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
          >
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
              <DuotoneEditIcon className="h-[62%] w-[62%]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-bold text-[#1c1c22]">
                Actualizar estado por categoría
              </div>
              <div className="mt-0.5 text-[12px] text-[#6a6a74]">
                Registre batería, neumáticos, aceite o revisión
              </div>
            </div>
            <span className="ml-auto text-[#8a8a94]">
              <ChevronDownIcon
                className={cn("h-5 w-5 transition-transform", abiertoCategorias && "rotate-180")}
              />
            </span>
          </button>

          {abiertoCategorias && (
            <div>
              {salud.categorias.map((cat) => (
                <JacCategoriaForm key={cat.id} vehiculoId={vehiculo.id} categoria={cat} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Mantenimiento por sistema */}
      <div className="mx-5 mt-4 flex items-baseline justify-between">
        <h2 className="jac-title text-[17px] font-bold tracking-[-0.025em] ![letter-spacing:-0.025em] text-[#1c1c22]">
          Mantenimiento por sistema
        </h2>
        {resumen.proximoRecordatorio?.kilometraje_objetivo != null && (
          <span className="text-[12.5px] font-semibold text-[#6a6a74]">
            Próximo: {formatJacOdometer(resumen.proximoRecordatorio.kilometraje_objetivo, "km")}
          </span>
        )}
      </div>

      <div className="mx-5 mt-2.5 grid grid-cols-2 gap-2.5">
        {moduleCards.map((mod) => (
          <div
            key={mod.id}
            className="rounded-[22px] bg-white p-[13px] shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
          >
            <div className="flex items-center gap-[9px]">
              <span
                className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-full"
                style={{ backgroundColor: mod.theme.bg, color: mod.theme.fg }}
              >
                <ModuleDuotoneIcon id={mod.id} className="h-[62%] w-[62%]" />
              </span>
              <span className="truncate text-[14px] font-bold text-[#1c1c22]">{mod.label}</span>
            </div>

            {mod.pendiente ? (
              <p className="mt-2.5 text-[11.5px] leading-[1.35] text-[#6a6a74]">
                Disponible tras la {mod.disponibleDesdeVisita}ª visita.
              </p>
            ) : mod.tieneUltimo ? (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <div className="mt-2.5 text-[11px] text-[#6a6a74]">Último cambio</div>
                    <div className="whitespace-nowrap text-[13px] font-bold text-[#1c1c22]">
                      {mod.ultimoKm != null ? formatJacOdometer(mod.ultimoKm, "km") : "—"}
                    </div>
                    {mod.ultimoFecha && (
                      <div className="text-[11px] text-[#6a6a74]">
                        {formatJacFechaCorta(mod.ultimoFecha)}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="mt-2.5 text-[11px] text-[#6a6a74]">Próximo cambio</div>
                    <div className="whitespace-nowrap text-[13px] font-bold text-[#1c1c22]">
                      {mod.proximoKm != null ? formatJacOdometer(mod.proximoKm, "km") : "—"}
                    </div>
                    {mod.proximoFecha && (
                      <div className="text-[11px] text-[#6a6a74]">
                        {formatJacFechaCorta(mod.proximoFecha)}
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-[9px] h-[5px] overflow-hidden rounded-full bg-[#ececf1]">
                  <i
                    className="block h-full rounded-full"
                    style={{ width: `${mod.progreso}%`, backgroundColor: mod.theme.bar }}
                  />
                </div>
              </>
            ) : (
              <p className="mt-2.5 text-[11.5px] leading-[1.35] text-[#6a6a74]">
                {resumen.totalServicios > 0
                  ? `Sin detalle registrado de ${mod.label.toLowerCase()}.`
                  : "Visite un centro de servicio para registrar datos."}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Neumáticos y repuesto */}
      {tieneNeumaticos && (
        <>
          <div className="mx-5 mt-4 flex items-baseline justify-between">
            <h2 className="jac-title text-[17px] font-bold tracking-[-0.025em] ![letter-spacing:-0.025em] text-[#1c1c22]">
              Neumáticos y repuesto
            </h2>
          </div>

          <div className="mx-5 mt-2.5 rounded-[22px] bg-white p-4 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
            <div
              className={cn(
                "grid gap-2",
                config.ruedas <= 2 ? "grid-cols-2" : "grid-cols-4"
              )}
            >
              {ruedasLista.map((n) => (
                <div
                  key={n}
                  className="flex flex-col items-center gap-1.5 rounded-[14px] bg-[#f6f7fa] px-1 pb-[9px] pt-3"
                >
                  <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e8eefe] text-[#3b5bdb]">
                    <JacCategoryIcon id="neumaticos" className="h-[62%] w-[62%]" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#5b5b66]">Rueda {n}</span>
                </div>
              ))}
            </div>

            {config.incluyeRepuesto && (
              <div className="mt-2 flex items-center gap-2.5 rounded-[14px] border-[1.5px] border-dashed border-[#dcdde5] px-3 py-2.5 text-[12.5px] text-[#5b5b66]">
                <span className="inline-flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full bg-[#e8eefe] text-[#3b5bdb]">
                  <JacCategoryIcon id="neumaticos" className="h-[62%] w-[62%]" />
                </span>
                <span>Repuesto: datos disponibles tras la primera visita</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* Historial de servicios */}
      <div className="mx-5 mt-4 flex items-baseline justify-between">
        <h2 className="jac-title text-[17px] font-bold tracking-[-0.025em] ![letter-spacing:-0.025em] text-[#1c1c22]">
          Historial de servicios
        </h2>
        <span className="text-[12.5px] font-semibold text-[#6a6a74]">
          {formatJacEventosTexto(eventos.length)}
        </span>
      </div>

      <div className="mx-5 mt-2.5 rounded-[22px] bg-white px-4 pb-1.5 pt-4 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
        {proximoServicioTexto && (
          <div className="mb-1.5 flex items-center gap-3 rounded-[16px] bg-[#f1f4ff] px-[13px] py-[11px]">
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e0e7ff] text-[#3b5bdb]">
              <DuotoneCalendarIcon className="h-[62%] w-[62%]" />
            </span>
            <div>
              <div className="text-[12px] font-bold text-[#3b5bdb]">Próximo servicio</div>
              <div className="mt-px text-[14px] font-bold text-[#1c1c22]">
                {proximoServicioTexto}
              </div>
            </div>
          </div>
        )}

        {eventos.length === 0 ? (
          <p className="py-4 text-center text-[13px] text-[#6a6a74]">
            Aún no hay servicios registrados para este vehículo.
          </p>
        ) : (
          <div>
            {eventos.map((m, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === eventos.length - 1;
              const media = parseMediaFromDetalle(m.detalle_revision);
              const tallerDisplay = m.taller_nombre
                ? formatJacCentroNombre(m.taller_nombre)
                : null;
              const metaFechaKm = [
                formatJacFechaCorta(m.created_at),
                m.kilometraje != null ? formatJacOdometer(m.kilometraje, "km") : null,
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <div key={m.id} className="relative flex gap-3 py-[11px]">
                  {!(isFirst && isLast) && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute left-[5px] w-[2px] bg-[#e6e7ee]",
                        isFirst ? "top-4 bottom-0" : isLast ? "top-0 h-4" : "top-0 bottom-0"
                      )}
                    />
                  )}
                  <span className="relative z-[1] mt-1 h-3 w-3 flex-none rounded-full border-[3px] border-[#1c1c22] bg-white" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="text-[13.5px] font-semibold text-[#1c1c22]">
                        {etiquetaHistorialMantenimiento(m)}
                      </div>
                      <DiagnosticoMediaBadge count={media.length} />
                    </div>
                    {tallerDisplay && (
                      <div className="mt-px text-[12px] text-[#6a6a74]">{tallerDisplay}</div>
                    )}
                    <div className="mt-px text-[11.5px] text-[#8a8a94]">{metaFechaKm}</div>

                    {media.length > 0 && (
                      <div className="mt-2.5">
                        <DiagnosticoGaleria media={media} compact titulo="Evidencia del taller" />
                      </div>
                    )}
                    {m.repuestos.length > 0 && (
                      <div className="mt-2.5">
                        <RepuestosLista lineas={m.repuestos} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!resumen.vinculado && puedeRegistrarMantenimiento && (
        <div className="mx-5 mt-4">
          <MantenimientoB2cForm
            vehiculoId={vehiculo.id}
            unidadOdometro={vehiculo.unidad_odometro}
          />
        </div>
      )}

      {!resumen.vinculado && !puedeRegistrarMantenimiento && (
        <div className="mx-5 mt-4 rounded-[22px] border border-dashed border-[#dcdde5] bg-white px-6 py-8 text-center">
          <p className="text-[13px] text-[#6a6a74]">{brand.copy.needProChat}</p>
        </div>
      )}
    </div>
  );
}
