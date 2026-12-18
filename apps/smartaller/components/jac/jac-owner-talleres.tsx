"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import {
  filterCentrosServicio,
  formatCentroCountSubtitle,
  formatDistanciaVe,
  formatRatingDecimal,
  formatResenasLabel,
  getJacTallerServiceTheme,
  JAC_TALLER_FILTER_ORDER,
  pickSelectedCentro,
} from "@/lib/brand/jac-talleres";
import { SERVICIOS_CENTRO_CONFIG } from "@/lib/service-centers/constants";
import {
  buildMapsDirectionsUrl,
  ordenarCentrosPorDistancia,
} from "@/lib/service-centers/distance";
import type {
  CentroServicio,
  CentroServicioConDistancia,
  Coordenadas,
  ServicioCentroId,
} from "@/lib/service-centers/types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const JacServiceCenterMap = dynamic(
  () =>
    import("@/components/jac/jac-service-center-map").then(
      (m) => m.JacServiceCenterMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[220px] w-full items-center justify-center bg-[#dfe9ee] text-xs font-medium text-[#5b5b66]">
        Cargando mapa…
      </div>
    ),
  }
);

type JacOwnerTalleresProps = {
  logoSrc: string;
  avatarInitial: string;
  centros: CentroServicio[];
  primaryVehiculoId: string | null;
};

type ViewMode = "mapa" | "tarjetas";

function HomeDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M4 10.2 12 3.6l8 6.6V19a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 19z"
        fill="currentColor"
        opacity={0.28}
      />
      <path
        d="M9.4 20.6v-5.2a1.2 1.2 0 0 1 1.2-1.2h2.8a1.2 1.2 0 0 1 1.2 1.2v5.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function CalendarDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect
        x="3.4"
        y="5.4"
        width="17.2"
        height="15.2"
        rx="2.2"
        fill="currentColor"
        opacity={0.28}
      />
      <path d="M8 3.6h1.6v3.2H8zm6.4 0H16v3.2h-1.6z" fill="currentColor" />
      <path
        d="M4.8 9.2h14.4v1.4H4.8zm3.2 3.2h2.2v2.2H8zm5.8 0h2.2v2.2h-2.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function CarDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M3.2 13.2 5 8.4A2.4 2.4 0 0 1 7.25 6.8h9.5A2.4 2.4 0 0 1 19 8.4l1.8 4.8v3.9a1 1 0 0 1-1 1h-1.3v-1.6H5.5v1.6H4.2a1 1 0 0 1-1-1z"
        fill="currentColor"
        opacity={0.28}
      />
      <path
        d="M6.3 12.4 7.4 9.3a.9.9 0 0 1 .85-.6h7.5a.9.9 0 0 1 .85.6l1.1 3.1z"
        fill="currentColor"
      />
      <circle cx="7" cy="15" r="1.2" fill="currentColor" />
      <circle cx="17" cy="15" r="1.2" fill="currentColor" />
    </svg>
  );
}

function UserDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="9" r="3.4" fill="currentColor" opacity={0.28} />
      <path
        d="M5.2 19.4c.7-3.5 3.4-5.3 6.8-5.3s6.1 1.8 6.8 5.3"
        fill="currentColor"
        opacity={0.28}
      />
      <circle cx="12" cy="9" r="2.15" fill="currentColor" />
      <path
        d="M7.1 18.6c.55-2.2 2.4-3.35 4.9-3.35s4.35 1.15 4.9 3.35"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </svg>
  );
}

function SearchDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx="10.8" cy="10.8" r="6.6" fill="currentColor" opacity={0.28} />
      <circle
        cx="10.8"
        cy="10.8"
        r="4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
      />
      <path
        d="m15.8 15.8 4.4 4.4"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.1}
        strokeLinecap="round"
      />
    </svg>
  );
}

function PinDuoIcon({ className }: { className?: string }) {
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

function LocateDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="6.4" fill="currentColor" opacity={0.28} />
      <circle
        cx="12"
        cy="12"
        r="6.4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      <path
        d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );
}

function NavDuoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M3.4 11.2 20.6 3.6l-7.4 17-2.2-7.2z"
        fill="currentColor"
        opacity={0.28}
      />
      <path d="M11 13.4 20.6 3.6l-7.4 17z" fill="currentColor" />
    </svg>
  );
}

function CityPlaceholderIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <path
        d="M8 54V26l14-8v36zM22 54V14l18-6v46zM40 54V24l16 6v24z"
        fill="currentColor"
        opacity={0.22}
      />
      <path
        d="M8 54V26l14-8v36M22 54V14l18-6v46M40 54V24l16 6v24M5 54h54"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M27 20h3M34 18h3M27 28h3M34 26h3M27 36h3M34 34h3M27 44h3M34 42h3M13 32h4M13 40h4M46 36h4M46 44h4"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RatingStars({
  rating,
  count,
  inverted = false,
}: {
  rating: number;
  count: number;
  inverted?: boolean;
}) {
  const filled = count > 0 ? Math.round(rating) : 0;
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className={cn(
            "h-[15px] w-[15px]",
            idx <= filled
              ? "fill-[#f5b400]"
              : inverted
                ? "fill-[#4a4a55]"
                : "fill-[#d6d7df]"
          )}
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.4 1.1 6.3L12 17.2l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z" />
        </svg>
      ))}
      {count > 0 ? (
        <>
          <b className="ml-1.5 text-[13px] font-bold">{formatRatingDecimal(rating)}</b>
          <span
            className={cn(
              "ml-1 text-[12.5px] font-semibold",
              inverted ? "text-[#c9cad3]" : "text-[#6a6a74]"
            )}
          >
            {formatResenasLabel(count)}
          </span>
        </>
      ) : (
        <span
          className={cn(
            "ml-1.5 text-[12.5px] font-semibold",
            inverted ? "text-[#c9cad3]" : "text-[#6a6a74]"
          )}
        >
          Sin reseñas
        </span>
      )}
    </span>
  );
}

function ServiceIconCircle({
  id,
  size = 30,
}: {
  id: ServicioCentroId;
  size?: number;
}) {
  const theme = getJacTallerServiceTheme(id);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: theme.bg,
        color: theme.fg,
      }}
    >
      <JacCategoryIcon id={id} className="h-[62%] w-[62%]" />
    </span>
  );
}

