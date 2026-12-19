import {
  deriveCitaEstado,
  deriveCitaRecommendation,
  extractIsoDateKey,
  formatCitaDateLong,
  stripJacBrand,
  type JacCategoriaChip,
  type JacCitaEstado,
} from "@/lib/brand/jac-citas";
import { getJacServiceTheme, type JacServiceId } from "@/lib/brand/jac-theme";
import type { RecordatorioUsuario } from "@/lib/data/vehicle-history";
import type { CategoriaSaludResumen, EstadoCategoriaValue } from "@/lib/vehicles/vehicle-health";

export type JacChatSuggestionIcon = "aceite" | "general" | "drop" | "hist";

export type JacChatSuggestion = {
  id: string;
  icon: JacChatSuggestionIcon;
  bg: string;
  fg: string;
  text: string;
};

export const JAC_CHAT_SUGERENCIAS: readonly JacChatSuggestion[] = [
  {
    id: "aceite",
    icon: "aceite",
    bg: "#fff3d8",
    fg: "#c48412",
    text: "¿Cuándo debo cambiar el aceite?",
  },
  {
    id: "pendientes",
    icon: "general",
    bg: "#eceef3",
    fg: "#5b5b66",
    text: "¿Qué mantenimientos tengo pendientes?",
  },
  {
    id: "color",
    icon: "drop",
    bg: "#e5f5f6",
    fg: "#0e7c86",
    text: "¿Cuál es el color de mi vehículo?",
  },
  {
    id: "historial",
    icon: "hist",
    bg: "#eee8fe",
    fg: "#5b3fd6",
    text: "Resuma mi historial de visitas",
  },
] as const;

export type JacPlanItem = {
  id: JacServiceId;
  label: string;
  detail: string;
  statusLabel: string;
  statusColor: string;
  bg: string;
  fg: string;
  estado: EstadoCategoriaValue | null;
};

export type JacChatCita = {
  id: string;
  fechaKey: string;
  kilometrajeObjetivo: number | null;
  tallerNombre: string | null;
  estado: JacCitaEstado;
  categoriasSugeridas: JacCategoriaChip[];
};

export type JacAddableService = {
  id: Exclude<JacServiceId, "cauchos">;
  chipLabel: string;
  phrase: string;
  buttonLabel: string;
};

export const JAC_ADDABLE_SERVICES: readonly JacAddableService[] = [
  {
    id: "neumaticos",
    chipLabel: "Neumáticos",
    phrase: "la rotación de neumáticos",
    buttonLabel: "Rotación de neumáticos",
  },
  {
    id: "aceite",
    chipLabel: "Aceite",
    phrase: "el cambio de aceite",
    buttonLabel: "Cambio de aceite",
  },
  {
    id: "bateria",
    chipLabel: "Batería",
    phrase: "la revisión de batería",
    buttonLabel: "Revisión de batería",
  },
  {
    id: "frenos",
    chipLabel: "Frenos",
    phrase: "la revisión de frenos",
    buttonLabel: "Revisión de frenos",
  },
  {
    id: "alineacion",
    chipLabel: "Alineación",
    phrase: "la alineación y balanceo",
    buttonLabel: "Alineación y balanceo",
  },
  {
    id: "fluidos",
    chipLabel: "Fluidos",
    phrase: "la revisión de fluidos",
    buttonLabel: "Revisión de fluidos",
  },
] as const;

export function getJacChatGreeting(hour: number, nombre: string): string {
  const saludo =
    hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const cleanName = nombre.trim();
  return cleanName ? `${saludo}, ${cleanName}` : saludo;
}

const PLAN_PRIORITY: Record<EstadoCategoriaValue, number> = {
  critico: 0,
  atencion: 1,
  bien: 2,
};

const PLAN_CATEGORY_ORDER: readonly string[] = [
  "bateria",
  "neumaticos",
  "aceite",
  "frenos",
  "alineacion",
  "fluidos",
  "general",
];

function mapPlanStatus(estado: EstadoCategoriaValue | null): {
  label: string;
  color: string;
} {
  if (estado === "critico") {
    return { label: "Requiere atención", color: "#c45a12" };
  }
  if (estado === "atencion") {
    return { label: "Próximo", color: "#3b5bdb" };
  }
  if (estado === "bien") {
    return { label: "En orden", color: "#2f7d4a" };
  }
  return { label: "Sin registros", color: "#6a6a74" };
}

