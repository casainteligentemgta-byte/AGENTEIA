import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildJacVehiculosData,
  buildJacVehiculosDemoData,
  buildRecordatorioMensaje,
  buildRecordatorioWhatsAppUrl,
  countJacVehiculosPorEstado,
  extractRevisionItems,
  filterJacVehiculos,
  formatDiasRelativos,
} from "../jac-taller-vehiculos";

const NOW = new Date("2026-12-22T10:00:00-04:00");

describe("jac-taller-vehiculos", () => {
  it("calcula indicadores y estados con los datos de demostración del seed", () => {
    const demo = buildJacVehiculosDemoData(NOW);
    assert.equal(demo.tallerNombre, "Concesionario Caracas");
    assert.equal(demo.kpis.vehiculosRegistrados, 12);
    assert.equal(demo.kpis.servicioPendienteOProximo, 8);
    assert.equal(demo.kpis.atendidosMes, 4);
    assert.equal(demo.kpis.propietarios, 11);
    const counts = countJacVehiculosPorEstado(demo.items);
    assert.equal(counts.taller, 4);
    assert.equal(counts.pendiente, 3);
    assert.equal(counts.proximo, 5);
    assert.equal(counts.sin, 0);
  });

  it("arma la ficha del Tepuy Pro solo con su historial real", () => {
    const demo = buildJacVehiculosDemoData(NOW);
    const tepuy = demo.items.find((i) => i.placa === "AA90T01");
    assert.ok(tepuy);
    assert.equal(tepuy.modelo, "Tepuy Pro");
    assert.equal(tepuy.anio, 2026);
    assert.equal(tepuy.historial.length, 6);
    assert.equal(tepuy.historialTotal, 530);
    assert.equal(tepuy.vinculado, true);
    assert.equal(tepuy.vehiculosPropietario, 2);
    assert.equal(tepuy.proximo?.kmObjetivo, 45000);
    assert.equal(tepuy.proximo?.dias, 2);
    assert.equal(tepuy.proximo?.faltanKm, 2850);
    assert.equal(tepuy.revision?.items.length, 4);
    assert.equal(tepuy.repuestos.length, 0);
    assert.equal(tepuy.serialCarroceria, null);
    assert.equal(tepuy.inspeccionRegistrada, false);
  });

  it("no inventa historial para vehículos sin servicios", () => {
    const demo = buildJacVehiculosDemoData(NOW);
    const v = demo.items.find((i) => i.placa === "AB14V07");
    assert.ok(v);
    assert.equal(v.historial.length, 0);
    assert.equal(v.ultimoServicio, null);
    assert.equal(v.revision, null);
    assert.equal(v.estado, "pendiente");
  });

  it("devuelve datos vacíos y honestos cuando no hay vehículos", () => {
    const empty = buildJacVehiculosData({
      tallerNombre: "Concesionario JAC Caracas",
      vehiculos: [],
      servicios: [],
      recordatorios: [],
      cargaFallida: true,
      now: NOW,
    });
    assert.equal(empty.items.length, 0);
    assert.equal(empty.cargaFallida, true);
    assert.equal(empty.kpis.vehiculosRegistrados, 0);
  });

  it("busca por placa, propietario, modelo o serial y filtra por estado", () => {
    const demo = buildJacVehiculosDemoData(NOW);
    assert.equal(filterJacVehiculos(demo.items, { query: "aa90t01" }).length, 1);
    assert.equal(filterJacVehiculos(demo.items, { query: "mendez" }).length, 2);
    assert.equal(filterJacVehiculos(demo.items, { query: "savanna" }).length, 1);
    assert.equal(filterJacVehiculos(demo.items, { modelo: "GX7" }).length, 2);
    assert.equal(filterJacVehiculos(demo.items, { anio: "2024" }).length, 3);
    assert.equal(filterJacVehiculos(demo.items, { estado: "taller" }).length, 4);

    const conSerial = buildJacVehiculosData({
      vehiculos: [
        {
          id: "v1",
          placa: "XX1",
          nombre_cliente: "Ana",
          telefono_cliente: null,
          modelo: "Nevado",
          serial_carroceria: "LJ123ABC",
          created_at: "2026-12-01T12:00:00Z",
        },
      ],
      servicios: [],
      recordatorios: [],
      now: NOW,
    });
    assert.equal(filterJacVehiculos(conSerial.items, { query: "lj123" }).length, 1);
  });

  it("ignora recordatorios completados o cancelados", () => {
    const data = buildJacVehiculosData({
      vehiculos: [
        {
          id: "v1",
          placa: "XX1",
          nombre_cliente: "Ana",
          telefono_cliente: null,
          modelo: "Nevado",
          created_at: "2026-12-01T12:00:00Z",
        },
      ],
      servicios: [],
      recordatorios: [
        {
          id: "r1",
          vehiculo_id: "v1",
          fecha_programada: "2026-12-23",
          kilometraje_objetivo: 1000,
          estado: "completado",
        },
      ],
      now: NOW,
    });
    assert.equal(data.items[0].proximo, null);
    assert.equal(data.items[0].estado, "sin");
  });

  it("extrae la revisión por categorías", () => {
    const items = extractRevisionItems({
      categorias: {
        bateria: { estado: "critico", notas: "12,0 V" },
        aceite: { estado: "bien" },
      },
    });
    assert.deepEqual(
      items.map((i) => [i.nombre, i.estadoLabel]),
      [
        ["Aceite", "En orden"],
        ["Batería", "Requiere atención"],
      ]
    );
    assert.equal(extractRevisionItems(null).length, 0);
  });

  it("arma el enlace de WhatsApp con un mensaje formal y lo desactiva sin teléfono", () => {
    const demo = buildJacVehiculosDemoData(NOW);
    const tepuy = demo.items.find((i) => i.placa === "AA90T01")!;
    const url = buildRecordatorioWhatsAppUrl(tepuy, demo.tallerNombre);
    assert.ok(url);
    assert.ok(url.startsWith("https://wa.me/584141234567?text="));
    const msg = decodeURIComponent(url.split("text=")[1]);
    assert.ok(msg.includes("Estimado/a Carlos"));
    assert.ok(msg.includes("24 dic 2026"));
    assert.ok(msg.includes("45.000 km"));
    assert.ok(!/\bJAC\b/.test(msg));
    assert.ok(msg.includes("Concesionario Caracas"));

    assert.equal(
      buildRecordatorioWhatsAppUrl({ ...tepuy, telefono: null }, demo.tallerNombre),
      null
    );
    const sinProximo = demo.items.find((i) => i.placa === "AB10G03")!;
    assert.ok(buildRecordatorioMensaje(sinProximo, demo.tallerNombre).includes("coordinar"));
  });

  it("formatea días relativos", () => {
    assert.equal(formatDiasRelativos(0), "Hoy");
    assert.equal(formatDiasRelativos(2), "En 2 días");
    assert.equal(formatDiasRelativos(-3), "Hace 3 días");
  });
});
