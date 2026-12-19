"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { JacCarPhoto } from "@/components/jac/jac-car-photo";
import { JacCategoryIcon } from "@/components/jac/jac-category-icons";
import { getMessageText } from "@/lib/ai/chat-messages";
import {
  buildJacAppointmentPrompt,
  JAC_ADDABLE_SERVICES,
  JAC_CHAT_SUGERENCIAS,
  shouldShowAppointmentCard,
  shouldShowMaintenancePlanCard,
  type JacAddableService,
  type JacChatCita,
  type JacChatSuggestionIcon,
  type JacPlanItem,
} from "@/lib/brand/jac-chat";
import {
  formatCitaDateBadge,
  formatCitaDateLong,
  formatKmVe,
  type JacCategoriaChip,
} from "@/lib/brand/jac-citas";
import { getJacServiceTheme } from "@/lib/brand/jac-theme";

export type JacVehicleChatProps = {
  vehiculoId: string;
  vehiculoNombre: string;
  vehiculoModelo: string | null;
  placa: string;
  color: string | null;
  saludo: string;
  logoSrc: string;
  logoAlt: string;
  planItems: JacPlanItem[];
  proximaCita: JacChatCita | null;
  /** Solo para pruebas o previsualización controlada; en producción siempre es undefined. */
  initialMessages?: UIMessage[];
  initialShowAppointmentFlow?: boolean;
  initialAppointmentFollowups?: AppointmentTurn[];
};

export type AppointmentTurn =
  | { id: string; kind: "user"; text: string }
  | {
      id: string;
      kind: "assistant";
      text: string;
      showAppointmentCard?: boolean;
      showTalleresLink?: boolean;
      extraChips?: JacCategoriaChip[];
    };

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" focusable="false">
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

function ChatBubbleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.6c-.5.4-1.4 0-1.4-.7V5.5z"
        fill="currentColor"
        opacity={0.28}
      />
      <circle cx="8.5" cy="9.5" r="1.15" fill="currentColor" />
      <circle cx="12" cy="9.5" r="1.15" fill="currentColor" />
      <circle cx="15.5" cy="9.5" r="1.15" fill="currentColor" />
    </svg>
  );
}

function DropIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 3.4c0 0 6.4 7 6.4 11a6.4 6.4 0 0 1-12.8 0c0-4 6.4-11 6.4-11z"
        fill="currentColor"
        opacity={0.28}
      />
      <path
        d="M12 3.4c0 0 6.4 7 6.4 11a6.4 6.4 0 0 1-6.4 6.4z"
        fill="currentColor"
      />
    </svg>
  );
}

function HistoryIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="5" y="3.4" width="14" height="17.2" rx="2.2" fill="currentColor" opacity={0.28} />
      <path
        d="M8.6 8.4h6.8M8.6 12h6.8M8.6 15.6h4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true" focusable="false">
      <path
        d="M9 6.5 15 12 9 17.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SendUpIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" aria-hidden="true" focusable="false">
      <path
        d="M12 19V5.5M6.5 11 12 5.5l5.5 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CarMetaIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#5b5b66]" aria-hidden="true" focusable="false">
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
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#5b5b66]" aria-hidden="true" focusable="false">
      <path
        d="M12 2.6a7.2 7.2 0 0 0-7.2 7.2c0 5.1 7.2 11.6 7.2 11.6s7.2-6.5 7.2-11.6A7.2 7.2 0 0 0 12 2.6z"
        fill="currentColor"
        opacity={0.28}
      />
      <circle cx="12" cy="9.8" r="2.6" fill="currentColor" />
    </svg>
  );
}

function AssistantAvatar() {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e6e7ee] text-[#3d3d46]">
      <ChatBubbleIcon className="h-[62%] w-[62%]" />
    </span>
  );
}

function SuggestionIcon({ icon }: { icon: JacChatSuggestionIcon }) {
  if (icon === "drop") return <DropIcon className="h-[62%] w-[62%]" />;
  if (icon === "hist") return <HistoryIcon className="h-[62%] w-[62%]" />;
  return <JacCategoryIcon id={icon} className="h-[62%] w-[62%]" />;
}