function defaultDetailForEstado(
  estado: EstadoCategoriaValue | null,
  fechaRevision: string | null
): string {
  if (estado === "critico") {
    return fechaRevision
      ? `Revisión prioritaria · registrado el ${fechaRevision}`
      : "Programar revisión con su concesionario";
  }
  if (estado === "atencion") {
    return fechaRevision
      ? `Próximo servicio recomendado · revisado el ${fechaRevision}`
      : "Servicio recomendado próximamente";
  }
  if (estado === "bien") {
    return fechaRevision
      ? `Sin novedades · revisado el ${fechaRevision}`
      : "En condiciones adecuadas";
  }
  return "Sin revisión registrada en taller";
}

function toJacServiceId(id: string): JacServiceId {
  if (
    id === "aceite" ||
    id === "neumaticos" ||
    id === "cauchos" ||
    id === "frenos" ||
    id === "bateria" ||
    id === "alineacion" ||
    id === "fluidos"
  ) {
    return id === "cauchos" ? "neumaticos" : id;
  }
  return "general";
}

export function buildJacMaintenancePlanItems(
  categorias: CategoriaSaludResumen[]
): JacPlanItem[] {
  const withStatus = categorias.filter((c) => c.estado != null);
  const source = withStatus.length > 0 ? withStatus : categorias;

  const sorted = [...source].sort((a, b) => {
    const pa = a.estado != null ? PLAN_PRIORITY[a.estado] : 3;
    const pb = b.estado != null ? PLAN_PRIORITY[b.estado] : 3;
    if (pa !== pb) return pa - pb;
    const ia = PLAN_CATEGORY_ORDER.indexOf(a.id);
    const ib = PLAN_CATEGORY_ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return sorted.slice(0, 4).map((cat) => {
    const serviceId = toJacServiceId(cat.id);
    const theme = getJacServiceTheme(serviceId);
    const status = mapPlanStatus(cat.estado);
    const cleanNote = cat.notas ? stripJacBrand(cat.notas) : "";
    return {
      id: serviceId,
      label: cat.label,
      detail: cleanNote || defaultDetailForEstado(cat.estado, cat.fechaRevision),
      statusLabel: status.label,
      statusColor: status.color,
      bg: theme.bg,
      fg: theme.fg,
      estado: cat.estado,
    };
  });
}

export function buildJacChatCita(params: {
  recordatorio: RecordatorioUsuario | null;
  tallerNombre: string | null;
  todayKey: string;
  categorias: CategoriaSaludResumen[];
}): JacChatCita | null {
  const { recordatorio, tallerNombre, todayKey, categorias } = params;
  if (!recordatorio) return null;

  const fechaKey = extractIsoDateKey(recordatorio.fecha_programada);
  if (!fechaKey) return null;

  const { categoriasSugeridas } = deriveCitaRecommendation(categorias);
  const cleanTaller = tallerNombre ? stripJacBrand(tallerNombre) || tallerNombre : null;

  return {
    id: recordatorio.id,
    fechaKey,
    kilometrajeObjetivo: recordatorio.kilometraje_objetivo,
    tallerNombre: cleanTaller,
    estado: deriveCitaEstado(fechaKey, todayKey),
    categoriasSugeridas,
  };
}

export function buildJacAppointmentPrompt(
  vehiculoNombre: string,
  cita: JacChatCita
): string {
  const fechaLarga = formatCitaDateLong(cita.fechaKey);
  const estadoTexto =
    cita.estado === "confirmada" ? "confirmada" : "pendiente por confirmar";
  return `Su ${vehiculoNombre} tiene una cita ${estadoTexto} para el ${fechaLarga}. ¿Desea mantenerla o prefiere otra fecha?`;
}

function normalizeQuery(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function shouldShowMaintenancePlanCard(userText: string): boolean {
  const q = normalizeQuery(userText);
  return (
    /mantenimient/.test(q) ||
    /pendiente/.test(q) ||
    /plan de/.test(q) ||
    /que debo revisar/.test(q) ||
    /estado de mi/.test(q) ||
    /proximo servicio/.test(q) ||
    /bateria|neumatico|aceite|freno/.test(q)
  );
}

export function shouldShowAppointmentCard(userText: string): boolean {
  const q = normalizeQuery(userText);
  return (
    /\bcita\b|\bcitas\b/.test(q) ||
    /proxima visita/.test(q) ||
    /reprogramar/.test(q) ||
    /agendar/.test(q) ||
    /recordatorio/.test(q)
  );
}
