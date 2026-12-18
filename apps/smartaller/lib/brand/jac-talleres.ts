import { SERVICIOS_CENTRO_CONFIG } from "@/lib/service-centers/constants";
import type {
  CentroServicio,
  CentroServicioConDistancia,
  ServicioCentroId,
} from "@/lib/service-centers/types";

export const JAC_TALLER_FILTER_ORDER: readonly ServicioCentroId[] = [
  "aceite",
  "filtros",
  "neumaticos",
  "bateria",
  "alineacion",
  "escaner",
] as const;

export const JAC_TALLER_SERVICE_THEME: Record<
  ServicioCentroId,
  { bg: string; fg: string }
> = {
  aceite: { bg: "#fff3d8", fg: "#c48412" },
  filtros: { bg: "#e5f5f6", fg: "#0e7c86" },
  neumaticos: { bg: "#e8eefe", fg: "#3b5bdb" },
  bateria: { bg: "#e6f6ec", fg: "#1f8a4c" },
  alineacion: { bg: "#eee8fe", fg: "#5b3fd6" },
  escaner: { bg: "#e9edf5", fg: "#33456b" },
  balanceo: { bg: "#fde8ea", fg: "#c8141c" },
  limpieza_inyectores: { bg: "#e7f6ef", fg: "#0f8a5f" },
};

export function getJacTallerServiceTheme(id: ServicioCentroId): {
  bg: string;
  fg: string;
} {
  return JAC_TALLER_SERVICE_THEME[id] ?? { bg: "#eceef3", fg: "#5b5b66" };
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filterCentrosServicio<T extends CentroServicio>(
  centros: T[],
  query: string,
  serviceFilter: ServicioCentroId | null
): T[] {
  const normalizedQuery = normalizeSearchText(query);

  return centros.filter((centro) => {
    if (serviceFilter && !centro.servicios.includes(serviceFilter)) {
      return false;
    }
    if (!normalizedQuery) return true;

    const haystacks = [
      centro.nombre,
      centro.direccion,
      centro.ciudad ?? "",
      ...centro.servicios.map((id) => SERVICIOS_CENTRO_CONFIG[id]?.label ?? id),
    ];

    return haystacks.some((item) =>
      normalizeSearchText(item).includes(normalizedQuery)
    );
  });
}

export function formatCentroCountSubtitle(
  centros: Pick<CentroServicio, "ciudad">[]
): string {
  const count = centros.length;
  if (count === 0) return "No se encontraron centros de servicio";

  const cities = Array.from(
    new Set(
      centros
        .map((c) => c.ciudad?.trim())
        .filter((c): c is string => Boolean(c))
    )
  );
  const noun = count === 1 ? "centro de servicio" : "centros de servicio";

  if (cities.length === 1) {
    return `${count} ${noun} en ${cities[0]}`;
  }
  return `${count} ${noun}`;
}

export function formatRatingDecimal(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

export function formatResenasLabel(cantidad: number): string {
  if (cantidad <= 0) return "Sin reseñas";
  if (cantidad === 1) return "(1 reseña)";
  return `(${cantidad} reseñas)`;
}

export function formatDistanciaVe(km: number | null): string {
  if (km == null) return "";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

export function getOwnerAvatarInitial(
  fullName?: string | null,
  email?: string | null
): string {
  const source = (fullName?.trim() || email?.trim() || "C").trim();
  const first = source.charAt(0).toUpperCase();
  return first || "C";
}

export function pickSelectedCentro(
  centros: CentroServicioConDistancia[],
  selectedId: string | null
): CentroServicioConDistancia | null {
  if (centros.length === 0) return null;
  if (selectedId) {
    const found = centros.find((c) => c.id === selectedId);
    if (found) return found;
  }
  return centros[0] ?? null;
}
