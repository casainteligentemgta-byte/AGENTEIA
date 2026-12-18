import type { ReactNode } from "react";

/**
 * Iconos de categoría JAC, «Opción 3, variante mejorada en duotono» (aprobada por Luis).
 * viewBox 0 0 64 64. Usan currentColor: el color y el fondo del círculo vienen del tema
 * de servicio (lib/brand/jac-theme.ts / lib/brand/jac-talleres.ts). Solo se usan en componentes JAC.
 */

const PATHS: Record<string, ReactNode> = {
  aceite: (
    <>
      <path d="M17 23h20l11 9v21a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V28a5 5 0 0 1 5-5z" fill="currentColor" opacity={0.22} stroke="none"/>
      <path d="M17 23h20l11 9v21a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V28a5 5 0 0 1 5-5z" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M37 23l11 9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M22 18h11v5H22z" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M20 30.5l11 8.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M19 51h13" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M49 35c0 0 6 7.5 6 11.8a6 6 0 0 1-12 0c0-4.3 6-11.8 6-11.8z" fill="currentColor" stroke="none"/>
      <path d="M17 8c0 0 2.6 3.2 2.6 5a2.6 2.6 0 0 1-5.2 0c0-1.8 2.6-5 2.6-5zM26 5c0 0 2.3 2.8 2.3 4.4a2.3 2.3 0 0 1-4.6 0c0-1.6 2.3-4.4 2.3-4.4z" fill="currentColor" stroke="none"/>
    </>
  ),
  neumaticos: (
    <>
      <rect x="19" y="7" width="26" height="50" rx="8" fill="currentColor" opacity={0.22} stroke="none"/>
      <rect x="19" y="7" width="26" height="50" rx="8" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/><path d="M32.0 9.5V54.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M26.28 9.5V54.5M37.72 9.5V54.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M25.78 14.6L32.0 12.0L38.22 14.6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M25.78 21.6L32.0 19.0L38.22 21.6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M25.78 28.6L32.0 26.0L38.22 28.6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M25.78 35.6L32.0 33.0L38.22 35.6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M25.78 42.6L32.0 40.0L38.22 42.6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/><path d="M25.78 49.6L32.0 47.0L38.22 49.6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M22 12c1-1 2-1.5 3-1.5M42 12c-1-1-2-1.5-3-1.5M22 52c1 1 2 1.5 3 1.5M42 52c-1 1-2 1.5-3 1.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  frenos: (
    <>
      <circle cx="30" cy="32" r="22" fill="currentColor" opacity={0.22} stroke="none"/>
      <circle cx="30" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="30" cy="32" r="14" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="30" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M30 10v6M30 48v6M8 32h6M46 32h-3M14.5 16.5l4 4M41.5 43.5l4 4M14.5 47.5l4-4M41.5 20.5l4-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M44 12h9a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4h-9a2 2 0 0 1-2-2V44c3.5-3 5.5-7.5 5.5-12S45.5 23 42 20v-6a2 2 0 0 1 2-2z" fill="currentColor" stroke="none"/>
    </>
  ),
  bateria: (
    <>
      <rect x="8" y="20" width="48" height="33" rx="4" fill="currentColor" opacity={0.22} stroke="none"/>
      <rect x="8" y="20" width="48" height="33" rx="4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="14" y="13" width="8" height="7" rx="1.5" fill="currentColor" stroke="none"/>
      <rect x="42" y="13" width="8" height="7" rx="1.5" fill="currentColor" stroke="none"/>
      <path d="M8 39h48v10a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" opacity={0.55} fill="currentColor" stroke="none"/>
      <path d="M34 24l-9 14h6l-2 11 10-15h-6z" fill="currentColor" stroke="none"/>
      <path d="M15 29h5M17.5 26.5v5M44 29h5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  alineacion: (
    <>
      <rect x="9" y="17" width="11" height="28" rx="4" transform="rotate(-10 14.5 31)" fill="currentColor" opacity={0.22} stroke="none"/>
      <rect x="9" y="17" width="11" height="28" rx="4" transform="rotate(-10 14.5 31)" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="44" y="17" width="11" height="28" rx="4" transform="rotate(10 49.5 31)" fill="currentColor" opacity={0.22} stroke="none"/>
      <rect x="44" y="17" width="11" height="28" rx="4" transform="rotate(10 49.5 31)" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12.5 9v46M51.5 9v46" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3"/>
      <path d="M21 31h22" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M24 52h16M27 49l-3 3 3 3M37 49l3 3-3 3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M11 24l7 1.2M10.5 30l7 1.2M10 36l7 1.2M53 24l-7 1.2M53.5 30l-7 1.2M54 36l-7 1.2" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  fluidos: (
    <>
      <path d="M14 17h30a4 4 0 0 1 4 4v30a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V21a4 4 0 0 1 4-4z" fill="currentColor" opacity={0.22} stroke="none"/>
      <path d="M14 17h30a4 4 0 0 1 4 4v30a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V21a4 4 0 0 1 4-4z" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M22 10h13v7H22z" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path opacity={0.6} d="M10 39c5-3 9-3 14 0s9 3 14 0 7-2 10 0v12a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="currentColor" stroke="none"/>
      <path d="M16 27h6M16 32h4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M54 12c0 0 4 5 4 7.6a4 4 0 0 1-8 0c0-2.6 4-7.6 4-7.6zM55 28c0 0 3 3.7 3 5.7a3 3 0 0 1-6 0c0-2 3-5.7 3-5.7z" fill="currentColor" stroke="none"/>
    </>
  ),
  filtros: (
    <>
      <path d="M10 12h44L38 32v18l-12 6V32z" fill="currentColor" opacity={0.22} stroke="none"/>
      <path d="M10 12h44L38 32v18l-12 6V32z" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M18 19h28" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  escaner: (
    <>
      <rect x="18" y="10" width="28" height="44" rx="5" fill="currentColor" opacity={0.22} stroke="none"/>
      <rect x="18" y="10" width="28" height="44" rx="5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="24" y="17" width="16" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="32" cy="38" r="3" fill="currentColor" stroke="none"/>
      <path d="M27 46h10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10 22v-6a6 6 0 0 1 6-6h6M42 10h6a6 6 0 0 1 6 6v6M54 42v6a6 6 0 0 1-6 6h-6M22 54h-6a6 6 0 0 1-6-6v-6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  balanceo: (
    <>
      <circle cx="32" cy="32" r="23" fill="currentColor" opacity={0.22} stroke="none"/>
      <circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="32" cy="32" r="4" fill="currentColor" stroke="none"/>
      <rect x="27" y="12" width="10" height="5" rx="1.5" fill="currentColor" stroke="none"/>
      <path d="M32 18v10M32 36v10M18 32h10M36 32h10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  limpieza_inyectores: (
    <>
      <path d="M24 22h16v22l-4 4v8h-8v-8l-4-4z" fill="currentColor" opacity={0.22} stroke="none"/>
      <path d="M22 10h20v6H22zM26 16h12v6H26zM24 22h16v22l-4 4v8h-8v-8l-4-4z" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M32 56v4M26 57l-2 4M38 57l2 4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
};

const GENERAL_WRENCH_24 = (
  <>
    <path
      d="M20.3 8.2a5.2 5.2 0 0 1-6.9 4.85L7.1 19.35a2.15 2.15 0 0 1-3.04-3.04l6.3-6.3A5.2 5.2 0 0 1 15.8 3.7l-2.15 2.15 3.3 3.3 2.15-2.15c.4.68.6 1.45.6 2.2z"
      fill="currentColor"
      opacity={0.28}
    />
    <path
      d="M7.35 18.05 13.5 11.9a4 4 0 0 0 1.15-2.55L16.9 11.6 8.6 19.9a.9.9 0 0 1-1.25-1.25z"
      fill="currentColor"
    />
  </>
);

export function hasJacCategoryIcon(id: string): boolean {
  return id === "cauchos" || id === "general" || id in PATHS;
}

export function JacCategoryIcon({ id, className }: { id: string; className?: string }) {
  if (id === "general") {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        aria-hidden="true"
        focusable="false"
        style={{ overflow: "visible" }}
      >
        {GENERAL_WRENCH_24}
      </svg>
    );
  }
  const content = PATHS[id === "cauchos" ? "neumaticos" : id];
  if (!content) return null;
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ overflow: "visible" }}
    >
      {content}
    </svg>
  );
}
