"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createVehicle } from "@/app/actions/vehicles";
import type { TipoVehiculo } from "@/lib/vehicles/types";
import { getConfigTipoVehiculo, listarTiposVehiculo } from "@/lib/vehicles/templates";
import { getBrand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import {
  JacChevronIcon,
  JacFieldDuoIcon,
  JacVehicleTypeDuoIcon,
  type JacFieldIconName,
} from "@/components/jac/jac-vehicle-form-icons";

/**
 * Pantalla JAC «Añadir vehículo», propuesta 3 «Ficha del vehículo» (aprobada por Luis).
 * Solo se usa con la marca JAC. SmartTaller sigue usando AddVehicleForm.
 */

type FieldId = "modelo" | "placa" | "nick" | "color" | "odometro" | "codigo_reclamo";

/** Mensajes del servidor en tuteo → trato de usted (solo en esta pantalla JAC). */
const ERRORES_USTED: Record<string, string> = {
  "Revisa los datos del formulario": "Revise los datos del formulario.",
  "Debes iniciar sesión": "Debe iniciar sesión.",
  "Ya tienes un vehículo con esa placa o identificador":
    "Ya tiene un vehículo con esa placa o identificador.",
  "Código de vehículo incorrecto. Pídelo en recepción de tu taller.":
    "El código de vinculación no es correcto. Solicítelo en la recepción de su taller.",
  "Esta placa está registrada en un taller. Ingresa el código de este vehículo (te lo da recepción; no es el de Telegram).":
    "Esta placa está registrada en un taller. Indique el código de vinculación de este vehículo (se lo proporciona recepción; no corresponde al código de Telegram).",
  "Demasiados intentos. Espera un momento e inténtalo de nuevo.":
    "Demasiados intentos. Espere un momento e inténtelo de nuevo.",
  "Este vehículo aún no tiene código de reclamo. Pídelo en recepción para que lo generen.":
    "Este vehículo aún no tiene código de vinculación. Solicítelo en recepción para que lo generen.",
};

function formalError(message: string): string {
  return ERRORES_USTED[message] ?? message;
}

const inputClass =
  "h-[48px] w-full rounded-2xl border border-[#e6e7ee] bg-[#f8f8fb] px-4 text-[15px] text-[#1c1c22] outline-none transition placeholder:text-[#a0a0aa] focus:border-[#1c1c22] focus:bg-white";

function Row({
  id,
  icon,
  label,
  optional,
  required,
  value,
  placeholder,
  open,
  onToggle,
  invalid,
  children,
}: {
  id: FieldId;
  icon: JacFieldIconName;
  label: string;
  optional?: boolean;
  required?: boolean;
  value: string;
  placeholder: string;
  open: boolean;
  onToggle: () => void;
  invalid?: boolean;
  children: React.ReactNode;
}) {
  const set = value.trim().length > 0;
  return (
    <div className="border-b border-[#eeeff4] last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`jac-field-${id}`}
        className="flex w-full items-center gap-3 py-[13px] text-left"
      >
        <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
          <JacFieldDuoIcon name={icon} className="h-[62%] w-[62%] overflow-visible" />
        </span>
        <span className="min-w-0 flex-1 text-[14px] font-semibold leading-tight text-[#1c1c22]">
          {label}
          {required ? <span className="ml-1 font-bold text-[#b4530f]">*</span> : null}
          {optional ? <small className="ml-1.5 text-[12px] font-medium text-[#8a8a94]">(opcional)</small> : null}
        </span>
        <span
          className={cn(
            "ml-auto flex max-w-[48%] flex-none items-center gap-1 text-right text-[14px]",
            set ? "font-semibold text-[#1c1c22]" : invalid ? "font-semibold text-[#b42318]" : "text-[#a0a0aa]"
          )}
        >
          <span className="truncate">{set ? value : placeholder}</span>
          <JacChevronIcon
            className={cn("h-[17px] w-[17px] flex-none text-[#8a8a94] transition-transform", open && "rotate-90")}
          />
        </span>
      </button>
      <div id={`jac-field-${id}`} hidden={!open} className="pb-4 pl-[50px]">
        {children}
      </div>
    </div>
  );
}

export function JacAddVehicleForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const brand = getBrand();
  const catalog = brand.vehicleCatalog;
  const formCopy = brand.copy.vehicleForm;

  const [tipo, setTipo] = useState<TipoVehiculo>("auto");
  const [modelo, setModelo] = useState("");
  const [placa, setPlaca] = useState("");
  const [nick, setNick] = useState("");
  const [color, setColor] = useState("");
  const [odometro, setOdometro] = useState("");
  const [codigo, setCodigo] = useState("");
  const [open, setOpen] = useState<FieldId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<FieldId[]>([]);
  const errorRef = useRef<HTMLParagraphElement>(null);

  const config = getConfigTipoVehiculo(tipo);
  const horas = config.unidadOdometro === "horas";
  const marca = catalog.lockedMarca ?? "JAC";
  const modelos = catalog.models;

  useEffect(() => {
    if (!open) return;
    const el = document.getElementById(`jac-input-${open}`);
    el?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  const toggle = (id: FieldId) => setOpen((cur) => (cur === id ? null : id));

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const faltan: FieldId[] = [];
    if (!modelo) faltan.push("modelo");
    if (placa.trim().length < 2) faltan.push("placa");
    if (faltan.length) {
      setMissing(faltan);
      setOpen(faltan[0]);
      setError(
        faltan.length === 2
          ? "Seleccione el modelo e indique la placa para registrar su vehículo."
          : faltan[0] === "modelo"
            ? "Seleccione el modelo de su vehículo."
            : "Indique la placa de su vehículo."
      );
      return;
    }
    setMissing([]);

    startTransition(async () => {
      const result = await createVehicle({
        tipo_vehiculo: tipo,
        nick,
        marca,
        modelo,
        color,
        placa,
        odometro,
        codigo_reclamo: codigo,
      });

      if (!result.success) {
        setError(formalError(result.error));
        if (result.fieldErrors?.codigo_reclamo) setOpen("codigo_reclamo");
        if (result.fieldErrors?.placa) setOpen("placa");
        return;
      }

      router.push(`/app/vehiculos/${result.data!.id}`);
      router.refresh();
    });
  };

  const tipoLabel = config.label;

  return (
    <form onSubmit={handleSubmit} noValidate className="pb-2">
      <div className="px-5 pt-4">
        <h1 className="text-[26px] font-bold leading-[1.2] tracking-[-0.035em] text-[#1c1c22]">Añadir vehículo</h1>
        <p className="mt-[5px] text-[13.5px] leading-[1.45] text-[#5b5b66]">
          Complete la ficha de su vehículo. Podrá consultarla luego desde el inicio.
        </p>
      </div>

      <section
        aria-label="Vista previa de la ficha"
        className="relative mx-5 mt-4 min-h-[176px] overflow-hidden rounded-3xl bg-[#1c1c22] p-[18px] text-white"
      >
        <p className="text-[11px] font-bold tracking-[0.16em] text-[#b9b9c4]">VISTA PREVIA DE LA FICHA</p>
        <p className="mt-1.5 whitespace-nowrap text-[22px] font-bold leading-[1.2] tracking-[-0.03em]">
          {modelo || "Seleccione el modelo"}
        </p>
        <p className="mt-[3px] max-w-[64%] text-[13px] text-[#c9c9d2]">
          {tipoLabel} · Marca {marca}
          {color.trim() ? ` · ${color.trim()}` : ""}
          {nick.trim() ? ` · ${nick.trim()}` : ""}
        </p>
        <p
          className={cn(
            "mt-3.5 inline-flex rounded-lg border-[1.5px] border-white/35 px-3 py-1 text-[13px] font-bold tracking-[0.12em]",
            placa.trim() ? "text-white" : "text-[#d9d9e0]"
          )}
        >
          {placa.trim() ? placa.trim().toUpperCase() : "PLACA"}
        </p>
        <p className="mt-3 text-[11.5px] text-[#9a9aa6]">Se completará con los datos que indique.</p>
        <div className="absolute -right-1.5 top-[22px] h-32 w-32 text-white opacity-90">
          <JacVehicleTypeDuoIcon tipo={tipo} className="h-full w-full" />
        </div>
      </section>

      <div className="mx-5 mt-5">
        <h2 className="text-[17px] font-bold tracking-[-0.025em] text-[#1c1c22]">{formCopy.typeLabel}</h2>
      </div>
      <div className="mx-5 mt-2.5 grid grid-cols-4 gap-2" role="radiogroup" aria-label={formCopy.typeLabel}>
        {listarTiposVehiculo().map((t) => {
          const selected = tipo === t.tipo;
          const wide = t.tipo === "jumbo";
          return (
            <button
              key={t.tipo}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTipo(t.tipo)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-[18px] border-[1.5px] bg-white px-[3px] pb-2 pt-2.5 shadow-[0_4px_12px_rgba(20,20,30,0.04)] transition",
                wide ? "col-span-2 flex-row gap-2.5" : "flex-col",
                selected ? "border-[#1c1c22]" : "border-transparent"
              )}
            >
              <span
                className={cn(
                  "flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full",
                  selected ? "bg-[#1c1c22] text-white" : "bg-[#eef0f6] text-[#3a3a44]"
                )}
              >
                <JacVehicleTypeDuoIcon tipo={t.tipo} className="h-[62%] w-[62%] overflow-visible" />
              </span>
              <span
                className={cn(
                  "text-center text-[10.5px] leading-[1.2]",
                  selected ? "font-bold text-[#1c1c22]" : "font-semibold text-[#5b5b66]"
                )}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mx-5 mt-5 flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold tracking-[-0.025em] text-[#1c1c22]">Datos del vehículo</h2>
        <span className="text-[12.5px] font-semibold text-[#6a6a74]">
          <span className="font-bold text-[#b4530f]">*</span> Obligatorio
        </span>
      </div>
      <div className="mx-5 mt-2.5 rounded-[22px] bg-white px-4 py-1 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
        <Row
          id="modelo"
          icon="modelo"
          label="Modelo"
          required
          value={modelo}
          placeholder="Seleccione"
          open={open === "modelo"}
          onToggle={() => toggle("modelo")}
          invalid={missing.includes("modelo")}
        >
          <label htmlFor="jac-input-modelo" className="sr-only">
            Modelo
          </label>
          <select
            id="jac-input-modelo"
            name="modelo"
            value={modelo}
            onChange={(e) => {
              setModelo(e.target.value);
              setMissing((m) => m.filter((x) => x !== "modelo"));
              if (e.target.value) setOpen(null);
            }}
            className={inputClass}
          >
            <option value="">{formCopy.modelPlaceholder}</option>
            {modelos.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Row>

        <Row
          id="placa"
          icon="placa"
          label="Placa"
          required
          value={placa.trim().toUpperCase()}
          placeholder="Indique la placa"
          open={open === "placa"}
          onToggle={() => toggle("placa")}
          invalid={missing.includes("placa")}
        >
          <label htmlFor="jac-input-placa" className="sr-only">
            Placa
          </label>
          <input
            id="jac-input-placa"
            name="placa"
            value={placa}
            onChange={(e) => {
              setPlaca(e.target.value);
              setMissing((m) => m.filter((x) => x !== "placa"));
            }}
            placeholder={formCopy.platePlaceholder}
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={20}
            className={cn(inputClass, "uppercase placeholder:normal-case")}
          />
        </Row>

        <div className="flex items-center gap-3 border-b border-[#eeeff4] py-[13px]">
          <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-[#eef0f6] text-[#1c1c22]">
            <JacFieldDuoIcon name="marca" className="h-[62%] w-[62%] overflow-visible" />
          </span>
          <span className="text-[14px] font-semibold text-[#1c1c22]">Marca</span>
          <span className="ml-auto flex items-center gap-1 text-[14px] font-semibold text-[#1c1c22]">
            {marca}
            <JacFieldDuoIcon name="lock" className="h-[17px] w-[17px] text-[#8a8a94]" />
            <span className="sr-only">(asignada automáticamente)</span>
          </span>
          <input type="hidden" name="marca" value={marca} readOnly />
        </div>

        <Row
          id="nick"
          icon="alias"
          label="Alias"
          optional
          value={nick.trim()}
          placeholder="Añadir"
          open={open === "nick"}
          onToggle={() => toggle("nick")}
        >
          <label htmlFor="jac-input-nick" className="sr-only">
            Alias
          </label>
          <input
            id="jac-input-nick"
            name="nick"
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            placeholder={formCopy.nickPlaceholder.replace("{tipo}", config.labelCorto)}
            maxLength={60}
            className={inputClass}
          />
        </Row>

        <Row
          id="color"
          icon="color"
          label="Color"
          optional
          value={color.trim()}
          placeholder="Añadir"
          open={open === "color"}
          onToggle={() => toggle("color")}
        >
          <label htmlFor="jac-input-color" className="sr-only">
            Color
          </label>
          <input
            id="jac-input-color"
            name="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder={formCopy.colorPlaceholder}
            maxLength={40}
            className={inputClass}
          />
        </Row>

        <Row
          id="odometro"
          icon="km"
          label={horas ? "Horas de motor" : "Kilometraje"}
          optional
          value={odometro.trim()}
          placeholder="Añadir"
          open={open === "odometro"}
          onToggle={() => toggle("odometro")}
        >
          <label htmlFor="jac-input-odometro" className="sr-only">
            {horas ? "Horas de motor (opcional)" : "Kilometraje (opcional)"}
          </label>
          <input
            id="jac-input-odometro"
            name="odometro"
            value={odometro}
            onChange={(e) => setOdometro(e.target.value)}
            placeholder={horas ? "1250" : "10694"}
            inputMode="numeric"
            className={inputClass}
          />
        </Row>
      </div>
      {catalog.modelsProvisional && (
        <p className="mx-6 mt-2 text-[12px] leading-[1.4] text-[#7a7a84]">
          Catálogo de modelos disponibles en Venezuela. Sujeto a confirmación.
        </p>
      )}

      <div className="mx-5 mt-5">
        <h2 className="text-[17px] font-bold tracking-[-0.025em] text-[#1c1c22]">Vinculación con el taller</h2>
      </div>
      <div className="mx-5 mt-2.5 rounded-[22px] bg-white px-4 py-1 shadow-[0_6px_20px_rgba(20,20,30,0.05)]">
        <Row
          id="codigo_reclamo"
          icon="codigo"
          label="Código de vinculación"
          optional
          value={codigo.trim().toUpperCase()}
          placeholder="Añadir"
          open={open === "codigo_reclamo"}
          onToggle={() => toggle("codigo_reclamo")}
        >
          <label htmlFor="jac-input-codigo_reclamo" className="sr-only">
            Código de vinculación (opcional)
          </label>
          <input
            id="jac-input-codigo_reclamo"
            name="codigo_reclamo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. ABCD2345"
            autoComplete="off"
            maxLength={12}
            className={cn(inputClass, "uppercase placeholder:normal-case")}
          />
        </Row>
      </div>
      <p className="mx-6 mt-2 text-[12px] leading-[1.4] text-[#7a7a84]">
        Se lo proporciona recepción si su vehículo ya fue atendido en el taller. No corresponde al código de
        Telegram.
      </p>

      {error && (
        <p
          ref={errorRef}
          role="alert"
          className="mx-5 mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mx-5 mt-5 flex gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-[52px] flex-1 items-center justify-center rounded-2xl bg-[#e6e7ee] text-[15px] font-semibold text-[#1c1c22]"
        >
          {formCopy.cancel}
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex h-[52px] flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-[#1c1c22] text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Registrar vehículo
        </button>
      </div>
    </form>
  );
}
