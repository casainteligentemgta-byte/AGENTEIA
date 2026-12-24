import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addMonths,
  buildJacRecordatoriosDemoData,
  buildRecordatorioAutomaticoFormal,
  computeKpis,
  countPills,
  filterRecordatoriosBase,
  grupoPorDias,
  monthGrid,
} from "@/lib/brand/jac-taller-recordatorios";

describe("Recordatorios JAC · datos de ejemplo", () => {
  const data = buildJacRecordatoriosDemoData();

  it("agrupa los 8 recordatorios del seed por urgencia", () => {
    assert.equal(data.items.length, 8);
    const k = computeKpis(data.items);
    assert.deepEqual(k, { vencidos: 0, hoy: 3, semana: 3, pendientes: 8 });
    assert.equal(data.items.filter((i) => i.grupo === "proximos").length, 2);
  });

  it("no inventa confirmaciones ni muestra la marca en el nombre del taller", () => {
    assert.ok(data.items.every((i) => i.confirmadoAt == null));
    assert.equal(data.tallerNombre, "Concesionario Caracas");
  });

  it("prepara el mensaje formal con trato de usted y enlace wa.me", () => {
    const sofia = data.items.find((i) => i.placa === "AB14V07")!;
    assert.match(sofia.mensaje, /^Estimado\/a Sofía, reciba un cordial saludo\./);
    assert.match(sofia.mensaje, /su La Venezolana Pro \(placa AB14V07\)/);
    assert.ok(!/\btu\b|\bte\b/.test(sofia.mensaje));
    assert.ok(sofia.whatsappUrl?.startsWith("https://wa.me/584149995678?text="));
  });

  it("busca por placa, propietario o modelo", () => {
    const base = { estado: "todos" as const, confirmacion: "todas" as const };
    assert.equal(filterRecordatoriosBase(data.items, { ...base, query: "carlos" }).length, 2);
    assert.equal(filterRecordatoriosBase(data.items, { ...base, query: "ab15" }).length, 1);
    assert.equal(countPills(data.items).completados, 0);
  });
});

describe("Recordatorios JAC · utilidades", () => {
  it("clasifica por días", () => {
    assert.equal(grupoPorDias(-2), "vencidos");
    assert.equal(grupoPorDias(0), "hoy");
    assert.equal(grupoPorDias(7), "semana");
    assert.equal(grupoPorDias(8), "proximos");
  });

  it("arma la cuadrícula mensual desde el lunes", () => {
    const g = monthGrid(2026, 12);
    assert.equal(g.length, 5);
    assert.equal(g[0][0], "2026-11-30");
    assert.equal(g[4][6], "2027-01-03");
    assert.deepEqual(addMonths(2026, 12, 1), { year: 2027, month: 1 });
    assert.deepEqual(addMonths(2027, 1, -1), { year: 2026, month: 12 });
  });

  it("redacta el mensaje automático formal", () => {
    const m = buildRecordatorioAutomaticoFormal({
      nombre: "Sofía Díaz",
      modelo: "JAC La Venezolana Pro",
      placa: "AB14V07",
      fecha: "2026-12-23",
      kilometrajeObjetivo: 17000,
      tallerNombre: "Concesionario JAC Caracas",
      formatKm: (km) => km.toLocaleString("es-VE") + " km",
    });
    assert.equal(
      m,
      "Estimado/a Sofía, reciba un cordial saludo. Le recordamos que el próximo servicio de su La Venezolana Pro (placa AB14V07) está programado para el 23 dic 2026, a los 17.000 km. Si desea confirmar o reprogramar su cita, con gusto le atenderemos. Atentamente, Concesionario Caracas."
    );
  });
});