export function JacOwnerTalleres({
  logoSrc,
  avatarInitial,
  centros,
  primaryVehiculoId,
}: JacOwnerTalleresProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>("mapa");
  const [query, setQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState<ServicioCentroId | null>(null);
  const [userLocation, setUserLocation] = useState<Coordenadas | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [citaModalCentro, setCitaModalCentro] =
    useState<CentroServicioConDistancia | null>(null);

  const centrosOrdenados = useMemo(
    () => ordenarCentrosPorDistancia(centros, userLocation),
    [centros, userLocation]
  );

  const filteredCentros = useMemo(
    () => filterCentrosServicio(centrosOrdenados, query, serviceFilter),
    [centrosOrdenados, query, serviceFilter]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    centrosOrdenados[0]?.id ?? null
  );

  const selected = useMemo(
    () => pickSelectedCentro(filteredCentros, selectedId),
    [filteredCentros, selectedId]
  );

  useEffect(() => {
    if (selected && selected.id !== selectedId) {
      setSelectedId(selected.id);
    }
  }, [selected, selectedId]);

  const subtitle = useMemo(
    () => formatCentroCountSubtitle(filteredCentros),
    [filteredCentros]
  );

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const requestLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("Su navegador no permite compartir la ubicación.");
      return;
    }
    setLocating(true);
    setGeoStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setGeoStatus("No fue posible obtener su ubicación.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const resetFilters = () => {
    setQuery("");
    setServiceFilter(null);
  };

  return (
    <div className="min-h-dvh bg-[#f3f4f8] text-[#1c1c22]">
      {/* Barra superior: 76px en PC/iPad, compacta en dos filas en teléfono sin tapar contenido */}
      <header className="sticky top-0 z-30 border-b border-[#e6e7ee] bg-white">
        <div className="relative mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 md:h-[76px] md:px-8">
          <Link href="/app" className="flex shrink-0 items-center" aria-label="Inicio">
            <Image
              src={logoSrc}
              alt="Logo"
              width={126}
              height={30}
              className="h-[26px] w-auto md:h-[30px]"
              priority
            />
          </Link>

          {/* Navegación centrada en PC / iPad */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 rounded-full bg-[#f3f4f8] p-[5px] md:absolute md:left-1/2 md:flex md:-translate-x-1/2"
          >
            <Link
              href="/app"
              className="flex items-center gap-2 rounded-full px-5 py-[9px] text-[14px] font-semibold text-[#6a6a74] transition hover:text-[#1c1c22]"
            >
              <HomeDuoIcon className="h-[19px] w-[19px]" />
              Inicio
            </Link>
            <Link
              href="/app/timeline"
              className="flex items-center gap-2 rounded-full px-5 py-[9px] text-[14px] font-semibold text-[#6a6a74] transition hover:text-[#1c1c22]"
            >
              <CalendarDuoIcon className="h-[19px] w-[19px]" />
              Citas
            </Link>
            <Link
              href="/app/centros"
              aria-current="page"
              className="flex items-center gap-2 rounded-full bg-[#1c1c22] px-5 py-[9px] text-[14px] font-semibold text-white"
            >
              <CarDuoIcon className="h-[19px] w-[19px]" />
              Talleres
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2 rounded-full px-5 py-[9px] text-[14px] font-semibold text-[#6a6a74] transition hover:text-[#1c1c22]"
            >
              <UserDuoIcon className="h-[19px] w-[19px]" />
              Cuenta
            </button>
          </nav>

          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3f4f8] text-[14px] font-bold text-[#1c1c22] md:h-[42px] md:w-[42px]"
            aria-label="Perfil"
          >
            {avatarInitial}
          </span>
        </div>

        {/* Navegación móvil integrada dentro del encabezado (nunca tapa tarjetas) */}
        <nav
          aria-label="Navegación móvil"
          className="flex items-center gap-1 px-3 pb-2.5 md:hidden"
        >
          <div className="grid w-full grid-cols-4 gap-1 rounded-full bg-[#f3f4f8] p-1">
            <Link
              href="/app"
              className="flex items-center justify-center gap-1 rounded-full py-2 text-[12px] font-semibold text-[#6a6a74]"
            >
              <HomeDuoIcon className="h-4 w-4 shrink-0" />
              <span>Inicio</span>
            </Link>
            <Link
              href="/app/timeline"
              className="flex items-center justify-center gap-1 rounded-full py-2 text-[12px] font-semibold text-[#6a6a74]"
            >
              <CalendarDuoIcon className="h-4 w-4 shrink-0" />
              <span>Citas</span>
            </Link>
            <Link
              href="/app/centros"
              aria-current="page"
              className="flex items-center justify-center gap-1 rounded-full bg-[#1c1c22] py-2 text-[12px] font-semibold text-white"
            >
              <CarDuoIcon className="h-4 w-4 shrink-0" />
              <span>Talleres</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center justify-center gap-1 rounded-full py-2 text-[12px] font-semibold text-[#6a6a74]"
            >
              <UserDuoIcon className="h-4 w-4 shrink-0" />
              <span>Cuenta</span>
            </button>
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-[1440px]">
        {/* Fila de herramientas: título, conteo, buscador y selector Tarjetas / Mapa */}
        <section className="flex flex-col gap-3 px-4 pt-4 md:flex-row md:items-center md:gap-4 md:px-7 md:pt-[18px]">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold leading-[1.15] tracking-[-0.035em] md:text-[26px]">
              Talleres
            </h1>
            <p className="mt-[3px] text-[13.5px] text-[#5b5b66]">{subtitle}</p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center md:ml-auto md:gap-4">
            <label className="flex h-[46px] w-full items-center gap-2.5 rounded-[14px] border border-[#e1e2ea] bg-white px-4 text-[14px] text-[#8a8a95] focus-within:border-[#1c1c22] sm:w-[320px] lg:w-[380px]">
              <SearchDuoIcon className="h-5 w-5 shrink-0 text-[#5b5b66]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, dirección o servicio"
                aria-label="Buscar por nombre, dirección o servicio"
                className="w-full bg-transparent text-[14px] font-medium text-[#1c1c22] placeholder:text-[#8a8a95] focus:outline-none"
              />
            </label>

            <div
              role="group"
              aria-label="Modo de visualización"
              className="flex shrink-0 self-start rounded-[12px] bg-[#e6e7ee] p-1 sm:self-auto"
            >
              <button
                type="button"
                onClick={() => setViewMode("tarjetas")}
                aria-pressed={viewMode === "tarjetas"}
                className={cn(
                  "rounded-[9px] px-[18px] py-2 text-[13.5px] font-semibold transition",
                  viewMode === "tarjetas"
                    ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]"
                    : "text-[#6a6a74] hover:text-[#1c1c22]"
                )}
              >
                Tarjetas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("mapa")}
                aria-pressed={viewMode === "mapa"}
                className={cn(
                  "rounded-[9px] px-[18px] py-2 text-[13.5px] font-semibold transition",
                  viewMode === "mapa"
                    ? "bg-white text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)]"
                    : "text-[#6a6a74] hover:text-[#1c1c22]"
                )}
              >
                Mapa
              </button>
            </div>
          </div>
        </section>

        {/* Fila de filtros por servicio */}
        <section
          aria-label="Filtrar por servicio"
          className="flex items-center gap-[9px] overflow-x-auto px-4 pt-3 pb-1 md:px-7 md:pt-[14px] md:pb-0"
        >
          <button
            type="button"
            onClick={() => setServiceFilter(null)}
            aria-pressed={serviceFilter === null}
            className={cn(
              "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-[17px] py-[9px] text-[13px] font-semibold transition",
              serviceFilter === null
                ? "border-[#1c1c22] bg-[#1c1c22] text-white"
                : "border-[#e1e2ea] bg-white text-[#1c1c22] hover:border-[#c8cad6]"
            )}
          >
            Todos los servicios
          </button>

          {JAC_TALLER_FILTER_ORDER.map((id) => {
            const cfg = SERVICIOS_CENTRO_CONFIG[id];
            const active = serviceFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setServiceFilter(active ? null : id)}
                aria-pressed={active}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border py-1 pl-1 pr-[15px] text-[13px] font-semibold transition",
                  active
                    ? "border-[#1c1c22] bg-[#1c1c22] text-white"
                    : "border-[#e1e2ea] bg-white text-[#1c1c22] hover:border-[#c8cad6]"
                )}
              >
                <ServiceIconCircle id={id} size={30} />
                {cfg.label}
              </button>
            );
          })}
        </section>

        {/* Contenido principal */}
        {filteredCentros.length === 0 ? (
          <section className="px-4 py-8 md:px-7">
            <div className="rounded-[22px] bg-white p-8 text-center shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              <p className="text-[16px] font-bold text-[#1c1c22]">
                No se encontraron talleres con los criterios seleccionados.
              </p>
              <p className="mt-1.5 text-[13.5px] text-[#5b5b66]">
                Pruebe con otro término de búsqueda o muestre todos los servicios disponibles.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex h-11 items-center justify-center rounded-[14px] bg-[#1c1c22] px-5 text-[14px] font-semibold text-white"
              >
                Restablecer filtros
              </button>
            </div>
          </section>
        ) : viewMode === "mapa" && selected ? (
          <main className="grid grid-cols-1 gap-[18px] px-4 pt-4 pb-6 lg:h-[calc(100dvh-208px)] lg:min-h-[560px] lg:grid-cols-[330px_1fr] lg:px-7 lg:pb-[22px]">
            {/* Lista izquierda */}
            <aside
              aria-label="Lista de talleres"
              className="flex min-h-0 flex-col gap-3 lg:overflow-y-auto lg:pr-0.5"
            >
              {filteredCentros.map((centro) => {
                const isSelected = centro.id === selected.id;
                return (
                  <button
                    key={centro.id}
                    type="button"
                    onClick={() => setSelectedId(centro.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "w-full rounded-[18px] border-[1.5px] px-4 py-[15px] text-left shadow-[0_6px_20px_rgba(20,20,30,0.05)] transition",
                      isSelected
                        ? "border-[#1c1c22] bg-[#1c1c22] text-white"
                        : "border-transparent bg-white text-[#1c1c22] hover:border-[#e1e2ea]"
                    )}
                  >
                    <RatingStars
                      rating={centro.rating_promedio}
                      count={centro.rating_cantidad}
                      inverted={isSelected}
                    />
                    <h3 className="mt-[5px] text-[15.5px] font-bold leading-snug">
                      {centro.nombre}
                    </h3>
                    <p
                      className={cn(
                        "mt-[3px] text-[12.5px] leading-[1.35]",
                        isSelected ? "text-[#c9cad3]" : "text-[#5b5b66]"
                      )}
                    >
                      {centro.direccion}
                    </p>
                  </button>
                );
              })}
            </aside>

            {/* Ficha derecha */}
            <section className="grid min-h-0 grid-rows-[auto_1fr] gap-4">
              {/* Tarjeta principal + Mapa */}
              <div className="grid min-h-[236px] grid-cols-1 overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)] md:grid-cols-[1fr_300px] lg:grid-cols-[1fr_330px]">
                <div className="flex flex-col p-5 md:px-6 md:py-[22px]">
                  <span className="text-[11px] font-bold tracking-[0.16em] text-[#6a6a74]">
                    TALLER SELECCIONADO
                  </span>
                  <h2 className="mt-1.5 text-[22px] font-bold leading-tight tracking-[-0.03em] md:text-[25px]">
                    {selected.nombre}
                  </h2>
                  <div className="mt-[9px] flex items-start gap-2 text-[14px] leading-[1.4] text-[#3d3d46]">
                    <PinDuoIcon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#5b5b66]" />
                    <span>{selected.direccion}</span>
                  </div>
                  <div className="mt-[9px]">
                    <RatingStars
                      rating={selected.rating_promedio}
                      count={selected.rating_cantidad}
                    />
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2.5 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setCitaModalCentro(selected)}
                      className="inline-flex h-[46px] min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] bg-[#1c1c22] px-3.5 text-[14px] font-semibold text-white transition hover:bg-[#111116] sm:flex-none sm:gap-[9px] sm:px-5 sm:text-[14.5px] md:min-w-[160px]"
                    >
                      <CalendarDuoIcon className="h-[18px] w-[18px]" />
                      Solicitar cita
                    </button>
                    <a
                      href={buildMapsDirectionsUrl(selected.lat, selected.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-[46px] min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border-[1.5px] border-[#e1e2ea] bg-white px-3.5 text-[14px] font-semibold text-[#1c1c22] transition hover:border-[#1c1c22] sm:flex-none sm:gap-[9px] sm:px-5 sm:text-[14.5px] md:min-w-[160px]"
                    >
                      <NavDuoIcon className="h-[18px] w-[18px]" />
                      Cómo llegar
                    </a>
                  </div>
                </div>

                <div className="relative h-[220px] w-full overflow-hidden bg-[#aad3df] md:h-auto md:min-h-[236px]">
                  <JacServiceCenterMap
                    centros={filteredCentros}
                    selectedId={selected.id}
                    onSelect={setSelectedId}
                    className="z-0 h-full w-full"
                  />
                </div>
              </div>

              {/* Fila inferior: Servicios disponibles + Ubicación */}
              <div className="grid min-h-0 grid-cols-1 gap-4 md:grid-cols-[1fr_270px]">
                <div className="rounded-[22px] bg-white px-5 py-[18px] shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
                  <h3 className="text-[17px] font-bold tracking-[-0.01em]">
                    Servicios disponibles
                  </h3>
                  {selected.servicios.length > 0 ? (
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {selected.servicios.map((id) => {
                        const cfg = SERVICIOS_CENTRO_CONFIG[id];
                        if (!cfg) return null;
                        return (
                          <div
                            key={id}
                            className="flex flex-col items-center gap-[7px] rounded-[16px] bg-[#f7f8fb] px-2 py-3 text-center text-[13px] font-semibold text-[#1c1c22]"
                          >
                            <ServiceIconCircle id={id} size={44} />
                            <span>{cfg.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-3 text-[13.5px] text-[#5b5b66]">
                      Consulte los servicios directamente con este taller.
                    </p>
                  )}
                </div>

                <div className="flex flex-col rounded-[22px] bg-white px-5 py-[18px] shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
                  <h3 className="text-[17px] font-bold tracking-[-0.01em]">Ubicación</h3>

                  <div className="mt-3.5 flex items-center gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
                      <PinDuoIcon className="h-[21px] w-[21px]" />
                    </span>
                    <div>
                      <div className="text-[13.5px] font-bold">Ciudad</div>
                      <div className="mt-0.5 text-[12.5px] leading-[1.35] text-[#6a6a74]">
                        {selected.ciudad || "Porlamar"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
                      <LocateDuoIcon className="h-[21px] w-[21px]" />
                    </span>
                    <div>
                      <div className="text-[13.5px] font-bold">Distancia</div>
                      {selected.distanciaKm != null ? (
                        <div className="mt-0.5 text-[12.5px] leading-[1.35] text-[#1c1c22] font-semibold">
                          {formatDistanciaVe(selected.distanciaKm)}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={requestLocation}
                          disabled={locating}
                          className="mt-0.5 text-left text-[12.5px] leading-[1.35] text-[#6a6a74] underline decoration-[#d2d4df] underline-offset-2 hover:text-[#1c1c22] disabled:opacity-60"
                        >
                          {locating
                            ? "Calculando su ubicación…"
                            : geoStatus ?? "Active su ubicación para calcularla"}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 rounded-[14px] bg-[#f7f8fb] px-3 py-[11px] text-[12.5px] leading-[1.4] text-[#5b5b66] md:mt-auto">
                    Para conocer el horario de atención, comuníquese directamente con el taller.
                  </p>
                </div>
              </div>
            </section>
          </main>
        ) : (
          /* Vista Tarjetas (directorio de tarjetas grandes de la propuesta 2) */
          <main className="grid grid-cols-1 gap-[18px] px-4 pt-4 pb-8 md:grid-cols-2 lg:grid-cols-3 lg:px-7">
            {filteredCentros.map((centro) => (
              <article
                key={centro.id}
                className="flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
              >
                <div className="relative flex h-[156px] flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#eef0f6] to-[#e2e4ec] text-[#8a8c99]">
                  {centro.imagen_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={centro.imagen_url}
                      alt={centro.nombre}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <CityPlaceholderIcon className="h-12 w-12" />
                      <span className="text-[12px] font-semibold">Sin fotografía</span>
                    </>
                  )}
                  <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold text-[#1c1c22] shadow-sm">
                    <PinDuoIcon className="h-3.5 w-3.5 text-[#5b5b66]" />
                    {centro.ciudad || "Porlamar"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <RatingStars
                    rating={centro.rating_promedio}
                    count={centro.rating_cantidad}
                  />
                  <h3 className="mt-1.5 text-[17px] font-bold leading-snug text-[#1c1c22]">
                    {centro.nombre}
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.4] text-[#5b5b66]">
                    {centro.direccion}
                  </p>

                  <div className="mt-4 text-[11px] font-bold tracking-[0.12em] text-[#6a6a74]">
                    SERVICIOS
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5">
                    {centro.servicios.map((id) => {
                      const cfg = SERVICIOS_CENTRO_CONFIG[id];
                      if (!cfg) return null;
                      return (
                        <div
                          key={id}
                          className="flex items-center gap-2 text-[12.5px] font-semibold leading-tight text-[#1c1c22]"
                        >
                          <ServiceIconCircle id={id} size={32} />
                          <span>{cfg.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
                    <a
                      href={buildMapsDirectionsUrl(centro.lat, centro.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-[44px] items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-[#e1e2ea] bg-white px-3 text-[13.5px] font-semibold text-[#1c1c22] transition hover:border-[#1c1c22]"
                    >
                      <NavDuoIcon className="h-[17px] w-[17px]" />
                      Cómo llegar
                    </a>
                    <button
                      type="button"
                      onClick={() => setCitaModalCentro(centro)}
                      className="inline-flex h-[44px] items-center justify-center gap-2 rounded-[14px] bg-[#1c1c22] px-3 text-[13.5px] font-semibold text-white transition hover:bg-[#111116]"
                    >
                      <CalendarDuoIcon className="h-[17px] w-[17px]" />
                      Solicitar cita
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </main>
        )}
      </div>

      {/* Aviso honesto al pulsar «Solicitar cita» (no simula que se creó una cita) */}
      {citaModalCentro ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jac-solicitar-cita-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setCitaModalCentro(null)}
        >
          <div
            className="w-full max-w-md rounded-[22px] bg-white p-6 shadow-[0_18px_48px_rgba(20,20,30,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[11px] font-bold tracking-[0.16em] text-[#6a6a74]">
              SOLICITUD DE CITA
            </span>
            <h2
              id="jac-solicitar-cita-title"
              className="mt-1.5 text-[20px] font-bold tracking-[-0.02em] text-[#1c1c22]"
            >
              {citaModalCentro.nombre}
            </h2>
            <p className="mt-1 text-[13px] text-[#5b5b66]">
              {citaModalCentro.direccion}
            </p>
            <p className="mt-4 rounded-[14px] bg-[#f7f8fb] px-3.5 py-3 text-[13.5px] leading-[1.45] text-[#3d3d46]">
              La reserva directa desde esta pantalla aún no está disponible. Puede revisar sus
              citas programadas, consultar desde el chat de su vehículo o abrir la ruta hacia el
              taller.
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/app/timeline"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#1c1c22] px-4 text-[14px] font-semibold text-white transition hover:bg-[#111116]"
              >
                <CalendarDuoIcon className="h-[17px] w-[17px]" />
                Ir a Citas
              </Link>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {primaryVehiculoId ? (
                  <Link
                    href={`/app/vehiculos/${primaryVehiculoId}/chat`}
                    className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-[14px] border-[1.5px] border-[#e1e2ea] bg-white px-4 text-[13.5px] font-semibold text-[#1c1c22] transition hover:border-[#1c1c22]"
                  >
                    Chat del vehículo
                  </Link>
                ) : null}
                <a
                  href={buildMapsDirectionsUrl(citaModalCentro.lat, citaModalCentro.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border-[1.5px] border-[#e1e2ea] bg-white px-4 text-[13.5px] font-semibold text-[#1c1c22] transition hover:border-[#1c1c22]",
                    !primaryVehiculoId && "sm:col-span-2"
                  )}
                >
                  <NavDuoIcon className="h-[17px] w-[17px]" />
                  Cómo llegar
                </a>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCitaModalCentro(null)}
              className="mt-3 w-full rounded-[12px] py-2.5 text-[13.5px] font-semibold text-[#5b5b66] hover:bg-[#f3f4f8] hover:text-[#1c1c22]"
            >
              Cerrar
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
