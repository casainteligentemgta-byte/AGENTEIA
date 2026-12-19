"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import {
  buildCalendarMonth,
  formatCitaDateBadge,
  formatCitaDateLong,
  formatHistoryDate,
  formatKmVe,
  formatMonthTitle,
  parseDateKeyParts,
  type JacCitaItem,
  type JacHistorialItem,
} from "@/lib/brand/jac-citas";
import { getJacServiceTheme } from "@/lib/brand/jac-theme";
import { formatCurrency } from "@/lib/utils";

type JacOwnerCitasProps = {
  logoSrc: string;
  logoAlt: string;
  nombre: string;
  saludo: string;
  todayKey: string;
  citas: JacCitaItem[];
  historial: JacHistorialItem[];
  primaryVehiculoId: string | null;
};

const WEEKDAY_HEADERS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"] as const;

function ChevronIcon({ reversed = false }: { reversed?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={reversed ? "h-4 w-4 rotate-180" : "h-4 w-4"}
      aria-hidden="true"
      focusable="false"
    >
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

function CarMetaIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" aria-hidden="true" focusable="false">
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

function PinMetaIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" aria-hidden="true" focusable="false">
      <path
        d="M12 2.6a7.2 7.2 0 0 0-7.2 7.2c0 5.1 7.2 11.6 7.2 11.6s7.2-6.5 7.2-11.6A7.2 7.2 0 0 0 12 2.6z"
        fill="currentColor"
        opacity={0.28}
      />
      <circle cx="12" cy="9.8" r="2.6" fill="currentColor" />
    </svg>
  );
}

function AlertNoteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mt-[1px] h-4 w-4 shrink-0 text-[#3d3d46]"
      aria-hidden="true"
      focusable="false"
    >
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

function ChatBubbleIcon({ className }: { className?: string }) {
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

function SendArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true" focusable="false">
      <path
        d="M4 12h14M13 6.5l5.5 5.5-5.5 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StatusPill({ estado }: { estado: JacCitaItem["estado"] }) {
  const confirmed = estado === "confirmada";
  return (
    <span
      className={
        confirmed
          ? "inline-flex shrink-0 items-center gap-[5px] whitespace-nowrap rounded-full bg-[#e8eefe] px-2.5 py-1 text-[11.5px] font-bold text-[#3b5bdb]"
          : "inline-flex shrink-0 items-center gap-[5px] whitespace-nowrap rounded-full bg-[#eceef3] px-2.5 py-1 text-[11.5px] font-bold text-[#5b5b66]"
      }
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {confirmed ? "Confirmada" : "Por confirmar"}
    </span>
  );
}

function HistoryList({
  items,
}: {
  items: JacHistorialItem[];
}) {
  if (items.length === 0) {
    return (
      <div className="mx-4 mt-3 rounded-[22px] bg-white px-5 py-8 text-center shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
        <p className="text-[14px] font-bold text-[#1c1c22]">
          Aún no tiene registros en su historial
        </p>
        <p className="mt-1 text-[12.5px] text-[#6a6a74]">
          Los servicios realizados en su concesionario aparecerán aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-4 mt-3 rounded-[22px] bg-white px-4 py-1 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
      {items.map((item, idx) => {
        const theme = getJacServiceTheme(item.iconoId);
        const metaParts = [
          item.vehiculoNombre,
          item.placa,
          formatHistoryDate(item.fechaIso),
          item.kilometraje != null ? formatKmVe(item.kilometraje) : null,
        ].filter(Boolean);

        return (
          <Link
            key={item.id}
            href={`/app/vehiculos/${item.vehiculoId}`}
            className={
              idx > 0
                ? "flex items-center gap-3 border-t border-[#eeeff3] py-[13px] transition-opacity hover:opacity-85"
                : "flex items-center gap-3 py-[13px] transition-opacity hover:opacity-85"
            }
          >
            <span
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.bg, color: theme.fg }}
            >
              <JacCategoryIcon id={item.iconoId} className="h-[62%] w-[62%]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold leading-[1.3] text-[#1c1c22]">
                {item.descripcion}
              </p>
              <p className="mt-0.5 text-[12px] text-[#6a6a74]">{metaParts.join(" · ")}</p>
            </div>
            {item.costo != null ? (
              <span className="shrink-0 text-[13px] font-bold text-[#3d3d46]">
                {formatCurrency(Number(item.costo))}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}

export function JacOwnerCitas({
  logoSrc,
  logoAlt,
  nombre,
  saludo,
  todayKey,
  citas,
  historial,
  primaryVehiculoId,
}: JacOwnerCitasProps) {
  const [activeTab, setActiveTab] = useState<"proximas" | "historial">("proximas");
  const [selectedCitaId, setSelectedCitaId] = useState<string | null>(citas[0]?.id ?? null);
  const [showRescheduleNote, setShowRescheduleNote] = useState(false);
  const [assistantNotice, setAssistantNotice] = useState<string | null>(null);
  const [draftQuery, setDraftQuery] = useState("");

  const initialMonthParts = useMemo(() => {
    const refKey = citas[0]?.fechaKey ?? todayKey;
    return parseDateKeyParts(refKey) ?? { year: 2026, monthIndex: 11, day: 1 };
  }, [citas, todayKey]);

  const [viewYear, setViewYear] = useState(initialMonthParts.year);
  const [viewMonth, setViewMonth] = useState(initialMonthParts.monthIndex);

  const calendarCells = useMemo(
    () => buildCalendarMonth(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const citasByDate = useMemo(() => {
    const map = new Map<string, JacCitaItem>();
    for (const cita of citas) {
      if (!map.has(cita.fechaKey)) {
        map.set(cita.fechaKey, cita);
      }
    }
    return map;
  }, [citas]);

  const featuredCita = useMemo(() => {
    if (citas.length === 0) return null;
    return citas.find((c) => c.id === selectedCitaId) ?? citas[0] ?? null;
  }, [citas, selectedCitaId]);

  const otherCitas = useMemo(() => {
    if (!featuredCita) return [];
    return citas.filter((c) => c.id !== featuredCita.id);
  }, [citas, featuredCita]);

  const inicial = (nombre.trim()[0] ?? "U").toUpperCase();
  const chatVehiculoId = featuredCita?.vehiculoId ?? primaryVehiculoId;

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(viewYear, viewMonth + delta, 1, 12, 0, 0));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth());
  };

  const featuredBadge = featuredCita ? formatCitaDateBadge(featuredCita.fechaKey) : null;
  const featuredDateLong = featuredCita ? formatCitaDateLong(featuredCita.fechaKey) : "";

  const assistantGreeting = (() => {
    const greetingPrefix = nombre.trim() ? `${saludo}, ${nombre.trim()}.` : `${saludo}.`;
    if (featuredCita && featuredDateLong) {
      const estadoLabel =
        featuredCita.estado === "confirmada" ? "confirmada" : "pendiente por confirmar";
      return `${greetingPrefix} Su ${featuredCita.vehiculoNombre} tiene una cita ${estadoLabel} para el ${featuredDateLong}. ¿Desea mantenerla o prefiere otra fecha?`;
    }
    return `${greetingPrefix} Desde aquí podrá consultar sus próximas citas de servicio cuando tenga una visita programada.`;
  })();

  const assistantExampleReply = featuredDateLong
    ? `Con gusto. He añadido la rotación de neumáticos a su cita del ${featuredDateLong}. El taller confirmará los detalles.`
    : "Con gusto. He añadido la rotación de neumáticos a su próxima cita. El taller confirmará los detalles.";

  const handleAssistantAction = (label: string) => {
    setAssistantNotice(
      `«${label}» corresponde a la conversación de ejemplo. Para gestionar cambios reales en su cita, comuníquese con su concesionario en Talleres${chatVehiculoId ? " o utilice el chat de su vehículo" : ""}.`
    );
  };

  const handleAssistantSubmit = (event: FormEvent) => {
    event.preventDefault();
    setDraftQuery("");
    setAssistantNotice(
      `Esta sección muestra una conversación de ejemplo y no modifica citas automáticamente. Para consultas reales, acuda a Talleres${chatVehiculoId ? " o abra el chat de su vehículo" : ""}.`
    );
  };

  const previewHistorial = historial.slice(0, 4);
  const registroCountLabel = `${historial.length} ${historial.length === 1 ? "registro" : "registros"}`;

  return (
    <div className="min-h-dvh bg-[#f3f4f8] pb-28 text-[#1c1c22]">
      <header className="jac-citas-header flex items-center justify-between px-5 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Image
          src={logoSrc}
          alt={logoAlt}
          width={120}
          height={28}
          className="h-7 w-auto"
          priority
        />
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[13px] font-bold text-[#1c1c22] shadow-[0_4px_10px_rgba(0,0,0,0.08)]"
          aria-label={nombre.trim() ? `Cuenta de ${nombre.trim()}` : "Cuenta"}
        >
          {inicial}
        </div>
      </header>

      <section className="jac-citas-intro px-5 pt-2">
        <h1 className="jac-title text-[26px] font-bold leading-[1.2] tracking-[-0.035em] text-[#1c1c22]">
          Sus citas
        </h1>
        <p className="mt-1 max-w-[330px] text-[13.5px] leading-[1.4] text-[#5b5b66]">
          Consulte su calendario, sus próximas visitas y su historial de servicio, o gestione su cita
          con el asistente.
        </p>
      </section>

      <div
        role="tablist"
        aria-label="Vista de citas"
        className="jac-citas-tabs mx-5 mt-2.5 flex rounded-[16px] bg-[#e6e7ee] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "proximas"}
          onClick={() => setActiveTab("proximas")}
          className={
            activeTab === "proximas"
              ? "flex-1 rounded-[12px] bg-white py-2 text-center text-[13.5px] font-semibold text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)] transition"
              : "flex-1 rounded-[12px] py-2 text-center text-[13.5px] font-semibold text-[#6a6a74] transition"
          }
        >
          Próximas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "historial"}
          onClick={() => setActiveTab("historial")}
          className={
            activeTab === "historial"
              ? "flex-1 rounded-[12px] bg-white py-2 text-center text-[13.5px] font-semibold text-[#1c1c22] shadow-[0_2px_8px_rgba(20,20,30,0.08)] transition"
              : "flex-1 rounded-[12px] py-2 text-center text-[13.5px] font-semibold text-[#6a6a74] transition"
          }
        >
          Historial
        </button>
      </div>

      {activeTab === "historial" ? (
        <section className="mt-2">
          <div className="mx-5 mt-5 flex items-baseline justify-between">
            <h2 className="jac-title text-[18px] font-bold tracking-[-0.025em] text-[#1c1c22]">
              Historial de servicio
            </h2>
            <span className="text-[12.5px] font-semibold text-[#6a6a74]">
              {registroCountLabel}
            </span>
          </div>
          <HistoryList items={historial} />
        </section>
      ) : (
        <>
          {/* Calendario mensual */}
          <section
            data-weeks={calendarCells.length / 7}
            className="jac-citas-cal mx-4 mt-2.5 rounded-[22px] bg-white px-[14px] pb-2 pt-2.5 shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
          >
            <div className="jac-citas-cal-head flex items-center justify-between px-1.5 pb-1.5">
              <h2 className="jac-title text-[17px] font-bold tracking-[-0.025em] text-[#1c1c22]">
                {formatMonthTitle(viewYear, viewMonth)}
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Mes anterior"
                  className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#f1f2f6] text-[#3d3d46] transition hover:bg-[#e6e7ee]"
                >
                  <ChevronIcon reversed />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Mes siguiente"
                  className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#f1f2f6] text-[#3d3d46] transition hover:bg-[#e6e7ee]"
                >
                  <ChevronIcon />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center">
              {WEEKDAY_HEADERS.map((wd) => (
                <span
                  key={wd}
                  className="jac-citas-weekday py-1 text-[11px] font-bold tracking-[0.04em] text-[#8a8a95]"
                >
                  {wd}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 text-center">
              {calendarCells.map((cell) => {
                const citaEnDia = cell.inCurrentMonth ? citasByDate.get(cell.dateKey) : undefined;
                const isToday = cell.inCurrentMonth && cell.dateKey === todayKey;

                let badgeClass = "";
                if (citaEnDia?.estado === "confirmada") {
                  badgeClass =
                    "jac-citas-badge flex h-8 w-8 items-center justify-center rounded-full bg-[#1c1c22] text-white";
                } else if (citaEnDia?.estado === "por_confirmar") {
                  badgeClass =
                    "jac-citas-badge flex h-8 w-8 items-center justify-center rounded-full bg-[#e6e7ee] text-[#1c1c22]";
                } else if (isToday) {
                  badgeClass =
                    "jac-citas-badge flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#1c1c22] text-[#1c1c22]";
                }

                const content = <span className={badgeClass || undefined}>{cell.day}</span>;

                if (citaEnDia) {
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => {
                        setSelectedCitaId(citaEnDia.id);
                        setShowRescheduleNote(false);
                      }}
                      className="jac-citas-day flex h-8 flex-col items-center justify-center text-[14px] font-semibold text-[#1c1c22]"
                      aria-label={`Ver cita del ${formatCitaDateLong(cell.dateKey)}`}
                    >
                      {content}
                    </button>
                  );
                }

                return (
                  <div
                    key={cell.dateKey}
                    className={
                      cell.inCurrentMonth
                        ? "jac-citas-day flex h-8 flex-col items-center justify-center text-[14px] font-semibold text-[#1c1c22]"
                        : "jac-citas-day flex h-8 flex-col items-center justify-center text-[14px] font-semibold text-[#c3c4cd]"
                    }
                  >
                    {content}
                  </div>
                );
              })}
            </div>

            <div className="jac-citas-legend mt-1.5 flex justify-center gap-4 text-[11.5px] font-semibold text-[#5b5b66]">
              <span className="flex items-center gap-1.5">
                <b className="inline-block h-2 w-2 rounded-full bg-[#1c1c22]" />
                Cita confirmada
              </span>
              <span className="flex items-center gap-1.5">
                <b className="inline-block h-2 w-2 rounded-full border-[1.5px] border-[#1c1c22] bg-white" />
                Hoy
              </span>
            </div>
          </section>

          {/* Tarjeta de próxima cita */}
          {featuredCita && featuredBadge ? (
            <article className="jac-citas-card mx-4 mt-2.5 rounded-[22px] bg-white px-[18px] pb-4 pt-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              <div className="flex items-center gap-[14px]">
                <div className="flex h-[62px] w-[58px] shrink-0 flex-col items-center justify-center rounded-[16px] bg-[#1c1c22] text-white">
                  <span className="text-[10.5px] font-bold tracking-[0.16em] text-[#b9bbc6]">
                    {featuredBadge.weekday}
                  </span>
                  <span className="text-[24px] font-bold leading-[1.05] tracking-[-0.03em]">
                    {featuredBadge.day}
                  </span>
                  <span className="text-[11px] font-semibold text-[#d9dae2]">
                    {featuredBadge.month}
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-[0.16em] text-[#6a6a74]">
                    PRÓXIMA CITA
                  </p>
                  <h3 className="mt-[3px] truncate text-[18px] font-bold tracking-[-0.02em] text-[#1c1c22]">
                    {featuredCita.vehiculoNombre}
                  </h3>
                  {featuredCita.placa || featuredCita.color ? (
                    <p className="mt-0.5 truncate text-[13px] text-[#5b5b66]">
                      {[featuredCita.placa, featuredCita.color].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                </div>

                <div className="ml-auto self-start">
                  <StatusPill estado={featuredCita.estado} />
                </div>
              </div>

              {featuredCita.servicioSugerido ? (
                <div className="jac-citas-svc mt-2.5 flex items-center gap-3 rounded-[16px] bg-[#f7f8fb] px-3 py-2">
                  {(() => {
                    const svcTheme = getJacServiceTheme(featuredCita.servicioSugerido.categoriaId);
                    return (
                      <span
                        className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: svcTheme.bg, color: svcTheme.fg }}
                      >
                        <JacCategoryIcon
                          id={featuredCita.servicioSugerido.categoriaId}
                          className="h-[62%] w-[62%]"
                        />
                      </span>
                    );
                  })()}
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#1c1c22]">
                      {featuredCita.servicioSugerido.titulo}
                    </p>
                    <p className="mt-[1px] text-[12.5px] text-[#5b5b66]">
                      {featuredCita.servicioSugerido.subtitulo}
                    </p>
                  </div>
                </div>
              ) : null}

              {featuredCita.kilometrajeObjetivo != null || featuredCita.tallerNombre ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {featuredCita.kilometrajeObjetivo != null ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f2f6] px-[9px] py-1.5 text-[12px] font-semibold text-[#3d3d46]">
                      <CarMetaIcon />
                      Servicio a los {formatKmVe(featuredCita.kilometrajeObjetivo)}
                    </span>
                  ) : null}
                  {featuredCita.tallerNombre ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f2f6] px-[9px] py-1.5 text-[12px] font-semibold text-[#3d3d46]">
                      <PinMetaIcon />
                      {featuredCita.tallerNombre}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {featuredCita.categoriasSugeridas.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {featuredCita.categoriasSugeridas.map((chip) => {
                    const chipTheme = getJacServiceTheme(chip.id);
                    return (
                      <span
                        key={chip.id}
                        className="inline-flex items-center gap-2 rounded-full bg-[#f7f8fb] py-1 pl-1 pr-3 text-[12px] font-semibold text-[#1c1c22]"
                      >
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: chipTheme.bg, color: chipTheme.fg }}
                        >
                          <JacCategoryIcon id={chip.id} className="h-[62%] w-[62%]" />
                        </span>
                        {chip.label}
                      </span>
                    );
                  })}
                </div>
              ) : null}

              {featuredCita.recomendacion ? (
                <div className="mt-3 flex items-start gap-[9px] rounded-[14px] bg-[#f7f8fb] px-3 py-[11px] text-[12.5px] leading-[1.4] text-[#5b5b66]">
                  <AlertNoteIcon />
                  <span>{featuredCita.recomendacion}</span>
                </div>
              ) : null}

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRescheduleNote((prev) => !prev)}
                  className="flex h-12 items-center justify-center rounded-[15px] border-[1.5px] border-[#e1e2ea] bg-white text-[14.5px] font-semibold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
                >
                  Reprogramar
                </button>
                <Link
                  href={`/app/vehiculos/${featuredCita.vehiculoId}`}
                  className="flex h-12 items-center justify-center rounded-[15px] bg-[#1c1c22] text-[14.5px] font-semibold text-white transition hover:bg-[#111116]"
                >
                  Ver detalle
                </Link>
              </div>

              {showRescheduleNote ? (
                <div className="mt-3 rounded-[14px] bg-[#f7f8fb] px-3.5 py-3 text-[12.5px] leading-[1.45] text-[#5b5b66]">
                  <p>
                    Para reprogramar esta cita, comuníquese directamente con{" "}
                    {featuredCita.tallerNombre ? featuredCita.tallerNombre : "su concesionario"}{" "}
                    desde la sección Talleres.
                  </p>
                  <Link
                    href="/app/centros"
                    className="mt-2 inline-flex font-bold text-[#1c1c22] underline underline-offset-2"
                  >
                    Ir a Talleres
                  </Link>
                </div>
              ) : null}
            </article>
          ) : (
            <article className="mx-4 mt-4 rounded-[22px] bg-white p-5 text-center shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              <p className="text-[15px] font-bold text-[#1c1c22]">
                No tiene citas programadas por el momento
              </p>
              <p className="mt-1 text-[13px] text-[#5b5b66]">
                Consulte los concesionarios disponibles en Talleres para coordinar su próxima
                visita.
              </p>
              <Link
                href="/app/centros"
                className="mt-4 inline-flex h-11 items-center justify-center rounded-[15px] bg-[#1c1c22] px-5 text-[14px] font-semibold text-white"
              >
                Ver talleres
              </Link>
            </article>
          )}

          {/* Asistente de citas (conversación de ejemplo aprobada) */}
          <section className="mx-4 mt-[18px] rounded-[22px] bg-white px-[14px] pb-[14px] pt-4 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
            <div className="flex items-center gap-2.5 border-b border-[#eeeff3] px-0.5 pb-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-white">
                <ChatBubbleIcon className="h-[62%] w-[62%]" />
              </span>
              <div>
                <p className="text-[15px] font-bold leading-tight text-[#1c1c22]">
                  Asistente de citas
                </p>
                <p className="mt-0.5 flex items-center gap-[5px] text-[12px] font-semibold text-[#2f7d4a]">
                  <span className="inline-block h-[7px] w-[7px] rounded-full bg-[#2f7d4a]" />
                  Disponible
                </p>
              </div>
              <span className="ml-auto text-[11px] font-semibold text-[#8a8a95]">
                Conversación de ejemplo
              </span>
            </div>

            <div className="mt-[14px] flex items-end gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e6e7ee] text-[#3d3d46]">
                <ChatBubbleIcon className="h-[62%] w-[62%]" />
              </span>
              <div className="max-w-[290px] rounded-[18px] rounded-bl-[6px] bg-[#f1f2f6] px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-[#1c1c22]">
                {assistantGreeting}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleAssistantAction("Mantener la cita")}
                className="rounded-full border-[1.5px] border-[#1c1c22] bg-[#1c1c22] px-[14px] py-2 text-[12.5px] font-bold text-white transition hover:opacity-90"
              >
                Mantener la cita
              </button>
              <button
                type="button"
                onClick={() => handleAssistantAction("Elegir otra fecha")}
                className="rounded-full border-[1.5px] border-[#1c1c22] bg-white px-[14px] py-2 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
              >
                Elegir otra fecha
              </button>
              <button
                type="button"
                onClick={() => handleAssistantAction("Agregar un servicio")}
                className="rounded-full border-[1.5px] border-[#1c1c22] bg-white px-[14px] py-2 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
              >
                Agregar un servicio
              </button>
            </div>

            <div className="mt-[14px] flex items-end justify-end gap-2">
              <div className="max-w-[290px] rounded-[18px] rounded-br-[6px] bg-[#1c1c22] px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-white">
                Deseo agregar la rotación de neumáticos.
              </div>
            </div>

            <div className="mt-[14px] flex items-end gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e6e7ee] text-[#3d3d46]">
                <ChatBubbleIcon className="h-[62%] w-[62%]" />
              </span>
              <div className="max-w-[290px] rounded-[18px] rounded-bl-[6px] bg-[#f1f2f6] px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-[#1c1c22]">
                {assistantExampleReply}
              </div>
            </div>

            <form
              onSubmit={handleAssistantSubmit}
              className="mt-[14px] flex items-center gap-2 rounded-full border border-[#e6e7ee] bg-[#f7f8fb] py-1.5 pl-4 pr-1.5"
            >
              <input
                type="text"
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Escriba su consulta…"
                aria-label="Escriba su consulta"
                className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[#1c1c22] placeholder:text-[#8a8a95] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Enviar consulta"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-white transition hover:bg-[#111116]"
              >
                <SendArrowIcon />
              </button>
            </form>

            {assistantNotice ? (
              <div className="mt-3 rounded-[14px] bg-[#f7f8fb] px-3.5 py-2.5 text-[12px] leading-[1.45] text-[#5b5b66]">
                <p>{assistantNotice}</p>
                <div className="mt-1.5 flex flex-wrap gap-3">
                  {chatVehiculoId ? (
                    <Link
                      href={`/app/vehiculos/${chatVehiculoId}/chat`}
                      className="font-bold text-[#1c1c22] underline underline-offset-2"
                    >
                      Abrir chat del vehículo
                    </Link>
                  ) : null}
                  <Link
                    href="/app/centros"
                    className="font-bold text-[#1c1c22] underline underline-offset-2"
                  >
                    Ir a Talleres
                  </Link>
                </div>
              </div>
            ) : null}
          </section>

          {/* Otras citas */}
          {otherCitas.length > 0 ? (
            <>
              <div className="mx-5 mt-6 flex items-baseline justify-between">
                <h2 className="jac-title text-[18px] font-bold tracking-[-0.025em] text-[#1c1c22]">
                  Otras citas
                </h2>
              </div>

              {otherCitas.map((cita) => {
                const badge = formatCitaDateBadge(cita.fechaKey);
                const subParts = [
                  cita.placa,
                  cita.kilometrajeObjetivo != null
                    ? `Servicio a los ${formatKmVe(cita.kilometrajeObjetivo)}`
                    : null,
                ].filter(Boolean);

                return (
                  <Link
                    key={cita.id}
                    href={`/app/vehiculos/${cita.vehiculoId}`}
                    className="mx-4 mt-3 flex items-center gap-[14px] rounded-[22px] bg-white px-4 py-[14px] shadow-[0_6px_20px_rgba(20,20,30,0.05)] transition-opacity hover:opacity-90"
                  >
                    <div className="flex h-[60px] w-[54px] shrink-0 flex-col items-center justify-center rounded-[16px] bg-[#eef0f6] text-[#1c1c22]">
                      <span className="text-[10.5px] font-bold tracking-[0.16em] text-[#6a6a74]">
                        {badge.weekday}
                      </span>
                      <span className="text-[22px] font-bold leading-[1.05] tracking-[-0.03em]">
                        {badge.day}
                      </span>
                      <span className="text-[11px] font-semibold text-[#5b5b66]">
                        {badge.month}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-[15.5px] font-bold text-[#1c1c22]">
                        {cita.vehiculoNombre}
                      </h3>
                      {subParts.length > 0 ? (
                        <p className="mt-0.5 text-[12.5px] text-[#5b5b66]">
                          {subParts.join(" · ")}
                        </p>
                      ) : null}
                    </div>
                    <div className="ml-auto flex shrink-0 flex-col items-end gap-2">
                      <StatusPill estado={cita.estado} />
                    </div>
                  </Link>
                );
              })}
            </>
          ) : null}

          {/* Solicitar una nueva cita */}
          <div className="mx-4 mt-[18px]">
            <Link
              href="/app/centros"
              className="flex h-12 items-center justify-center gap-2 rounded-[15px] bg-[#f1f2f6] text-[14.5px] font-semibold text-[#1c1c22] transition hover:bg-[#e6e7ee]"
            >
              + Solicitar una nueva cita
            </Link>
          </div>

          {/* Historial de servicio */}
          <div className="mx-5 mt-6 flex items-baseline justify-between">
            <h2 className="jac-title text-[18px] font-bold tracking-[-0.025em] text-[#1c1c22]">
              Historial de servicio
            </h2>
            <span className="text-[12.5px] font-semibold text-[#6a6a74]">
              {registroCountLabel}
            </span>
          </div>

          <HistoryList items={previewHistorial} />

          {historial.length > 4 ? (
            <button
              type="button"
              onClick={() => setActiveTab("historial")}
              className="mx-5 mt-[14px] block w-[calc(100%-2.5rem)] text-center text-[13.5px] font-bold text-[#1c1c22] transition hover:opacity-75"
            >
              Ver historial completo
            </button>
          ) : null}
        </>
      )}

      {/* Degradado suave detrás de la barra inferior flotante (como en el diseño aprobado) */}
      <div
        aria-hidden="true"
        data-testid="jac-citas-tabbar-fade"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-[84px] bg-[linear-gradient(to_bottom,rgba(243,244,248,0),rgba(243,244,248,0.92)_45%,#f3f4f8_100%)]"
      />
    </div>
  );
}
