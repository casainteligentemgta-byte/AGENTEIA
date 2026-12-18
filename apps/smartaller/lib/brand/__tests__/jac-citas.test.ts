import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCalendarMonth,
  deriveCitaEstado,
  deriveCitaRecommendation,
  diffCalendarDays,
  extractIsoDateKey,
  formatCitaDateBadge,
  formatCitaDateLong,
  formatHistoryDate,
  formatMonthTitle,
  inferJacServiceIconId,
  stripJacBrand,
} from "../jac-citas";

describe("jac-citas", () => {
  it("evita el corrimiento de un día en fechas guardadas sin hora (00:00:00Z)", () => {
    const key1 = extractIsoDateKey("2026-12-20T00:00:00+00:00");
    const key2 = extractIsoDateKey("2026-12-20");
    assert.equal(key1, "2026-12-20");
    assert.equal(key2, "2026-12-20");

    assert.deepEqual(formatCitaDateBadge("2026-12-20"), {
      weekday: "DOM",
      day: "20",
      month: "DIC",
    });
    assert.equal(formatCitaDateLong("2026-12-20"), "domingo 20 de diciembre");
    assert.deepEqual(formatCitaDateBadge("2027-01-01"), {
      weekday: "VIE",
      day: "1",
      month: "ENE",
    });
  });

  it("construye el calendario de diciembre 2026 iniciando en lunes 30 nov y terminando en domingo 3 ene", () => {
    const cells = buildCalendarMonth(2026, 11);
    assert.equal(cells.length, 35);
    assert.deepEqual(cells[0], { dateKey: "2026-11-30", day: 30, inCurrentMonth: false });
    assert.deepEqual(cells[1], { dateKey: "2026-12-01", day: 1, inCurrentMonth: true });
    assert.deepEqual(cells[34], { dateKey: "2027-01-03", day: 3, inCurrentMonth: false });
    assert.equal(formatMonthTitle(2026, 11), "Diciembre 2026");
  });

  it("deriva el estado Confirmada vs Por confirmar según días calendario", () => {
    assert.equal(diffCalendarDays("2026-12-20", "2026-12-18"), 2);
    assert.equal(deriveCitaEstado("2026-12-20", "2026-12-18"), "confirmada");
    assert.equal(deriveCitaEstado("2027-01-01", "2026-12-18"), "por_confirmar");
  });

  it("elimina menciones redundantes a JAC en textos visibles", () => {
    assert.equal(stripJacBrand("Concesionario JAC Caracas"), "Concesionario Caracas");
    assert.equal(stripJacBrand("JAC Tepuy Pro"), "Tepuy Pro");
    assert.equal(stripJacBrand("Tepuy Pro"), "Tepuy Pro");
  });

  it("clasifica los iconos duotono del historial de servicio", () => {
    assert.equal(
      inferJacServiceIconId("Revisión general y diagnóstico de batería", ["bateria", "general"]),
      "general"
    );
    assert.equal(
      inferJacServiceIconId("Cambio de aceite 5W-30 y revisión de frenos", ["aceite"]),
      "aceite"
    );
    assert.equal(inferJacServiceIconId("Alineación y balanceo", []), "alineacion");
    assert.equal(inferJacServiceIconId("Rotación de neumáticos", ["neumaticos"]), "neumaticos");
  });

  it("formatea fechas del historial sin punto abreviado", () => {
    assert.equal(formatHistoryDate("2026-10-24T14:00:00Z"), "24 oct 2026");
  });

  it("deriva servicio sugerido y recomendación solo desde categorías reales con atención o críticas", () => {
    const empty = deriveCitaRecommendation([
      { id: "aceite", label: "Aceite", estado: "bien", fechaRevision: null, notas: null, fuente: "categorias" },
    ]);
    assert.equal(empty.servicioSugerido, null);
    assert.equal(empty.categoriasSugeridas.length, 0);
    assert.equal(empty.recomendacion, null);

    const rec = deriveCitaRecommendation([
      { id: "neumaticos", label: "Neumáticos", estado: "atencion", fechaRevision: null, notas: null, fuente: "categorias" },
      { id: "bateria", label: "Batería", estado: "critico", fechaRevision: null, notas: null, fuente: "categorias" },
    ]);
    assert.equal(rec.servicioSugerido?.categoriaId, "bateria");
    assert.equal(rec.servicioSugerido?.titulo, "Sustitución de batería");
    assert.deepEqual(
      rec.categoriasSugeridas.map((c) => c.id),
      ["bateria", "neumaticos"]
    );
    assert.equal(
      rec.recomendacion,
      "Le recomendamos incluir la sustitución de la batería y la rotación de neumáticos en esta visita."
    );
  });
});
