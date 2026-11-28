import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { esCorreoValido, isOrigenRegistro, textoTelegramRegistro } from "../admin";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8");

describe("avisos al admin", () => {
  it("valida correos y orígenes", () => {
    assert.equal(esCorreoValido("a@b.co"), true);
    assert.equal(esCorreoValido("no-es-correo"), false);
    assert.equal(esCorreoValido(`${"x".repeat(250)}@b.co`), false);
    assert.equal(isOrigenRegistro("smartimport"), true);
    assert.equal(isOrigenRegistro("jac"), true);
    assert.equal(isOrigenRegistro("otro"), false);
    assert.equal(isOrigenRegistro(undefined), false);
  });

  it("el Telegram de registro lleva tipo, correo y enlace", () => {
    const text = textoTelegramRegistro({
      email: "cliente@ejemplo.com",
      etiqueta: "SmartTaller · taller",
      baseUrl: "https://smarttaller.xyz",
      botLabel: "SmartTaller",
      cuando: "2026-11-28T20:00:00.000Z",
    });
    assert.match(text, /Nuevo registro/);
    assert.match(text, /SmartTaller · taller/);
    assert.match(text, /cliente@ejemplo\.com/);
    assert.match(text, /https:\/\/smarttaller\.xyz\/portales\/master/);
  });

  it("todos los formularios de registro llaman al aviso", () => {
    assert.match(read("app/login/page.tsx"), /avisarNuevoRegistroAction/);
    assert.match(read("components/jac/jac-login.tsx"), /avisarNuevoRegistroAction/);
    assert.match(
      read("app/smartimport/login/importacion-login-form.tsx"),
      /avisarNuevoRegistroAction/
    );
    assert.match(read("app/auth/callback/route.ts"), /avisarNuevoRegistro/);
  });

  it("el reporte de pago avisa por Telegram y a los master", () => {
    const pagos = read("app/actions/pagos.ts");
    assert.match(pagos, /notifyAdminTelegram\(text\)/);
    assert.match(pagos, /notificarMasters/);
    assert.match(pagos, /\/portales\/master\/pagos/);
  });

  it("la migración excluye demos y no es ejecutable por anon/authenticated", () => {
    const sql = read("supabase/migrations/20261128020000_avisos_admin_registros.sql");
    assert.match(sql, /%\+demo%/);
    assert.match(sql, /\(DEMO\)/);
    assert.match(sql, /revoke all on function public\.avisar_registro_nuevo/i);
    assert.match(sql, /grant execute on function public\.avisar_registro_nuevo\(text, text\) to service_role/i);
  });
});
