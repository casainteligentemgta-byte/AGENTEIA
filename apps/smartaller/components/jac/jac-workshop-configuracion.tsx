"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Info,
  Link as LinkIcon,
  Loader2,
  Lock,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  regenerarCodigoAction,
  updateNombreTallerAction,
  updateTipoIndustriaAction,
} from "@/app/actions/taller";
import type { TipoIndustria } from "@/lib/platform/types";
import { INDUSTRIA_LABELS } from "@/lib/platform/types";
import {
  buildJacConfigEstados,
  buildJacConfigProgresoTexto,
  buildJacTelegramComando,
  countJacConfigCompletados,
  JAC_CONFIG_SECCIONES,
  JAC_INDUSTRIA_OPCIONES,
  jacConfigPorcentaje,
  primeraSeccionPendiente,
  type JacConfigSeccion,
  type JacConfiguracionData,
} from "@/lib/brand/jac-taller-configuracion";

type Props = {
  data: JacConfiguracionData;
  previewMode?: boolean;
};

const CARD = "rounded-[20px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]";
const BTN_DARK =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1c1c22] px-4 text-[13px] font-bold text-white transition hover:bg-[#2a2a31] disabled:opacity-60";
const BTN_OUTLINE =
  "inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#e1e3ea] bg-white px-3.5 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f8f9fc] disabled:opacity-60";
const LABEL = "block text-[11.5px] font-bold tracking-[0.02em] text-[#6a6a74]";

const ICON_STYLE: Record<JacConfigSeccion, { bg: string; fg: string }> = {
  datos: { bg: "#e8eefe", fg: "#3b5bdb" },
  industria: { bg: "#eee8fe", fg: "#5b3fd6" },
  telegram: { bg: "#e5f5f6", fg: "#0e7c86" },
  panel: { bg: "#fff3d8", fg: "#c48412" },
};

function DuoIcon({ id, className = "h-5 w-5" }: { id: JacConfigSeccion | "monitor"; className?: string }) {
  const common = { viewBox: "0 0 24 24", fill: "none", className, "aria-hidden": true } as const;
  if (id === "datos") {
    return (
      <svg {...common}>
        <path d="M4.2 10.4h15.6V20a1.2 1.2 0 0 1-1.2 1.2H5.4A1.2 1.2 0 0 1 4.2 20z" fill="currentColor" opacity={0.28} />
        <path d="M3 9.2 4.6 4.4A1.4 1.4 0 0 1 5.9 3.4h12.2a1.4 1.4 0 0 1 1.3 1l1.6 4.8a2.6 2.6 0 0 1-4.5 1.9 2.6 2.6 0 0 1-4.5 0 2.6 2.6 0 0 1-4.5 0A2.6 2.6 0 0 1 3 9.2z" fill="currentColor" />
        <path d="M9.4 21.2v-5.4h5.2v5.4z" fill="currentColor" opacity={0.55} />
      </svg>
    );
  }
  if (id === "industria") {
    return (
      <svg {...common}>
        <path d="M3.2 20.6V9.4l5.4-3.2v3.2l5.4-3.2v3.2h6.8v11.2z" fill="currentColor" opacity={0.28} />
        <path d="M14 3.4h2.6v6h-2.6z" fill="currentColor" />
        <rect x="6" y="13" width="2.6" height="2.6" rx=".5" fill="currentColor" />
        <rect x="10.7" y="13" width="2.6" height="2.6" rx=".5" fill="currentColor" />
        <rect x="15.4" y="13" width="2.6" height="2.6" rx=".5" fill="currentColor" />
        <rect x="6" y="17.2" width="2.6" height="3.4" rx=".5" fill="currentColor" opacity={0.55} />
      </svg>
    );
  }
  if (id === "telegram") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9.2" fill="currentColor" opacity={0.28} />
        <path d="M5.6 11.6 17.8 7c.5-.2 1 .2.8.9l-2 8.6c-.1.6-.6.7-1 .4l-2.9-2.1-1.5 1.5c-.2.2-.4.3-.7.2l.2-3.2 5.6-5.1c.2-.2-.1-.3-.3-.2l-7 4.4-2.9-.9c-.6-.2-.6-.6.5-.9z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="2.8" y="4" width="18.4" height="12.6" rx="2" fill="currentColor" opacity={0.28} />
      <rect x="4.6" y="5.8" width="14.8" height="9" rx="1" fill="currentColor" opacity={0.45} />
      <path d="M9 20.4h6M12 16.6v3.8" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M7.4 12.6v-2M10.4 12.6V8.8M13.6 12.6v-1.6M16.6 12.6V7.8" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />
    </svg>
  );
}

