import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CentroServicioConDistancia } from "@/lib/service-centers/types";
import {
  filterCentrosServicio,
  formatCentroCountSubtitle,
  formatDistanciaVe,
  formatRatingDecimal,
  formatResenasLabel,
  getOwnerAvatarInitial,
  normalizeSearchText,
  pickSelectedCentro,
} from "../jac-talleres";

const DEMO_CENTROS: CentroServicioConDistancia[] = [
  {
    id: "1",
    nombre: "Automotores Universal C.A.",
    direccion: "Centro comercial, Av. Rómulo Gallegos, Porlamar",
    ciudad: "Porlamar",
    lat: 10.9712,
    lng: -63.8515,
    imagen_url: null,
    rating_promedio: 4.5,
    rating_cantidad: 12,
    servicios: ["aceite", "filtros", "escaner", "neumaticos", "bateria", "alineacion"],
    distanciaKm: null,
  },
  {
    id: "2",
    nombre: "BAIC PORLAMAR",
    direccion:
      "Av. Juan Bautista Arismendi, Edif. Oriental Auto Piso 1, Local Chrysler, Sector Los Cocos, Porlamar",
    ciudad: "Porlamar",
    lat: 10.9781,
    lng: -63.8487,
    imagen_url: null,
    rating_promedio: 0,
    rating_cantidad: 0,
    servicios: ["aceite", "filtros", "escaner", "limpieza_inyectores"],
    distanciaKm: null,
  },
  {
    id: "3",
    nombre: "Cauchos Sora C.A.",
    direccion: "Av. 4 de Mayo, Sector El Amparo, Porlamar",
    ciudad: "Porlamar",
    lat: 10.9648,
    lng: -63.8542,
    imagen_url: null,
    rating_promedio: 5,
    rating_cantidad: 6,
    servicios: ["balanceo", "aceite", "neumaticos", "bateria", "alineacion"],
    distanciaKm: null,
  },
];

describe("jac-talleres", () => {
  it("normaliza acentos y mayúsculas en búsquedas", () => {
    assert.equal(normalizeSearchText("  Escáner Automotriz "), "escaner automotriz");
    assert.equal(normalizeSearchText("Av. Rómulo Gallegos"), "av. romulo gallegos");
  });

  it("filtra talleres por nombre, dirección y servicio sin alterar los datos reales", () => {
    assert.equal(filterCentrosServicio(DEMO_CENTROS, "", null).length, 3);
    assert.deepEqual(
      filterCentrosServicio(DEMO_CENTROS, "romulo", null).map((c) => c.id),
      ["1"]
    );
    assert.deepEqual(
      filterCentrosServicio(DEMO_CENTROS, "chrysler", null).map((c) => c.id),
      ["2"]
    );
    assert.deepEqual(
      filterCentrosServicio(DEMO_CENTROS, "inyectores", null).map((c) => c.id),
      ["2"]
    );
    assert.deepEqual(
      filterCentrosServicio(DEMO_CENTROS, "balanceo", null).map((c) => c.id),
      ["3"]
    );
    assert.deepEqual(
      filterCentrosServicio(DEMO_CENTROS, "", "bateria").map((c) => c.id),
      ["1", "3"]
    );
    assert.deepEqual(
      filterCentrosServicio(DEMO_CENTROS, "universal", "escaner").map((c) => c.id),
      ["1"]
    );
    assert.deepEqual(filterCentrosServicio(DEMO_CENTROS, "sora", "escaner"), []);
  });

  it("formatea el subtítulo con cantidad y ciudad", () => {
    assert.equal(
      formatCentroCountSubtitle(DEMO_CENTROS),
      "3 centros de servicio en Porlamar"
    );
    assert.equal(
      formatCentroCountSubtitle([DEMO_CENTROS[0]]),
      "1 centro de servicio en Porlamar"
    );
    assert.equal(
      formatCentroCountSubtitle([
        { ciudad: "Porlamar" },
        { ciudad: "Caracas" },
      ]),
      "2 centros de servicio"
    );
    assert.equal(
      formatCentroCountSubtitle([]),
      "No se encontraron centros de servicio"
    );
  });

  it("formatea calificaciones, reseñas, distancias e inicial del avatar", () => {
    assert.equal(formatRatingDecimal(4.5), "4,5");
    assert.equal(formatRatingDecimal(5), "5,0");
    assert.equal(formatResenasLabel(0), "Sin reseñas");
    assert.equal(formatResenasLabel(1), "(1 reseña)");
    assert.equal(formatResenasLabel(12), "(12 reseñas)");
    assert.equal(formatDistanciaVe(null), "");
    assert.equal(formatDistanciaVe(0.65), "650 m");
    assert.equal(formatDistanciaVe(2.4), "2,4 km");
    assert.equal(getOwnerAvatarInitial("Carlos Pérez", "c@example.com"), "C");
    assert.equal(getOwnerAvatarInitial(null, "luis@example.com"), "L");
    assert.equal(getOwnerAvatarInitial(null, null), "C");
  });

  it("selecciona el taller activo o cae al primero disponible tras filtrar", () => {
    assert.equal(pickSelectedCentro(DEMO_CENTROS, "2")?.id, "2");
    assert.equal(pickSelectedCentro(DEMO_CENTROS, "inexistente")?.id, "1");
    assert.equal(pickSelectedCentro([], "1"), null);
  });
});
