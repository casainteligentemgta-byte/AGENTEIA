import { formatCaracasLongDate, formatJacTallerNombre } from "@/lib/brand/jac-taller-inicio";
import { INDUSTRIA_LABELS, type TipoIndustria } from "@/lib/platform/types";

export type JacConfigSeccion = "datos" | "industria" | "telegram" | "panel";

export const JAC_CONFIG_SECCIONES: {
  id: JacConfigSeccion;
  titulo: string;
  subtitulo: string;
}[] = [
  { id: "datos", titulo: "Datos del taller", subtitulo: "Nombre visible en el panel" },
  { id: "industria", titulo: "Tipo de industria", subtitulo: "Protocolo de revisión" },
  { id: "telegram", titulo: "Vincular Telegram", subtitulo: "Pendiente de vincular" },
  { id: "panel", titulo: "Panel de recepción", subtitulo: "Pantalla de recepción" },
];

export type JacIndustriaOpcion = {
  value: TipoIndustria;
  label: string;
  descripcion: string;
};

/**
 * Opciones de tipo de industria visibles en la versión JAC. Por decisión
 * aprobada no se ofrece «Tienda de bicicletas»; SmartTaller conserva las tres.
 */
export const JAC_INDUSTRIA_OPCIONES: JacIndustriaOpcion[] = [
  { value: "concesionario", label: INDUSTRIA_LABELS.concesionario, descripcion: "Revisión de automóviles" },
  { value: "constructora", label: INDUSTRIA_LABELS.constructora, descripcion: "Revisión de maquinaria" },
];

export type JacConfiguracionData = {
  tallerNombre: string;
  tipoIndustria: TipoIndustria;
  telegramVinculado: boolean;
  codigoVinculo: string | null;
  panelUrl: string;
  fechaLarga: string;
};

export function buildJacConfiguracionData(params: {
  nombre?: string | null;
  tipoIndustria?: TipoIndustria | null;
  telegramChatId?: number | null;
  codigoVinculo?: string | null;
  panelUrl: string;
  now?: Date;
}): JacConfiguracionData {
  return {
    tallerNombre: formatJacTallerNombre(params.nombre ?? null),
    tipoIndustria: params.tipoIndustria ?? "concesionario",
    telegramVinculado: params.telegramChatId != null,
    codigoVinculo: params.codigoVinculo?.trim() ? params.codigoVinculo.trim() : null,
    panelUrl: params.panelUrl,
    fechaLarga: formatCaracasLongDate(params.now ?? new Date()),
  };
}

export type JacConfigEstado = {
  id: JacConfigSeccion;
  titulo: string;
  completado: boolean;
};

/** Estado de cada ajuste, calculado solo con los datos existentes del taller. */
export function buildJacConfigEstados(data: {
  tallerNombre: string;
  tipoIndustria: TipoIndustria | null;
  telegramVinculado: boolean;
}): JacConfigEstado[] {
  return [
    { id: "datos", titulo: "Datos del taller", completado: data.tallerNombre.trim().length > 0 },
    { id: "industria", titulo: "Tipo de industria", completado: data.tipoIndustria != null },
    { id: "telegram", titulo: "Vincular Telegram", completado: data.telegramVinculado },
    { id: "panel", titulo: "Panel de recepción", completado: true },
  ];
}

export function countJacConfigCompletados(estados: JacConfigEstado[]): number {
  return estados.filter((e) => e.completado).length;
}

export function jacConfigPorcentaje(completados: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((completados / total) * 100);
}

function listar(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " y " + items[items.length - 1];
}

/** Título y descripción formal («usted») del encabezado de progreso. */
export function buildJacConfigProgresoTexto(estados: JacConfigEstado[]): {
  titulo: string;
  detalle: string;
} {
  const total = estados.length;
  const hechos = countJacConfigCompletados(estados);
  const pendientes = estados.filter((e) => !e.completado).map((e) => e.titulo);
  if (pendientes.length === 0) {
    return {
      titulo: "Su configuración está completa",
      detalle: "Ha completado los " + total + " ajustes disponibles.",
    };
  }
  const titulo =
    hechos >= total - 1 ? "Su configuración está casi completa" : "Complete la configuración de su taller";
  const falta =
    pendientes.length === 1
      ? "Solo falta " + pendientes[0].charAt(0).toLowerCase() + pendientes[0].slice(1) + " para terminar."
      : "Faltan " + pendientes.length + " ajustes: " + listar(pendientes) + ".";
  return {
    titulo,
    detalle: "Ha completado " + hechos + " de los " + total + " ajustes disponibles. " + falta,
  };
}

/** Primera sección pendiente, para el botón principal del progreso. */
export function primeraSeccionPendiente(estados: JacConfigEstado[]): JacConfigSeccion | null {
  return estados.find((e) => !e.completado)?.id ?? null;
}

export function buildJacTelegramComando(codigo: string | null): string {
  return "/vincular " + (codigo ?? "");
}

/**
 * En la vista previa con datos de ejemplo no se muestra ningún código ni
 * identificador real: el código y el identificador del taller van ocultos.
 */
export function maskJacConfigPreview(data: JacConfiguracionData): JacConfiguracionData {
  return {
    ...data,
    codigoVinculo: "••••••••",
    panelUrl: data.panelUrl.replace(/\/presidencia\/[^/?#]+/, "/presidencia/••••••••"),
  };
}

export function buildJacConfiguracionDemoData(): JacConfiguracionData {
  return maskJacConfigPreview(
    buildJacConfiguracionData({
      nombre: "Concesionario Caracas",
      tipoIndustria: "concesionario",
      telegramChatId: null,
      codigoVinculo: null,
      panelUrl: "https://ejemplo.invalid/presidencia/demo",
      now: new Date("2026-12-23T16:00:00Z"),
    })
  );
}
