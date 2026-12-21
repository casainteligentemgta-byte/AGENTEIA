import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildJacMantenimientosData,
  buildJacMantenimientosDemoData,
  buildMantenimientosCsv,
  extractVoltajeBateria,
  filterJacMantenimientos,
  inferMantenimientoCategoria,
  inferMantenimientoEtapa,
} from "../jac-taller-mantenimientos";

describe("jac-taller-mantenimientos", () => {
  it("infiere la categoría correcta a partir de la descripción del servicio", () => {
    assert.equal(inferMantenimientoCategoria("Revisión de frenos y pastillas"), "frenos");
    assert.equal(inferMantenimientoCategoria("Cambio de aceite y filtro"), "aceite");
    assert.equal(inferMantenimientoCategoria("Diagnóstico eléctrico de batería"), "bateria");
    assert.equal(inferMantenimientoCategoria("Rotación de neumáticos"), "neumaticos");
    assert.equal(inferMantenimientoCategoria("Alineación y balanceo"), "alineacion");
    assert.equal(inferMantenimientoCategoria("Cambio de refrigerante"), "fluidos");
    assert.equal(inferMantenimientoCategoria("Inspección general"), "general");
  });

  it("respeta la etapa persistida y usa degradación elegante cuando etapa es null", () => {
    const now = new Date("2026-12-20T15:00:00-04:00");
    assert.deepEqual(inferMantenimientoEtapa("listo_entrega", "2026-12-10T12:00:00Z", now), {
      etapa: "listo_entrega",
      persistida: true,
    });
    assert.deepEqual(inferMantenimientoEtapa(null, "2026-12-20T14:00:00Z", now), {
      etapa: "en_servicio",
      persistida: false,
    });
    assert.deepEqual(inferMantenimientoEtapa(null, "2026-12-15T14:00:00Z", now), {
      etapa: "entregado",
      persistida: false,
    });
  });

  it("extrae voltaje de batería numérico o en texto", () => {
    assert.equal(extractVoltajeBateria({ voltaje_bateria: 12.5 }), 12.5);
    assert.equal(extractVoltajeBateria({ voltaje_bateria: "12,4" }), 12.4);
    assert.equal(extractVoltajeBateria(null), null);
  });

  it("calcula los indicadores únicamente con registros reales y sin repetir JAC", () => {
    const demo = buildJacMantenimientosDemoData();
    assert.equal(demo.tallerNombre, "Concesionario Caracas");
    assert.equal(demo.kpis.serviciosHoy, 4);
    assert.equal(demo.kpis.serviciosMes, 6);
    assert.equal(demo.kpis.vehiculosAtendidosMes, 6);
    assert.equal(demo.kpis.importeMes, 615);
    for (const item of demo.items) {
      assert.ok(!/\bJAC\b/i.test(item.modelo), `Modelo no debe repetir marca: ${item.modelo}`);
    }
  });

  it("devuelve indicadores en cero cuando no existen mantenimientos", () => {
    const empty = buildJacMantenimientosData({
      tallerNombre: "Concesionario JAC Caracas",
      mantenimientos: [],
      vehiculos: [],
      now: new Date("2026-12-20T15:00:00-04:00"),
    });
    assert.equal(empty.kpis.serviciosHoy, 0);
    assert.equal(empty.kpis.serviciosMes, 0);
    assert.equal(empty.kpis.vehiculosAtendidosMes, 0);
    assert.equal(empty.kpis.importeMes, 0);
    assert.equal(empty.items.length, 0);
  });

  it("filtra por búsqueda, etapa, categoría y periodo", () => {
    const demo = buildJacMantenimientosDemoData();
    const now = new Date("2026-12-20T15:30:00-04:00");

    const byPlate = filterJacMantenimientos(demo.items, { query: "AB11N04", now });
    assert.equal(byPlate.length, 1);
    assert.equal(byPlate[0]?.servicio, "Revisión de frenos");

    const byStage = filterJacMantenimientos(demo.items, { etapa: "en_servicio", now });
    assert.equal(byStage.length, 2);

    const byCat = filterJacMantenimientos(demo.items, { categoria: "aceite", now });
    assert.equal(byCat.length, 1);
    assert.equal(byCat[0]?.placa, "AB10G03");
  });

  it("genera CSV con BOM UTF-8 y columnas esperadas", () => {
    const demo = buildJacMantenimientosDemoData();
    const csv = buildMantenimientosCsv(demo.items.slice(0, 1));
    assert.ok(csv.startsWith("\uFEFFFecha,Hora,Placa,Vehículo,Cliente,Servicio,Categoría,Etapa"));
    assert.ok(csv.includes("AB11N04"));
    assert.ok(csv.includes("Revisión de frenos"));
  });
});
