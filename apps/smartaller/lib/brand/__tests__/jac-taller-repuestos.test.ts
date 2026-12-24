import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildJacReposicionTexto,
  buildJacRepuestosCsv,
  buildJacRepuestosData,
  buildJacRepuestosDemoData,
  countJacRepuestosPorCategoria,
  countJacRepuestosPorEstado,
  filterJacRepuestos,
  formatJacRepuestoPrecio,
  getJacRepuestoBarra,
  getJacRepuestoEstado,
} from "../jac-taller-repuestos";

const NOW = new Date("2026-12-23T10:00:00-04:00");

describe("jac-taller-repuestos", () => {
  it("calcula indicadores y estados con los datos de ejemplo", () => {
    const demo = buildJacRepuestosDemoData(NOW);
    assert.equal(demo.tallerNombre, "Concesionario Caracas");
    assert.equal(demo.kpis.total, 14);
    assert.equal(demo.kpis.bajo, 2);
    assert.equal(demo.kpis.agotado, 1);
    assert.equal(demo.kpis.valorInventario, 3783);
    assert.equal(demo.reposicion.length, 3);
    assert.equal(
      buildJacReposicionTexto(demo.reposicion),
      "Filtro de aire del motor y Pastillas de freno traseras están por debajo del mínimo; Batería 12 V 45 Ah no tiene existencias."
    );
  });

  it("clasifica el estado de existencia", () => {
    assert.equal(getJacRepuestoEstado(0, 2), "agotado");
    assert.equal(getJacRepuestoEstado(3, 4), "bajo");
    assert.equal(getJacRepuestoEstado(4, 4), "bajo");
    assert.equal(getJacRepuestoEstado(5, 4), "disponible");
    assert.equal(getJacRepuestoEstado(5, 0), "disponible");
  });

  it("ubica la marca del mínimo dentro de la barra", () => {
    const ok = getJacRepuestoBarra(48, 12);
    assert.equal(ok.barraPct, 100);
    assert.equal(ok.minimoPct, 25);
    const bajo = getJacRepuestoBarra(3, 4);
    assert.ok(bajo.minimoPct != null && bajo.barraPct < bajo.minimoPct);
    assert.equal(getJacRepuestoBarra(0, 2).barraPct, 0);
  });

  it("arma la ficha del filtro de aceite con sus órdenes y vehículos", () => {
    const demo = buildJacRepuestosDemoData(NOW);
    const fa = demo.items.find((i) => i.sku === "FA-1021");
    assert.ok(fa);
    assert.equal(fa.usos.length, 4);
    assert.equal(fa.unidadesUsadas, 4);
    assert.equal(fa.usos[0].fechaLabel, "Hoy");
    assert.equal(fa.usos[1].fechaLabel, "14 oct 2026");
    assert.deepEqual(
      fa.vehiculos.map((v) => [v.modelo, v.servicios]),
      [
        ["Arena Pro", 2],
        ["GX7", 1],
        ["Tepuy Pro", 1],
      ]
    );
    const otro = demo.items.find((i) => i.sku === "FC-3010");
    assert.ok(otro);
    assert.equal(otro.usos.length, 0);
  });

  it("filtra por nombre o SKU, categoría y estado", () => {
    const demo = buildJacRepuestosDemoData(NOW);
    assert.equal(filterJacRepuestos(demo.items, { query: "fa-20" }).length, 1);
    assert.equal(filterJacRepuestos(demo.items, { query: "bateria" }).length, 2);
    assert.equal(filterJacRepuestos(demo.items, { categoria: "frenos" }).length, 3);
    assert.equal(filterJacRepuestos(demo.items, { estado: "bajo" }).length, 2);
    const counts = countJacRepuestosPorEstado(demo.items);
    assert.deepEqual(counts, { todos: 14, disponible: 11, bajo: 2, agotado: 1 });
    const cats = countJacRepuestosPorCategoria(demo.items);
    assert.deepEqual(cats.get("filtros"), { total: 3, reposicion: 1 });
  });

  it("funciona sin la columna categoría", () => {
    const demo = buildJacRepuestosDemoData(NOW, { categoriasDisponibles: false });
    assert.equal(demo.categoriasDisponibles, false);
    assert.ok(demo.items.every((i) => i.categoria === null));
    assert.equal(filterJacRepuestos(demo.items, { categoria: "general" }).length, 14);
    const csv = buildJacRepuestosCsv(demo.items, false);
    assert.ok(!csv.includes("Categoría"));
    assert.ok(buildJacRepuestosCsv(demo.items, true).includes("Categoría"));
  });

  it("usa el símbolo $ y no inventa uso cuando no hay órdenes", () => {
    assert.equal(formatJacRepuestoPrecio(120), "$ 120");
    const data = buildJacRepuestosData({
      repuestos: [],
      usos: [],
      categoriasDisponibles: true,
      now: NOW,
    });
    assert.equal(data.items.length, 0);
    assert.equal(data.kpis.valorInventario, 0);
    assert.equal(data.reposicion.length, 0);
  });
});
