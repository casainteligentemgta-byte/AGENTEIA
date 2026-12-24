import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildJacConfigEstados,
  buildJacConfigProgresoTexto,
  buildJacConfiguracionData,
  buildJacConfiguracionDemoData,
  buildJacTelegramComando,
  countJacConfigCompletados,
  jacConfigPorcentaje,
  JAC_INDUSTRIA_OPCIONES,
  maskJacConfigPreview,
  primeraSeccionPendiente,
} from "../jac-taller-configuracion";

test("JAC oculta «Tienda de bicicletas» del tipo de industria", () => {
  assert.deepEqual(
    JAC_INDUSTRIA_OPCIONES.map((o) => o.value),
    ["concesionario", "constructora"]
  );
  assert.ok(!JAC_INDUSTRIA_OPCIONES.some((o) => /bicicletas/i.test(o.label)));
});

test("el avance se calcula con los datos del taller", () => {
  const pendiente = buildJacConfigEstados({
    tallerNombre: "Concesionario Caracas",
    tipoIndustria: "concesionario",
    telegramVinculado: false,
  });
  assert.equal(countJacConfigCompletados(pendiente), 3);
  assert.equal(jacConfigPorcentaje(3, 4), 75);
  assert.equal(primeraSeccionPendiente(pendiente), "telegram");
  const texto = buildJacConfigProgresoTexto(pendiente);
  assert.equal(texto.titulo, "Su configuración está casi completa");
  assert.match(texto.detalle, /Ha completado 3 de los 4 ajustes disponibles\. Solo falta vincular Telegram/);

  const completo = buildJacConfigEstados({
    tallerNombre: "Concesionario Caracas",
    tipoIndustria: "concesionario",
    telegramVinculado: true,
  });
  assert.equal(countJacConfigCompletados(completo), 4);
  assert.equal(primeraSeccionPendiente(completo), null);
  assert.equal(buildJacConfigProgresoTexto(completo).titulo, "Su configuración está completa");
});

test("el nombre visible no repite la marca", () => {
  const data = buildJacConfiguracionData({
    nombre: "Concesionario JAC Caracas",
    tipoIndustria: null,
    telegramChatId: null,
    codigoVinculo: "ABCD1234",
    panelUrl: "https://example.test/presidencia/abc",
  });
  assert.ok(!/jac/i.test(data.tallerNombre));
  assert.equal(data.tipoIndustria, "concesionario");
  assert.equal(buildJacTelegramComando(data.codigoVinculo), "/vincular ABCD1234");
});

test("la vista previa oculta el código y el identificador del taller", () => {
  const demo = buildJacConfiguracionDemoData();
  assert.equal(demo.codigoVinculo, "••••••••");
  assert.ok(demo.panelUrl.endsWith("/presidencia/••••••••"));
  const masked = maskJacConfigPreview(
    buildJacConfiguracionData({
      nombre: "Taller",
      telegramChatId: 1,
      codigoVinculo: "REALCODE",
      panelUrl: "https://example.test/presidencia/1234-5678",
    })
  );
  assert.equal(masked.codigoVinculo, "••••••••");
  assert.ok(!masked.panelUrl.includes("1234-5678"));
  assert.equal(masked.telegramVinculado, true);
});
