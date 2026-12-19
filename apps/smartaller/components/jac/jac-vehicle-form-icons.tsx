import type { ReactNode } from "react";
import type { TipoVehiculo } from "@/lib/vehicles/types";

/**
 * Iconos duotono de la pantalla JAC «Añadir vehículo» (propuesta 3, «Ficha del vehículo»).
 * Tomados del mockup aprobado. Usan currentColor. Solo se usan en componentes JAC.
 */

const LN = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const THIN = { ...LN, strokeWidth: 2 } as const;
const SOFT = { fill: "currentColor", opacity: 0.22, stroke: "none" } as const;
const SOLID = { fill: "currentColor", stroke: "none" } as const;

const VEHICLE: Record<TipoVehiculo, ReactNode> = {
  auto: (
    <>
      <path {...SOFT} d="M10 34l4.5-12A5 5 0 0 1 19.2 19h25.6a5 5 0 0 1 4.7 3l4.5 12v12a3 3 0 0 1-3 3h-3v-4H16v4h-3a3 3 0 0 1-3-3z" />
      <path {...LN} d="M10 34l4.5-12A5 5 0 0 1 19.2 19h25.6a5 5 0 0 1 4.7 3l4.5 12v12a3 3 0 0 1-3 3h-3v-4H16v4h-3a3 3 0 0 1-3-3z" />
      <path {...LN} d="M10 34h44" />
      <path {...SOLID} d="M17.5 31l2.6-7a2 2 0 0 1 1.9-1.3h20a2 2 0 0 1 1.9 1.3l2.6 7z" />
      <circle {...SOLID} cx="18" cy="39.5" r="2.4" />
      <circle {...SOLID} cx="46" cy="39.5" r="2.4" />
    </>
  ),
  moto: (
    <>
      <circle {...SOFT} cx="15" cy="42" r="9" />
      <circle {...SOFT} cx="49" cy="42" r="9" />
      <circle {...LN} cx="15" cy="42" r="9" />
      <circle {...LN} cx="49" cy="42" r="9" />
      <circle {...SOLID} cx="15" cy="42" r="2.6" />
      <circle {...SOLID} cx="49" cy="42" r="2.6" />
      <path {...LN} d="M15 42l9-14h10l7 14" />
      <path {...LN} d="M24 28l-3-6h-5" />
      <path {...LN} d="M34 28l6-9h6" />
      <path {...SOFT} d="M27 22h13l3 6H24z" />
      <path {...LN} d="M27 22h13l3 6H24z" />
      <path {...THIN} d="M41 42h-9" />
    </>
  ),
  bicicleta: (
    <>
      <circle {...SOFT} cx="15" cy="42" r="9.5" />
      <circle {...SOFT} cx="49" cy="42" r="9.5" />
      <circle {...LN} cx="15" cy="42" r="9.5" />
      <circle {...LN} cx="49" cy="42" r="9.5" />
      <circle {...SOLID} cx="15" cy="42" r="2.2" />
      <circle {...SOLID} cx="49" cy="42" r="2.2" />
      <path {...LN} d="M15 42l9-16h14l11 16" />
      <path {...LN} d="M24 26l7 16H15" />
      <path {...LN} d="M31 42l7-16" />
      <path {...LN} d="M21 22h6" />
      <path {...LN} d="M36 20h7l-2 6" />
    </>
  ),
  patinete: (
    <>
      <path {...SOFT} d="M14 44h30a6 6 0 0 0 6-6v-2H20z" />
      <path {...LN} d="M16 46h28a6 6 0 0 0 6-6" />
      <path {...LN} d="M46 36l-6-22h-7" />
      <circle {...LN} cx="14" cy="48" r="5" />
      <circle {...LN} cx="50" cy="48" r="5" />
      <circle {...SOLID} cx="14" cy="48" r="1.8" />
      <circle {...SOLID} cx="50" cy="48" r="1.8" />
      <path {...SOLID} d="M27 12l-6 10h5l-2 8 8-11h-5z" />
    </>
  ),
  tractor: (
    <>
      <circle {...SOFT} cx="44" cy="42" r="12" />
      <circle {...SOFT} cx="17" cy="46" r="7" />
      <circle {...LN} cx="44" cy="42" r="12" />
      <circle {...LN} cx="17" cy="46" r="7" />
      <circle {...SOLID} cx="44" cy="42" r="4" />
      <circle {...SOLID} cx="17" cy="46" r="2.2" />
      <path {...SOFT} d="M26 16h14v16h10v6H22V24h4z" />
      <path {...LN} d="M26 16h14v16h12v8" />
      <path {...LN} d="M26 16v16H10v8" />
      <path {...LN} d="M40 24h6" />
      <path {...THIN} d="M14 32v-8" />
    </>
  ),
  maquinaria_pesada: (
    <>
      <path {...SOFT} d="M6 18h32v28H6z" />
      <path {...LN} d="M6 18h32v28H6z" />
      <path {...LN} d="M38 28h10l8 9v9H38z" />
      <path {...SOLID} d="M41 31h6l5 6h-11z" />
      <circle {...LN} cx="17" cy="47" r="5" />
      <circle {...LN} cx="47" cy="47" r="5" />
      <circle {...SOLID} cx="17" cy="47" r="1.8" />
      <circle {...SOLID} cx="47" cy="47" r="1.8" />
    </>
  ),
  jumbo: (
    <>
      <rect {...SOFT} x="8" y="12" width="48" height="36" rx="6" />
      <rect {...LN} x="8" y="12" width="48" height="36" rx="6" />
      <path {...SOLID} d="M13 19a2 2 0 0 1 2-2h34a2 2 0 0 1 2 2v9H13z" />
      <path {...THIN} d="M32 17v9" />
      <path {...LN} d="M8 36h48" />
      <circle {...LN} cx="18" cy="49" r="4.5" />
      <circle {...LN} cx="46" cy="49" r="4.5" />
      <circle {...SOLID} cx="18" cy="49" r="1.6" />
      <circle {...SOLID} cx="46" cy="49" r="1.6" />
      <rect {...SOLID} x="13" y="39" width="6" height="3" rx="1" />
      <rect {...SOLID} x="45" y="39" width="6" height="3" rx="1" />
    </>
  ),
};