function AppointmentStatusPill({ estado }: { estado: JacChatCita["estado"] }) {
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

function AppointmentCard({
  cita,
  vehiculoNombre,
  placa,
  color,
  extraChips = [],
}: {
  cita: JacChatCita;
  vehiculoNombre: string;
  placa: string;
  color: string | null;
  extraChips?: JacCategoriaChip[];
}) {
  const badge = formatCitaDateBadge(cita.fechaKey);
  const subParts = [placa, color].filter(Boolean).join(" · ");

  const allChips: JacCategoriaChip[] = [...cita.categoriasSugeridas];
  for (const extra of extraChips) {
    if (!allChips.some((c) => c.id === extra.id)) {
      allChips.push(extra);
    }
  }

  return (
    <article
      data-testid="jac-chat-cita-card"
      className="ml-9 mt-2.5 rounded-[22px] bg-white px-[14px] py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-[60px] w-[54px] shrink-0 flex-col items-center justify-center rounded-[16px] bg-[#1c1c22] text-white">
          <span className="text-[10.5px] font-bold tracking-[0.06em]">{badge.weekday}</span>
          <span className="text-[22px] font-bold leading-[1.05]">{badge.day}</span>
          <span className="text-[10.5px] font-bold tracking-[0.06em]">{badge.month}</span>
        </div>

        <div className="min-w-0">
          <p className="text-[10.5px] font-bold tracking-[0.06em] text-[#6a6a74]">PRÓXIMA CITA</p>
          <h3 className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-[#1c1c22]">
            {vehiculoNombre}
          </h3>
          {subParts ? (
            <p className="truncate text-[12px] text-[#6a6a74]">{subParts}</p>
          ) : null}
        </div>

        <div className="ml-auto self-start">
          <AppointmentStatusPill estado={cita.estado} />
        </div>
      </div>

      {cita.kilometrajeObjetivo != null || cita.tallerNombre ? (
        <div className="mt-2 flex flex-col gap-1 text-[12.5px] text-[#3d3d46]">
          {cita.kilometrajeObjetivo != null ? (
            <span className="flex items-center gap-[7px]">
              <CarMetaIcon />
              Servicio a los {formatKmVe(cita.kilometrajeObjetivo)}
            </span>
          ) : null}
          {cita.tallerNombre ? (
            <span className="flex items-center gap-[7px]">
              <PinMetaIcon />
              {cita.tallerNombre}
            </span>
          ) : null}
        </div>
      ) : null}

      {allChips.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {allChips.map((chip) => {
            const theme = getJacServiceTheme(chip.id);
            return (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4f8] py-1 pl-1 pr-2.5 text-[12px] font-semibold text-[#1c1c22]"
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.bg, color: theme.fg }}
                >
                  <JacCategoryIcon id={chip.id} className="h-[62%] w-[62%]" />
                </span>
                {chip.label}
              </span>
            );
          })}
        </div>
      ) : null}

      <Link
        href="/app/timeline"
        className="mt-2 flex h-9 items-center justify-center rounded-[13px] bg-[#f1f2f6] text-[13.5px] font-semibold text-[#1c1c22] transition hover:bg-[#e6e7ee]"
      >
        Ver detalle de la cita
      </Link>
    </article>
  );
}