function IconCircle({ id, size = 42 }: { id: JacConfigSeccion; size?: number }) {
  const s = ICON_STYLE[id];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, backgroundColor: s.bg, color: s.fg }}
    >
      <DuoIcon id={id} className={size >= 42 ? "h-[22px] w-[22px]" : "h-[19px] w-[19px]"} />
    </span>
  );
}

function Chip({ tone, children }: { tone: "green" | "amber"; children: ReactNode }) {
  const cls = tone === "green" ? "bg-[#e6f6ec] text-[#1f8a4c]" : "bg-[#fff3d8] text-[#9a5b00]";
  return (
    <span className={"inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-bold leading-none " + cls}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

function Hint({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-[12px] leading-[1.45] text-[#6a6a74]">
      <span className="mt-[1px] shrink-0 text-[#6a6a74]">{icon ?? <Info className="h-[15px] w-[15px]" />}</span>
      <span>{children}</span>
    </p>
  );
}

function CardHeader({
  id,
  titulo,
  descripcion,
  chip,
}: {
  id: JacConfigSeccion;
  titulo: string;
  descripcion: string;
  chip: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <IconCircle id={id} />
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#111114]">{titulo}</h2>
        <p className="mt-0.5 text-[12.5px] leading-snug text-[#6a6a74]">{descripcion}</p>
      </div>
      {chip}
    </div>
  );
}

function CopyBox({
  value,
  display,
  label,
  onCopied,
}: {
  value: string;
  display?: string;
  label: string;
  onCopied: (ok: boolean) => void;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopied(false);
    }
  }
  return (
    <div className="flex min-h-[46px] min-w-0 items-center gap-2.5 rounded-xl bg-[#f3f4f8] pl-3.5 pr-2">
      <code className="min-w-0 flex-1 break-all py-1.5 font-[inherit] text-[12.5px] font-bold leading-[1.35] tracking-[0.01em] text-[#1c1c22] xl:text-[13.5px]">
        {display ?? value}
      </code>
      <button
        type="button"
        onClick={copy}
        disabled={!value}
        aria-label={label}
        title={label}
        className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-white text-[#3a3a44] shadow-[0_2px_8px_rgba(20,20,30,0.07)] disabled:opacity-40"
      >
        {copied ? <Check className="h-4 w-4 text-[#1f8a4c]" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function JacWorkshopConfiguracion({ data, previewMode = false }: Props) {
  const router = useRouter();
  const [activa, setActiva] = useState<JacConfigSeccion>("datos");
  const [nombre, setNombre] = useState(data.tallerNombre);
  const [tipo, setTipo] = useState<TipoIndustria>(data.tipoIndustria);
  const [codigo, setCodigo] = useState<string | null>(data.codigoVinculo);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const cards = useRef<Partial<Record<JacConfigSeccion, HTMLElement | null>>>({});

  useEffect(() => {
    setNombre(data.tallerNombre);
  }, [data.tallerNombre]);
  useEffect(() => {
    setTipo(data.tipoIndustria);
  }, [data.tipoIndustria]);
  useEffect(() => {
    setCodigo(data.codigoVinculo);
  }, [data.codigoVinculo]);

  const estados = buildJacConfigEstados({
    tallerNombre: data.tallerNombre,
    tipoIndustria: data.tipoIndustria,
    telegramVinculado: data.telegramVinculado,
  });
  const completados = countJacConfigCompletados(estados);
  const porcentaje = jacConfigPorcentaje(completados, estados.length);
  const progreso = buildJacConfigProgresoTexto(estados);
  const pendiente = primeraSeccionPendiente(estados);
  const vinculado = data.telegramVinculado;
  const comando = buildJacTelegramComando(codigo);

  function irA(seccion: JacConfigSeccion) {
    setActiva(seccion);
    const el = cards.current[seccion];
    if (el && typeof window !== "undefined" && window.innerWidth < 1024) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function avisoPreview() {
    setMensaje({
      ok: true,
      texto: "Vista previa con datos de ejemplo: los cambios se habilitan en la pantalla real del taller.",
    });
  }

  function guardarNombre() {
    if (previewMode) return avisoPreview();
    startTransition(async () => {
      const r = await updateNombreTallerAction(nombre);
      setMensaje(
        r.ok
          ? { ok: true, texto: "El nombre del taller se guardó correctamente." }
          : { ok: false, texto: r.error ?? "No se pudo guardar el nombre del taller." }
      );
      if (r.ok) router.refresh();
    });
  }

  function guardarIndustria() {
    if (previewMode) return avisoPreview();
    startTransition(async () => {
      const r = await updateTipoIndustriaAction(tipo);
      setMensaje(
        r.ok
          ? { ok: true, texto: "El tipo de industria se guardó correctamente." }
          : { ok: false, texto: r.error ?? "No se pudo guardar el tipo de industria." }
      );
      if (r.ok) router.refresh();
    });
  }

  function nuevoCodigo() {
    if (previewMode) return avisoPreview();
    startTransition(async () => {
      const r = await regenerarCodigoAction();
      if (r.codigo) {
        setCodigo(r.codigo);
        setMensaje({ ok: true, texto: "Se generó un código nuevo de vinculación." });
        router.refresh();
      } else {
        setMensaje({ ok: false, texto: r.error ?? "No se pudo generar un código nuevo." });
      }
    });
  }

  const opcionesIndustria = JAC_INDUSTRIA_OPCIONES.some((o) => o.value === data.tipoIndustria)
    ? JAC_INDUSTRIA_OPCIONES
    : [
        ...JAC_INDUSTRIA_OPCIONES,
        { value: data.tipoIndustria, label: INDUSTRIA_LABELS[data.tipoIndustria], descripcion: "Opción guardada actualmente" },
      ];

  const ringStyle = {
    background: "conic-gradient(#1c1c22 0 " + porcentaje + "%, #e4e6ee " + porcentaje + "% 100%)",
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4f8] text-[#1c1c22] lg:h-screen lg:min-h-0 lg:overflow-y-auto">
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-5 pt-4 sm:px-6 lg:gap-3 lg:px-7 lg:pb-4 lg:pt-4 xl:pt-[18px]">
        {/* Encabezado */}
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[#111114] xl:text-[30px]">
              Configuración
            </h1>
            <p className="mt-0.5 text-[12.5px] text-[#6a6a74]">
              Administre los datos de su taller y sus canales de atención · {data.fechaLarga}
            </p>
          </div>
          {previewMode && <span className="text-[12.5px] font-semibold text-[#8a8a94]">Datos de ejemplo</span>}
        </header>

        {mensaje && (
          <p
            role="status"
            className={
              "rounded-xl px-4 py-2 text-[12.5px] font-semibold " +
              (mensaje.ok ? "bg-white text-[#1c1c22]" : "bg-[#fde8ea] text-[#c8141c]")
            }
          >
            {mensaje.texto}
          </p>
        )}

        {/* Estado con progreso */}
        <section aria-label="Estado de la configuración" className={CARD + " flex flex-wrap items-center gap-4 px-4 py-3 xl:gap-5 xl:px-[22px] xl:py-3.5"}>
          <div
            className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full xl:h-[78px] xl:w-[78px]"
            style={ringStyle}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentaje}
            aria-label="Avance de la configuración"
          >
            <div className="flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full bg-white xl:h-[60px] xl:w-[60px]">
              <span className="text-[15px] font-extrabold tracking-[-0.03em] xl:text-[17px]">{porcentaje} %</span>
              <span className="text-[10.5px] font-bold text-[#6a6a74]">
                {completados} de {estados.length}
              </span>
            </div>
          </div>
          <div className="min-w-0 flex-1 basis-[260px]">
            <h2 className="text-[17px] font-bold tracking-[-0.03em] text-[#111114] xl:text-[18px]">{progreso.titulo}</h2>
            <p className="mt-0.5 text-[12.5px] text-[#5b5b66]">{progreso.detalle}</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {estados.map((e) => (
                <div key={e.id} className="flex flex-col gap-1">
                  <span
                    className="block h-1.5 rounded-full"
                    style={{ backgroundColor: e.completado ? "#1f8a4c" : "#e0a100" }}
                  />
                  <span className="text-[11.5px] font-bold leading-tight text-[#5b5b66]">{e.titulo}</span>
                </div>
              ))}
            </div>
          </div>
          {pendiente && (
            <button type="button" onClick={() => irA(pendiente)} className={BTN_DARK + " shrink-0"}>
              <LinkIcon className="h-4 w-4" />
              {pendiente === "telegram" ? "Completar la vinculación" : "Completar la configuración"}
            </button>
          )}
        </section>

        {/* Pestañas de secciones */}
        <nav aria-label="Secciones de configuración" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {JAC_CONFIG_SECCIONES.map((s) => {
            const on = activa === s.id;
            const sub =
              s.id === "telegram" ? (vinculado ? "Bot vinculado" : "Pendiente de vincular") : s.subtitulo;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => irA(s.id)}
                aria-current={on ? "true" : undefined}
                className={
                  "flex min-w-0 items-center gap-2.5 rounded-2xl bg-white px-3 py-2.5 text-left transition xl:px-3.5 " +
                  (on
                    ? "shadow-[0_0_0_2px_#1c1c22,0_6px_20px_rgba(20,20,30,0.05)]"
                    : "shadow-[0_4px_14px_rgba(20,20,30,0.05)] hover:bg-[#fbfbfd]")
                }
              >
                <IconCircle id={s.id} size={38} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#1c1c22] xl:text-[13.5px]">
                    <span className="min-w-0 break-words">{s.titulo}</span>
                    {s.id === "telegram" && !vinculado && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#e0a100]" aria-label="Pendiente" />
                    )}
                  </span>
                  <span className="mt-0.5 block break-words text-[11.5px] leading-snug text-[#6a6a74]">{sub}</span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Tarjetas de ajustes */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2 lg:content-start lg:grid-rows-[auto_auto]">
          {/* Datos del taller */}
          <section
            ref={(el) => {
              cards.current.datos = el;
            }}
            aria-label="Datos del taller"
            className={
              CARD +
              " flex flex-col p-4 xl:p-5 " +
              (activa === "datos" ? "shadow-[0_0_0_2px_#1c1c22,0_6px_20px_rgba(20,20,30,0.05)]" : "")
            }
          >
            <CardHeader
              id="datos"
              titulo="Datos del taller"
              descripcion="Nombre visible en su panel"
              chip={<Chip tone="green">Configurado</Chip>}
            />
            <form
              className="mt-3"
              onSubmit={(e) => {
                e.preventDefault();
                guardarNombre();
              }}
            >
              <label htmlFor="jac-cfg-nombre" className={LABEL}>
                Nombre del taller
              </label>
              <div className="mt-2 flex gap-2.5">
                <input
                  id="jac-cfg-nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  maxLength={80}
                  className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-[#e1e3ea] bg-white px-3.5 text-[14px] font-semibold text-[#1c1c22] outline-none focus:border-[#1c1c22]"
                />
                <button type="submit" disabled={pending || nombre.trim() === data.tallerNombre} className={BTN_DARK + " h-11"}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Guardar
                </button>
              </div>
            </form>
            <div className="mt-auto border-t border-[#f0f1f5] pt-3">
              <Hint>Se muestra bajo el logotipo del menú lateral y en la barra superior del teléfono.</Hint>
            </div>
          </section>

          {/* Tipo de industria */}
          <section
            ref={(el) => {
              cards.current.industria = el;
            }}
            aria-label="Tipo de industria"
            className={
              CARD +
              " flex flex-col p-4 xl:p-5 " +
              (activa === "industria" ? "shadow-[0_0_0_2px_#1c1c22,0_6px_20px_rgba(20,20,30,0.05)]" : "")
            }
          >
            <CardHeader
              id="industria"
              titulo="Tipo de industria"
              descripcion="Define el protocolo de revisión en Mantenimientos"
              chip={<Chip tone="green">{INDUSTRIA_LABELS[data.tipoIndustria]}</Chip>}
            />
            <div role="radiogroup" aria-label="Tipo de industria" className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {opcionesIndustria.map((o) => {
                const on = tipo === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setTipo(o.value)}
                    className={
                      "flex min-w-0 items-center gap-2.5 rounded-[14px] border-[1.5px] px-3 py-2.5 text-left transition " +
                      (on ? "border-[#1c1c22] bg-[#f8f9fb]" : "border-[#e6e8ee] bg-white hover:bg-[#fbfbfd]")
                    }
                  >
                    <span
                      className={
                        "h-[18px] w-[18px] shrink-0 rounded-full " +
                        (on ? "border-[5px] border-[#1c1c22]" : "border-2 border-[#c9cbd4]")
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold leading-tight text-[#1c1c22]">{o.label}</span>
                      <span className="mt-0.5 block text-[11.5px] text-[#6a6a74]">{o.descripcion}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#f0f1f5] pt-3">
              <Hint>Seleccione la opción que corresponda y guarde el cambio.</Hint>
              <button
                type="button"
                onClick={guardarIndustria}
                disabled={pending || tipo === data.tipoIndustria}
                className={BTN_DARK + " h-9 shrink-0 px-3.5 text-[12.5px]"}
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Guardar
              </button>
            </div>
          </section>

          {/* Vincular Telegram */}
          <section
            ref={(el) => {
              cards.current.telegram = el;
            }}
            aria-label="Vincular Telegram"
            className={
              CARD +
              " flex flex-col p-4 xl:p-5 " +
              (activa === "telegram" ? "shadow-[0_0_0_2px_#1c1c22,0_6px_20px_rgba(20,20,30,0.05)]" : "")
            }
          >
            <CardHeader
              id="telegram"
              titulo="Vincular Telegram"
              descripcion="Conecte su bot para la inspección de ingreso por foto de placa"
              chip={vinculado ? <Chip tone="green">Vinculado</Chip> : <Chip tone="amber">Pendiente</Chip>}
            />
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] xl:gap-5">
              <div className="min-w-0">
                {!vinculado ? (
                  <>
                    <ol className="flex flex-col gap-2">
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-[11.5px] font-bold text-white">1</span>
                        <p className="pt-[3px] text-[12.5px] leading-[1.45] text-[#3a3a44]">Abra el bot del taller en Telegram.</p>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-[11.5px] font-bold text-white">2</span>
                        <p className="pt-[3px] text-[12.5px] leading-[1.45] text-[#3a3a44]">
                          Copie y envíe exactamente este mensaje; no hace falta escribirlo a mano:
                        </p>
                      </li>
                    </ol>
                    <div className="mt-2.5">
                      {codigo ? (
                        <CopyBox
                          value={comando}
                          label="Copiar el mensaje de vinculación"
                          onCopied={(ok) =>
                            setMensaje(
                              ok
                                ? { ok: true, texto: "El mensaje de vinculación se copió al portapapeles." }
                                : { ok: false, texto: "No se pudo copiar. Copie el mensaje manualmente." }
                            )
                          }
                        />
                      ) : (
                        <p className="text-[12.5px] text-[#6a6a74]">Todavía no hay un código de vinculación.</p>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <button type="button" onClick={nuevoCodigo} disabled={pending} className={BTN_OUTLINE}>
                        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                        {codigo ? "Nuevo código" : "Generar código"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl bg-[#f8f9fb] p-3.5">
                    <p className="text-[13px] font-bold text-[#1c1c22]">El bot de Telegram está vinculado a su taller.</p>
                    <p className="mt-1 text-[12.5px] leading-[1.45] text-[#5b5b66]">
                      Ya puede usar los comandos de recepción e inspección desde el chat vinculado.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <span className={LABEL}>{vinculado ? "Comandos disponibles" : "Una vez vinculado, podrá usar"}</span>
                <div className="rounded-xl bg-[#f8f9fb] px-3 py-2">
                  <p className="text-[12.5px] font-bold text-[#1c1c22]">Recepción</p>
                  <p className="mt-0.5 text-[12px] leading-[1.4] text-[#5b5b66]">
                    <code className="rounded-md bg-[#eceef3] px-1.5 py-0.5 font-[inherit] text-[12px] font-bold">/recepcion</code>: el bot
                    pide la foto frontal, lee la placa y abre la inspección en la aplicación.
                  </p>
                </div>
                <div className="rounded-xl bg-[#f8f9fb] px-3 py-2">
                  <p className="text-[12.5px] font-bold text-[#1c1c22]">Inspección rápida</p>
                  <p className="mt-0.5 text-[12px] leading-[1.4] text-[#5b5b66]">
                    <code className="rounded-md bg-[#eceef3] px-1.5 py-0.5 font-[inherit] text-[12px] font-bold">/inspeccion PLACA</code>{" "}
                    o una foto de la placa con el texto «inspeccion».
                  </p>
                </div>
              </div>
            </div>
            {!vinculado && (
              <div className="mt-auto pt-3">
                <div className="flex items-center gap-2.5 rounded-[14px] bg-[#f8f9fb] px-3.5 py-2.5">
                  <Chip tone="amber">Sin vincular</Chip>
                  <span className="text-[12px] leading-[1.4] text-[#5b5b66]">
                    Cuando envíe el código, aquí verá la confirmación de la vinculación.
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Panel de recepción */}
          <section
            ref={(el) => {
              cards.current.panel = el;
            }}
            aria-label="Panel de recepción"
            className={
              CARD +
              " flex flex-col p-4 xl:p-5 " +
              (activa === "panel" ? "shadow-[0_0_0_2px_#1c1c22,0_6px_20px_rgba(20,20,30,0.05)]" : "")
            }
          >
            <CardHeader
              id="panel"
              titulo="Panel de recepción"
              descripcion="Panel de recepción para una pantalla o tableta"
              chip={<Chip tone="green">Disponible</Chip>}
            />
            <p className="mt-3 text-[12.5px] leading-[1.45] text-[#6a6a74]">
              Abra esta dirección en una pantalla o tableta en recepción. Se actualiza sola cada 30 segundos.
            </p>
            <span className={LABEL + " mt-3"}>Dirección del panel</span>
            <div className="mt-1.5">
              <CopyBox
                value={data.panelUrl}
                label="Copiar la dirección del panel"
                onCopied={(ok) =>
                  setMensaje(
                    ok
                      ? { ok: true, texto: "La dirección del panel se copió al portapapeles." }
                      : { ok: false, texto: "No se pudo copiar. Copie la dirección manualmente." }
                  )
                }
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {previewMode ? (
                <button type="button" onClick={avisoPreview} className={BTN_OUTLINE}>
                  <ExternalLink className="h-4 w-4" />
                  Abrir el panel
                </button>
              ) : (
                <a href={data.panelUrl} target="_blank" rel="noopener noreferrer" className={BTN_OUTLINE}>
                  <ExternalLink className="h-4 w-4" />
                  Abrir el panel
                </a>
              )}
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(data.panelUrl);
                    setMensaje({ ok: true, texto: "La dirección del panel se copió al portapapeles." });
                  } catch {
                    setMensaje({ ok: false, texto: "No se pudo copiar. Copie la dirección manualmente." });
                  }
                }}
                className={BTN_OUTLINE}
              >
                <Copy className="h-4 w-4" />
                Copiar dirección
              </button>
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#f0f1f5] pt-3">
              <Hint
                icon={
                  <span className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#eceef3] text-[#5b5b66]">
                    <Lock className="h-[15px] w-[15px]" />
                  </span>
                }
              >
                El acceso al panel está protegido con un PIN definido por el administrador.
              </Hint>
              <div className="hidden shrink-0 items-center gap-2 rounded-[14px] bg-[#f8f9fb] py-1.5 pl-1.5 pr-3 xl:flex">
                <span className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#fff3d8] text-[#c48412]">
                  <DuoIcon id="monitor" className="h-[17px] w-[17px]" />
                </span>
                <span>
                  <b className="block text-[12px] font-bold">Actualización automática</b>
                  <small className="block text-[11px] text-[#6a6a74]">cada 30 segundos</small>
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
