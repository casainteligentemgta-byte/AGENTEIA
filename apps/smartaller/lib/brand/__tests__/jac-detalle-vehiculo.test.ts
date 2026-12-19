import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildJacModuleCardData,
  formatJacCentroNombre,
  formatJacEventosTexto,
  formatJacFechaCorta,
  formatJacFichaSubtitulo,
  formatJacModeloTitulo,
  formatJacOdometer,
  formatJacRecordatoriosTexto,
  formatJacVisitasTexto,
} from "../jac-detalle-vehiculo";
import type { MantenimientoHistorial, RecordatorioUsuario } from "@/lib/data/vehicle-history";

describe("jac-detalle-vehiculo helpers", () => {
  it("formatea el nombre del taller sin repetir JAC", () => {
    assert.equal(formatJacCentroNombre("Concesionario JAC Caracas"), "Concesionario Caracas");
    assert.equal(formatJacCentroNombre("Concesionario Caracas"), "Concesionario Caracas");
    assert.equal(formatJacCentroNombre(null), "Sin registrar");
  });

  it("formatea modelo y subtítulo de la ficha del vehículo", () => {
    assert.equal(
      formatJacModeloTitulo({ modelo: "JAC Tepuy Pro", nick: "Tepuy", placa: "AA90T01" }),
      "Tepuy Pro"
    );
    assert.equal(
      formatJacFichaSubtitulo({ nick: "Tepuy", color: "Blanco", anio: 2026 }),
      "Alias: Tepuy · Blanco · 2026"
    );
    assert.equal(
      formatJacFichaSubtitulo({ nick: null, color: "Blanco", anio: 2026 }),
      "Blanco · 2026"
    );
  });

  it("formatea kilometraje y fechas cortas en español sin punto final en el mes", () => {
    assert.equal(formatJacOdometer(42150, "km"), "42.150 km");
    assert.equal(formatJacOdometer(120, "horas"), "120 h");
    assert.equal(formatJacOdometer(null, "km"), "—");
    assert.equal(formatJacFechaCorta("2026-10-24T14:00:00.000Z"), "24 de oct de 2026");
    assert.equal(formatJacFechaCorta("2025-12-03"), "3 de dic de 2025");
  });

  it("pluraliza visitas, eventos y recordatorios sin usar (s)", () => {
    assert.equal(formatJacVisitasTexto(1), "1 visita");
    assert.equal(formatJacVisitasTexto(6), "6 visitas");
    assert.equal(formatJacEventosTexto(1), "1 evento");
    assert.equal(formatJacEventosTexto(6), "6 eventos");
    assert.equal(formatJacRecordatoriosTexto(1), "1 recordatorio requiere atención");
    assert.equal(formatJacRecordatoriosTexto(2), "2 recordatorios requieren atención");
  });

  it("calcula datos de módulo de mantenimiento y barra de progreso", () => {
    const historial: MantenimientoHistorial[] = [
      {
        id: "m1",
        descripcion: "Cambio de aceite y filtro 5W-30",
        kilometraje: 35800,
        created_at: "2026-07-21T12:00:00.000Z",
        taller_nombre: "Concesionario JAC Caracas",
        detalle_revision: null,
        placa: "AA90T01",
        costo: null,
        taller_id: null,
        esRecepcion: false,
        repuestos: [],
      },
    ];
    const proximo: RecordatorioUsuario = {
      id: "r1",
      fecha_programada: "2026-12-20",
      kilometraje_objetivo: 45000,
      estado: "pendiente",
    };

    const card = buildJacModuleCardData(
      { id: "aceite", label: "Aceite" },
      "Aceite",
      6,
      historial,
      42150,
      proximo
    );

    assert.equal(card.tieneUltimo, true);
    assert.equal(card.ultimoKm, 35800);
    assert.equal(card.proximoKm, 45000);
    assert.equal(card.proximoFecha, "2026-12-20");
    assert.equal(card.progreso, 100);
  });
});