export function JacVehicleChat({
  vehiculoId,
  vehiculoNombre,
  vehiculoModelo,
  placa,
  color,
  saludo,
  logoSrc,
  logoAlt,
  planItems,
  proximaCita,
  initialMessages,
  initialShowAppointmentFlow = false,
  initialAppointmentFollowups = [],
}: JacVehicleChatProps) {
  const [input, setInput] = useState("");
  const [showAppointmentFlow, setShowAppointmentFlow] = useState(initialShowAppointmentFlow);
  const [showServicePicker, setShowServicePicker] = useState(false);
  const [selectedExtraChips, setSelectedExtraChips] = useState<JacCategoriaChip[]>([]);
  const [appointmentTurns, setAppointmentTurns] = useState<AppointmentTurn[]>(
    initialAppointmentFollowups
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { vehiculoId },
      }),
    [vehiculoId]
  );

  const { messages, sendMessage, status, error } = useChat({
    transport,
    messages: initialMessages,
  });

  const isLoading = status === "submitted" || status === "streaming";
  const hasConversation = messages.length > 0 || showAppointmentFlow || appointmentTurns.length > 0;
  const subParts = [placa, color].filter(Boolean).join(" · ");

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isLoading, showAppointmentFlow, showServicePicker, appointmentTurns]);

  function enviar(texto: string) {
    const trimmed = texto.trim();
    if (!trimmed || isLoading) return;
    sendMessage({ text: trimmed });
    setInput("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    enviar(input);
  }

  function handleOpenNextAppointment() {
    setShowAppointmentFlow(true);
    setShowServicePicker(false);
  }

  function handleKeepAppointment() {
    if (!proximaCita) return;
    const fechaLarga = formatCitaDateLong(proximaCita.fechaKey);
    const taller = proximaCita.tallerNombre ?? "su concesionario";
    setShowServicePicker(false);
    setAppointmentTurns((prev) => [
      ...prev,
      { id: `u-keep-${Date.now()}`, kind: "user", text: "Deseo mantener la cita." },
      {
        id: `a-keep-${Date.now()}`,
        kind: "assistant",
        text: `Perfecto. Su cita para el ${fechaLarga} en ${taller} se mantiene registrada tal como aparece en su calendario.`,
        showAppointmentCard: true,
        extraChips: selectedExtraChips,
      },
    ]);
  }

  function handleChooseAnotherDate() {
    const taller = proximaCita?.tallerNombre ?? "su concesionario";
    setShowServicePicker(false);
    setAppointmentTurns((prev) => [
      ...prev,
      { id: `u-date-${Date.now()}`, kind: "user", text: "Prefiero elegir otra fecha." },
      {
        id: `a-date-${Date.now()}`,
        kind: "assistant",
        text: `Por el momento no es posible reprogramar fechas directamente desde este chat. Para acordar una nueva fecha, comuníquese con ${taller} desde la sección Talleres.`,
        showTalleresLink: true,
      },
    ]);
  }

  function handleSelectServiceToAdd(service: JacAddableService) {
    const taller = proximaCita?.tallerNombre ?? "su concesionario";
    const nextChip: JacCategoriaChip = { id: service.id, label: service.chipLabel };
    const nextChips = selectedExtraChips.some((c) => c.id === nextChip.id)
      ? selectedExtraChips
      : [...selectedExtraChips, nextChip];

    setSelectedExtraChips(nextChips);
    setShowServicePicker(false);
    setAppointmentTurns((prev) => [
      ...prev,
      {
        id: `u-svc-${service.id}-${Date.now()}`,
        kind: "user",
        text: `Deseo agregar ${service.phrase}.`,
      },
      {
        id: `a-svc-${service.id}-${Date.now()}`,
        kind: "assistant",
        text: `He tomado nota de su solicitud para añadir ${service.phrase}. Como los cambios sobre citas aún no se envían automáticamente a la agenda del taller, por favor confírmelo directamente con ${taller} en Talleres.`,
        showAppointmentCard: Boolean(proximaCita),
        showTalleresLink: true,
        extraChips: nextChips,
      },
    ]);
  }

  const lastMessageTriggersAppointment = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (msg?.role === "user") {
        return shouldShowAppointmentCard(getMessageText(msg));
      }
    }
    return false;
  }, [messages]);

  const shouldDisplayAppointmentSection =
    showAppointmentFlow || (messages.length > 0 && !isLoading && lastMessageTriggersAppointment);

  return (
    <div
      data-testid="jac-vehicle-chat"
      className="fixed inset-0 z-10 mx-auto flex max-w-lg flex-col bg-[#f3f4f8] text-[#1c1c22]"
    >
      {/* Encabezado */}
      <header className="flex flex-none items-center gap-3 px-5 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link
          href={`/app/vehiculos/${vehiculoId}`}
          aria-label="Volver al detalle del vehículo"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1c1c22] shadow-[0_4px_10px_rgba(0,0,0,0.06)] transition hover:bg-[#f7f8fb]"
        >
          <BackIcon />
        </Link>

        <div className="min-w-0 flex-1">
          <h1 className="jac-title truncate text-[19px] font-bold leading-[1.2] tracking-[-0.03em] text-[#1c1c22]">
            Asistente de servicio
          </h1>
          <p className="mt-[1px] truncate text-[12.5px] text-[#6a6a74]">
            {vehiculoNombre} · {placa}
          </p>
        </div>

        <Image
          src={logoSrc}
          alt={logoAlt}
          width={96}
          height={24}
          className="h-6 w-auto shrink-0"
          priority
        />
      </header>

      {/* Área desplazable */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {/* Tarjeta del vehículo (permanece arriba en inicio y conversación) */}
        <section className="mt-3.5 flex items-center gap-3 rounded-[22px] bg-white px-[14px] py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
          <div className="relative h-10 w-[88px] shrink-0 overflow-hidden rounded-[10px] bg-[#eceef3]">
            <JacCarPhoto
              modelo={vehiculoModelo ?? vehiculoNombre}
              alt={vehiculoNombre}
              sizes="88px"
              priority
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold tracking-[-0.02em] text-[#1c1c22]">
              {vehiculoNombre}
            </p>
            {subParts ? (
              <p className="mt-[1px] truncate text-[12.5px] text-[#6a6a74]">{subParts}</p>
            ) : null}
          </div>
          <span className="ml-auto flex shrink-0 items-center gap-[5px] text-[12px] font-semibold text-[#2f7d4a]">
            <span className="h-[7px] w-[7px] rounded-full bg-[#2f7d4a]" />
            Disponible
          </span>
        </section>

        {error ? (
          <div className="mt-3 rounded-[18px] border border-[#f5c2c7] bg-[#fde8ea] px-4 py-3 text-[13px] text-[#9b1c24]">
            {error.message}
          </div>
        ) : null}

        {/* Estado inicial: saludo + consultas sugeridas */}
        {!hasConversation ? (
          <>
            <section className="mt-[26px] flex flex-col items-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1c1c22] text-white">
                <ChatBubbleIcon className="h-[62%] w-[62%]" />
              </span>
              <h2 className="jac-title mt-3 text-[21px] font-bold tracking-[-0.03em] text-[#1c1c22]">
                {saludo}
              </h2>
              <p className="mt-1.5 max-w-[320px] text-[13.5px] leading-[1.5] text-[#5b5b66]">
                Soy su asistente de servicio. Conozco su {vehiculoNombre} y puedo orientarle sobre
                su mantenimiento, su historial y sus recordatorios.
              </p>
            </section>

            <p className="mx-1.5 mt-[26px] text-[12px] font-bold tracking-[0.06em] text-[#6a6a74]">
              CONSULTAS SUGERIDAS
            </p>

            <section className="mt-2.5 overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
              {JAC_CHAT_SUGERENCIAS.map((sug, index) => (
                <button
                  key={sug.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => enviar(sug.text)}
                  className={
                    index > 0
                      ? "flex w-full items-center gap-2.5 border-t border-[#eeeff3] px-3 py-[9px] text-left transition hover:bg-[#f7f8fb] active:bg-[#f1f2f6] disabled:opacity-50"
                      : "flex w-full items-center gap-2.5 px-3 py-[9px] text-left transition hover:bg-[#f7f8fb] active:bg-[#f1f2f6] disabled:opacity-50"
                  }
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: sug.bg, color: sug.fg }}
                  >
                    <SuggestionIcon icon={sug.icon} />
                  </span>
                  <span className="flex-1 text-[13.5px] font-semibold text-[#1c1c22]">
                    {sug.text}
                  </span>
                  <span className="text-[#9a9aa4]">
                    <ChevronRightIcon />
                  </span>
                </button>
              ))}
            </section>
          </>
        ) : (
          /* Estado de conversación real */
          <div className="pb-2">
            <div className="mt-3.5 flex justify-center">
              <span className="rounded-full bg-[#e6e7ee] px-3 py-1 text-[11.5px] font-semibold text-[#6a6a74]">
                Hoy
              </span>
            </div>

            {messages.map((message, index) => {
              const text = getMessageText(message);
              const isUser = message.role === "user";
              const isStreamingEmpty = !isUser && text === "" && isLoading;
              const prevMessage = index > 0 ? messages[index - 1] : null;
              const prevUserText =
                prevMessage?.role === "user" ? getMessageText(prevMessage) : "";
              const attachPlanCard =
                !isUser &&
                text !== "" &&
                planItems.length > 0 &&
                shouldShowMaintenancePlanCard(prevUserText);

              return (
                <div key={message.id}>
                  <div
                    className={
                      isUser
                        ? "mt-2.5 flex items-end justify-end gap-2"
                        : "mt-2.5 flex items-end gap-2"
                    }
                  >
                    {!isUser ? <AssistantAvatar /> : null}
                    <div
                      className={
                        isUser
                          ? "max-w-[292px] whitespace-pre-wrap rounded-[18px] rounded-br-[6px] bg-[#1c1c22] px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-white"
                          : "max-w-[292px] whitespace-pre-wrap rounded-[18px] rounded-bl-[6px] bg-white px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.05)]"
                      }
                    >
                      {isStreamingEmpty ? (
                        <span className="inline-flex items-center gap-1 py-1 text-[#8a8a95]">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
                        </span>
                      ) : (
                        text
                      )}
                    </div>
                  </div>

                  {/* Ficha Plan de mantenimiento + botones de cita (Propuesta 2) */}
                  {attachPlanCard ? (
                    <>
                      <article
                        data-testid="jac-chat-plan-card"
                        className="ml-9 mt-2.5 max-w-[300px] rounded-[22px] bg-white px-[14px] py-3 shadow-[0_6px_20px_rgba(20,20,30,0.05)]"
                      >
                        <div className="mb-0.5 flex items-center justify-between">
                          <span className="text-[13.5px] font-bold text-[#1c1c22]">
                            Plan de mantenimiento
                          </span>
                          <span className="text-[11.5px] text-[#8a8a95]">{vehiculoNombre}</span>
                        </div>

                        {planItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2.5 border-t border-[#eeeff3] py-[7px]"
                          >
                            <span
                              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full"
                              style={{ backgroundColor: item.bg, color: item.fg }}
                            >
                              <JacCategoryIcon id={item.id} className="h-[62%] w-[62%]" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-semibold leading-tight text-[#1c1c22]">
                                {item.label}
                              </p>
                              <p className="mt-[1px] text-[11.5px] font-medium leading-snug text-[#6a6a74]">
                                {item.detail}
                              </p>
                            </div>
                            <span
                              className="shrink-0 whitespace-nowrap text-[11.5px] font-bold"
                              style={{ color: item.statusColor }}
                            >
                              {item.statusLabel}
                            </span>
                          </div>
                        ))}
                      </article>

                      <div className="ml-9 mt-2.5 flex flex-wrap gap-2">
                        <Link
                          href="/app/centros"
                          className="rounded-full border-[1.5px] border-[#1c1c22] bg-[#1c1c22] px-[14px] py-2 text-[12.5px] font-bold text-white transition hover:bg-[#111116]"
                        >
                          Agendar una cita
                        </Link>
                        <button
                          type="button"
                          onClick={handleOpenNextAppointment}
                          className="rounded-full border-[1.5px] border-[#1c1c22] bg-white px-[14px] py-2 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
                        >
                          Ver mi próxima cita
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}

            {status === "submitted" ? (
              <div className="mt-2.5 flex items-end gap-2">
                <AssistantAvatar />
                <div className="rounded-[18px] rounded-bl-[6px] bg-white px-[14px] py-[11px] shadow-[0_4px_14px_rgba(20,20,30,0.05)]">
                  <span className="inline-flex items-center gap-1 py-1 text-[#8a8a95]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            ) : null}

            {/* Gestión de cita (Propuesta 3) */}
            {shouldDisplayAppointmentSection ? (
              <section data-testid="jac-chat-appointment-section" className="mt-2.5">
                {proximaCita ? (
                  <>
                    <div className="flex items-end gap-2">
                      <AssistantAvatar />
                      <div className="max-w-[292px] rounded-[18px] rounded-bl-[6px] bg-white px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.05)]">
                        {buildJacAppointmentPrompt(vehiculoNombre, proximaCita)}
                      </div>
                    </div>

                    <div className="ml-9 mt-[9px] flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleKeepAppointment}
                        className="rounded-full border-[1.5px] border-[#1c1c22] bg-white px-[13px] py-1.5 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
                      >
                        Mantener la cita
                      </button>
                      <button
                        type="button"
                        onClick={handleChooseAnotherDate}
                        className="rounded-full border-[1.5px] border-[#1c1c22] bg-white px-[13px] py-1.5 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
                      >
                        Elegir otra fecha
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowServicePicker((prev) => !prev)}
                        className="rounded-full border-[1.5px] border-[#1c1c22] bg-white px-[13px] py-1.5 text-[12.5px] font-bold text-[#1c1c22] transition hover:bg-[#f7f8fb]"
                      >
                        Agregar un servicio
                      </button>
                    </div>

                    {showServicePicker ? (
                      <div className="ml-9 mt-2 max-w-[300px] rounded-[18px] bg-white p-3 shadow-[0_4px_14px_rgba(20,20,30,0.05)]">
                        <p className="text-[12px] font-bold text-[#5b5b66]">
                          ¿Qué servicio desea solicitar?
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {JAC_ADDABLE_SERVICES.map((svc) => (
                            <button
                              key={svc.id}
                              type="button"
                              onClick={() => handleSelectServiceToAdd(svc)}
                              className="rounded-full bg-[#f3f4f8] px-3 py-1.5 text-[12px] font-semibold text-[#1c1c22] transition hover:bg-[#e6e7ee]"
                            >
                              {svc.buttonLabel}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {appointmentTurns.length === 0 ? (
                      <AppointmentCard
                        cita={proximaCita}
                        vehiculoNombre={vehiculoNombre}
                        placa={placa}
                        color={color}
                        extraChips={selectedExtraChips}
                      />
                    ) : null}
                  </>
                ) : (
                  <div className="flex items-end gap-2">
                    <AssistantAvatar />
                    <div className="max-w-[292px] rounded-[18px] rounded-bl-[6px] bg-white px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.05)]">
                      <p>
                        Actualmente su {vehiculoNombre} no tiene una cita programada. Puede
                        coordinar una nueva visita directamente con su concesionario en la sección
                        Talleres.
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Link
                          href="/app/centros"
                          className="rounded-full bg-[#1c1c22] px-3.5 py-1.5 text-[12px] font-bold text-white"
                        >
                          Ir a Talleres
                        </Link>
                        <Link
                          href="/app/timeline"
                          className="rounded-full border border-[#1c1c22] px-3.5 py-1.5 text-[12px] font-bold text-[#1c1c22]"
                        >
                          Ver Citas
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {appointmentTurns.map((turn) =>
                  turn.kind === "user" ? (
                    <div key={turn.id} className="mt-2.5 flex items-end justify-end gap-2">
                      <div className="max-w-[292px] rounded-[18px] rounded-br-[6px] bg-[#1c1c22] px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-white">
                        {turn.text}
                      </div>
                    </div>
                  ) : (
                    <div key={turn.id}>
                      <div className="mt-2.5 flex items-end gap-2">
                        <AssistantAvatar />
                        <div className="max-w-[292px] rounded-[18px] rounded-bl-[6px] bg-white px-[14px] py-[11px] text-[13.5px] leading-[1.45] text-[#1c1c22] shadow-[0_4px_14px_rgba(20,20,30,0.05)]">
                          <p>{turn.text}</p>
                          {turn.showTalleresLink ? (
                            <div className="mt-2 flex flex-wrap gap-3 text-[12px]">
                              <Link
                                href="/app/centros"
                                className="font-bold text-[#1c1c22] underline underline-offset-2"
                              >
                                Ir a Talleres
                              </Link>
                              <Link
                                href="/app/timeline"
                                className="font-bold text-[#1c1c22] underline underline-offset-2"
                              >
                                Ver Citas
                              </Link>
                            </div>
                          ) : null}
                        </div>
                      </div>
                      {turn.showAppointmentCard && proximaCita ? (
                        <AppointmentCard
                          cita={proximaCita}
                          vehiculoNombre={vehiculoNombre}
                          placa={placa}
                          color={color}
                          extraChips={turn.extraChips}
                        />
                      ) : null}
                    </div>
                  )
                )}
              </section>
            ) : null}
          </div>
        )}
      </div>

      {/* Campo de mensaje fijo sobre la barra inferior */}
      <div className="flex-none bg-[#f3f4f8] px-4 pb-[calc(92px+env(safe-area-inset-bottom))] pt-2.5">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-full border border-[#e1e2ea] bg-white py-1.5 pl-[18px] pr-1.5 shadow-[0_6px_18px_rgba(20,20,30,0.06)]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escriba su consulta…"
            aria-label="Escriba su consulta"
            disabled={isLoading}
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#1c1c22] placeholder:text-[#8a8a95] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Enviar consulta"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-white transition hover:bg-[#111116] disabled:opacity-40"
          >
            <SendUpIcon />
          </button>
        </form>
      </div>
    </div>
  );
}