export function JacVehicleTypeDuoIcon({ tipo, className }: { tipo: TipoVehiculo; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      {VEHICLE[tipo] ?? VEHICLE.auto}
    </svg>
  );
}

export type JacFieldIconName =
  | "modelo"
  | "placa"
  | "marca"
  | "alias"
  | "color"
  | "km"
  | "codigo"
  | "lock";

const DS = { fill: "currentColor", opacity: 0.28 } as const;
const DP = { fill: "currentColor" } as const;

const FIELD: Record<JacFieldIconName, ReactNode> = {
  alias: (
    <>
      <path {...DS} d="M3.6 11.4V5.2a1.6 1.6 0 0 1 1.6-1.6h6.2a1.6 1.6 0 0 1 1.1.5l7.4 7.4a1.6 1.6 0 0 1 0 2.3l-6.1 6.1a1.6 1.6 0 0 1-2.3 0l-7.4-7.4a1.6 1.6 0 0 1-.5-1.1z" />
      <circle {...DP} cx="7.6" cy="7.6" r="1.7" />
    </>
  ),
  marca: (
    <>
      <path {...DS} d="M12 3.2l7.4 2.6v5.4c0 4.4-3 8.1-7.4 9.6-4.4-1.5-7.4-5.2-7.4-9.6V5.8z" />
      <path {...DP} d="M8.2 14.6l1.5-5.2 2.3 2.6 2.3-2.6 1.5 5.2z" />
    </>
  ),
  modelo: (
    <>
      <path {...DS} d="M3.2 13.2 5 8.4A2.4 2.4 0 0 1 7.25 6.8h9.5A2.4 2.4 0 0 1 19 8.4l1.8 4.8v3.9a1 1 0 0 1-1 1h-1.3v-1.6H5.5v1.6H4.2a1 1 0 0 1-1-1z" />
      <path {...DP} d="M6.3 12.4 7.4 9.3a.9.9 0 0 1 .85-.6h7.5a.9.9 0 0 1 .85.6l1.1 3.1z" />
      <circle {...DP} cx="7" cy="15" r="1.2" />
      <circle {...DP} cx="17" cy="15" r="1.2" />
    </>
  ),
  color: (
    <>
      <path {...DS} d="M12 3.4c0 0 6.4 7 6.4 11a6.4 6.4 0 0 1-12.8 0c0-4 6.4-11 6.4-11z" />
      <path {...DP} d="M12 3.4c0 0 6.4 7 6.4 11a6.4 6.4 0 0 1-6.4 6.4z" />
    </>
  ),
  placa: (
    <>
      <rect {...DS} x="2.8" y="6.2" width="18.4" height="11.6" rx="2.2" />
      <rect {...DP} x="5.4" y="10.2" width="3" height="3.4" rx=".7" />
      <rect {...DP} x="10.5" y="10.2" width="3" height="3.4" rx=".7" />
      <rect {...DP} x="15.6" y="10.2" width="3" height="3.4" rx=".7" />
    </>
  ),
  km: (
    <>
      <path {...DS} d="M3.6 16.4a8.4 8.4 0 1 1 16.8 0v1.4a1.4 1.4 0 0 1-1.4 1.4H5a1.4 1.4 0 0 1-1.4-1.4z" />
      <path {...DP} d="M12.9 15.6 16.4 10a.9.9 0 0 0-1.5-.9l-3.6 5.4a1.4 1.4 0 1 0 1.6 1.1z" />
    </>
  ),
  codigo: (
    <>
      <circle {...DS} cx="8.4" cy="12" r="4.6" />
      <path {...DP} d="M12.6 10.8h8.2v2.4h-1.8v2.6h-2.4v-2.6h-4z" />
      <circle cx="8.4" cy="12" r="1.6" fill="#fff" />
    </>
  ),
  lock: (
    <>
      <rect {...DS} x="5" y="10.4" width="14" height="9.6" rx="2.2" />
      <path d="M8 10.4V8a4 4 0 0 1 8 0v2.4" fill="none" stroke="currentColor" strokeWidth={1.8} />
      <circle {...DP} cx="12" cy="15.2" r="1.4" />
    </>
  ),
};

export function JacFieldDuoIcon({ name, className }: { name: JacFieldIconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      {FIELD[name]}
    </svg>
  );
}

export function JacChevronIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      <path
        d="M9 6.5 15 12 9 17.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
