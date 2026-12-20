import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildJacWorkshopDemoData,
  buildJacWorkshopHomeData,
  formatJacModeloDisplay,
  formatJacTallerNombre,
  matchesWorkshopSearch,
} from "../jac-taller-inicio";

describe("jac-taller-inicio", () => {
  it("normaliza el nombre del concesionario sin repetir JAC", () => {
    assert.equal(formatJacTallerNombre("Concesionario JAC Caracas"), "Concesionario Caracas");
    assert.equal(formatJacTallerNombre("JAC Taller Margarita"), "Taller Margarita");
    assert.equal(formatJacTallerNombre("Concesionario Caracas"), "Concesionario Caracas");
    assert.equal(formatJacTallerNombre("JAC"), "Concesionario");
    assert.equal(formatJacTallerNombre(null), "Concesionario");
  });

  it("resuelve el modelo sin mostrar JAC como modelo", () => {
    assert.equal(formatJacModeloDisplay("JAC Tepuy Pro"), "Tepuy Pro");
    assert.equal(formatJacModeloDisplay("GX7"), "GX7");
    assert.equal(formatJacModeloDisplay("JAC"), "Vehículo");
    assert.equal(formatJacModeloDisplay(null, "Arena Sport"), "Arena Sport");
  });

  it("clasifica servicios de hoy en orden cronológico y servicios anteriores como Anterior", () => {
    const data = buildJacWorkshopDemoData();
    assert.equal(data.tallerNombre, "Concesionario Caracas");
    assert.equal(data.fechaLarga, "Sábado, 19 de diciembre de 2026");
    assert.equal(data.totalVehiculos, 12);
    assert.equal(data.totalCitasPendientes, 8);

    // 4 servicios hoy en orden cronológico
    assert.equal(data.serviciosHoy.length, 4);
    assert.deepEqual(
      data.serviciosHoy.map((s) => s.horaCompleta),
      ["08:15 a. m.", "09:40 a. m.", "11:05 a. m.", "01:30 p. m."]
    );
    assert.ok(data.serviciosHoy.every((s) => s.chip === "bahia"));

    // 4 servicios anteriores (25 oct, 10 oct, 21 ago x2) marcados como anterior
    assert.equal(data.serviciosAnteriores.length, 4);
    assert.deepEqual(
      data.serviciosAnteriores.map((s) => s.fechaCorta),
      ["25 oct", "10 oct", "21 ago", "21 ago"]
    );
    assert.ok(data.serviciosAnteriores.every((s) => s.chip === "anterior"));

    // Citas: 3 hoy en espera, 3 en próximos 7 días confirmadas, 2 >7 días por confirmar
    assert.equal(data.enEspera.length, 3);
    assert.equal(data.confirmadas.length, 3);
    assert.equal(data.porConfirmar.length, 2);

    // Ninguna cita muestra "JAC" como modelo ni hora inventada
    for (const c of [...data.enEspera, ...data.confirmadas, ...data.porConfirmar]) {
      assert.notEqual(c.modelo, "JAC");
      assert.equal(c.servicio, "Cita de servicio");
    }
    assert.ok(data.enEspera.every((c) => c.esHoy && c.fechaCorta === "Hoy"));
    assert.deepEqual(
      data.confirmadas.map((c) => c.fechaCorta),
      ["Lun 21 dic", "Mié 23 dic", "Vie 25 dic"]
    );
    assert.deepEqual(
      data.porConfirmar.map((c) => c.fechaCorta),
      ["Mar 29 dic", "Sáb 2 ene"]
    );
  });

  it("mueve una cita a Confirmadas cuando tiene confirmado_at aunque falten más de 7 días", () => {
    const now = new Date("2026-12-19T14:00:00-04:00");
    const data = buildJacWorkshopHomeData({
      tallerNombre: "Concesionario JAC Caracas",
      vehiculos: [
        {
          id: "v1",
          placa: "AB19G12",
          nombre_cliente: "Daniel Palacios",
          telefono_cliente: null,
          kilometraje_ultimo: 40000,
          horas_motor_ultimo: null,
          tipo_vehiculo: "auto",
          nick: null,
          marca: "JAC",
          modelo: "GX7",
          unidad_odometro: "km",
          created_at: "2026-08-01T12:00:00Z",
        },
      ],
      mantenimientos: [],
      recordatorios: [
        {
          id: "r7",
          fecha_programada: "2026-12-29",
          kilometraje_objetivo: 42000,
          estado: "pendiente",
          vehiculo_id: "v1",
          confirmado_at: "2026-12-19T15:00:00Z",
          vehiculos: { placa: "AB19G12", nombre_cliente: "Daniel Palacios" },
        },
      ],
      now,
    });

    assert.equal(data.porConfirmar.length, 0);
    assert.equal(data.confirmadas.length, 1);
    assert.equal(data.confirmadas[0]?.id, "r7");
  });

  it("no descarta citas con un límite de 12 filas", () => {
    const now = new Date("2026-12-19T14:00:00-04:00");
    const vehiculos = Array.from({ length: 15 }, (_, i) => ({
      id: `v${i}`,
      placa: `AA00${String(i).padStart(2, "0")}`,
      nombre_cliente: `Cliente ${i}`,
      telefono_cliente: null,
      kilometraje_ultimo: 10000,
      horas_motor_ultimo: null,
      tipo_vehiculo: "auto",
      nick: null,
      marca: "JAC",
      modelo: "GX7",
      unidad_odometro: "km",
      created_at: "2026-08-01T12:00:00Z",
    }));
    const recordatorios = vehiculos.map((v, i) => ({
      id: `r${i}`,
      fecha_programada: "2026-12-19",
      kilometraje_objetivo: 15000,
      estado: "pendiente",
      vehiculo_id: v.id,
      confirmado_at: null,
      vehiculos: { placa: v.placa, nombre_cliente: v.nombre_cliente },
    }));

    const data = buildJacWorkshopHomeData({
      tallerNombre: "Concesionario JAC Caracas",
      vehiculos,
      mantenimientos: [],
      recordatorios,
      now,
    });

    assert.equal(data.enEspera.length, 15);
    assert.equal(data.totalCitasPendientes, 15);
  });

  it("filtra por placa, cliente o modelo sin distinguir acentos ni mayúsculas", () => {
    const item = {
      modelo: "La Venezolana Pro",
      dueno: "Sofía Díaz",
      placa: "AB14V07",
      servicio: "Cita de servicio",
    };
    assert.equal(matchesWorkshopSearch(item, "sofia"), true);
    assert.equal(matchesWorkshopSearch(item, "ab14"), true);
    assert.equal(matchesWorkshopSearch(item, "venezolana"), true);
    assert.equal(matchesWorkshopSearch(item, "tepuy"), false);
  });
});
