import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, it } from "node:test";
import { DEFAULT_BRAND_ID, getBrand, getBrandId, parseBrandId } from "@/lib/brand";
import { JAC_MODELS_PROVISIONAL } from "@/lib/brand/jac-models";
import {
  getJacCarPhoto,
  JAC_LOGIN_HERO_PHOTO,
  JAC_LOGIN_HERO_POSTER,
  JAC_LOGIN_HERO_VIDEO,
} from "@/lib/brand/jac-photos";
import {
  applyVehicleBrandFields,
  isAllowedModelo,
  validateVehicleBrand,
} from "@/lib/brand/catalog";
import { getHealthThresholds, getNextServiceInterval } from "@/lib/brand/intervals";
import { SMARTTALLER_BRAND } from "@/lib/brand/smarttaller";

const BRAND_KEYS = ["NEXT_PUBLIC_BRAND", "NEXT_PUBLIC_JAC_MODELS"] as const;
const snapshot = Object.fromEntries(BRAND_KEYS.map((k) => [k, process.env[k]])) as Record<
  (typeof BRAND_KEYS)[number],
  string | undefined
>;

afterEach(() => {
  for (const k of BRAND_KEYS) {
    const v = snapshot[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe("brand id", () => {
  it("por defecto es smarttaller", () => {
    delete process.env.NEXT_PUBLIC_BRAND;
    assert.equal(getBrandId(), DEFAULT_BRAND_ID);
    assert.equal(parseBrandId(undefined), "smarttaller");
    assert.equal(parseBrandId("no-existe"), "smarttaller");
    assert.equal(parseBrandId("JAC"), "jac");
  });
});

describe("smarttaller copy", () => {
  it("conserva nombre, colores y textos actuales", () => {
    delete process.env.NEXT_PUBLIC_BRAND;
    const brand = getBrand();
    assert.equal(brand.id, "smarttaller");
    assert.equal(brand.copy.name, "SmartTaller");
    assert.equal(brand.copy.proName, "SmartTaller Pro");
    assert.equal(brand.copy.chatName, "Chat Smartaller");
    assert.equal(brand.copy.whatsappReclamoLine, "Reclama el historial en SmartTaller:");
    assert.equal(
      brand.copy.loginTallerSubtitle,
      "Accede a los portales (taller, aduana, master…)"
    );
    assert.equal(brand.copy.loginTallerCta, "Entrar a portales");
    assert.equal(brand.copy.portalesNavLabel, "Portales");
    assert.equal(brand.copy.portalesBackLabel, "Volver a portales");
    assert.equal(brand.copy.portalesHomeLink, "Ir a portales");
    assert.equal(brand.theme.colors.primary, "#0d9488");
    assert.equal(brand.theme.colors.accent, "#f97316");
    assert.equal(brand.productionHost, "smarttaller.xyz");
    assert.equal(brand.vehicleCatalog.locked, false);
    assert.equal(brand.copy.telegram.help, SMARTTALLER_BRAND.copy.telegram.help);
  });
});

describe("jac catalog", () => {
  it("fija marca JAC y exige un modelo de la lista provisional", () => {
    process.env.NEXT_PUBLIC_BRAND = "jac";
    const brand = getBrand();
    assert.equal(brand.copy.name, "JAC Taller");
    assert.equal(brand.copy.loginScreen.title, "Bienvenido");
    assert.equal(
      brand.copy.loginScreen.subtitle,
      "Consulte el estado de su vehículo y gestione sus citas de servicio."
    );
    assert.equal(brand.copy.loginScreen.ownerTab, "Propietario");
    assert.equal(brand.copy.loginScreen.ownerHint, "Mi vehículo");
    assert.equal(brand.copy.loginScreen.workshopHint, "Concesionario");
    assert.equal(brand.copy.loginScreen.badge, "TALLER");
    assert.equal(brand.copy.loginScreen.authorizedEyebrow, "SERVICIO AUTORIZADO");
    assert.equal(
      brand.copy.loginScreen.authorizedLine,
      "Su vehículo, siempre en las mejores manos."
    );
    assert.equal(brand.copy.loginScreen.submit, "Iniciar sesión →");
    assert.equal(brand.copy.loginScreen.forgot, "¿Olvidó su contraseña?");
    assert.equal(brand.copy.loginScreen.signup, "Crear cuenta");
    assert.equal(brand.copy.categories.neumaticos, "Neumáticos");
    assert.equal(brand.copy.status.bien, "En orden");
    assert.equal(brand.copy.status.atencion, "Próximo");
    assert.equal(brand.copy.status.critico, "Requiere atención");
    assert.equal(brand.copy.owner.hello("Luis", 9), "Buenos días, Luis");
    assert.equal(brand.copy.owner.hello("Luis", 15), "Buenas tardes, Luis");
    assert.equal(brand.copy.owner.hello("Luis", 21), "Buenas noches, Luis");
    assert.equal(
      brand.copy.owner.statusTitle("Tepuy Pro", false),
      "Su Tepuy Pro se encuentra al día"
    );
    assert.equal(
      brand.copy.owner.statusTitle("Tepuy Pro", true),
      "Su Tepuy Pro requiere atención"
    );
    assert.equal(brand.copy.owner.servicesTitle, "Plan de mantenimiento");
    assert.equal(brand.copy.owner.moveCita, "Reprogramar");
    assert.equal(brand.copy.owner.tabTaller, "Talleres");
    assert.equal(brand.copy.workshop.today, "Agenda del día");
    assert.equal(brand.copy.workshop.kpiBahia, "En servicio");
    assert.equal(brand.copy.workshop.chipEsperando, "En espera");
    assert.equal(brand.copy.vehicleForm.title, "Añadir un JAC");
    assert.doesNotMatch(JSON.stringify(brand.copy.loginScreen), /carro|cauchos|Ojo aquí/i);
    assert.equal(brand.theme.mode, "photo");
    assert.ok(JAC_MODELS_PROVISIONAL.includes("Tepuy Pro"));
    assert.ok(JAC_MODELS_PROVISIONAL.includes("La Venezolana Pro"));
    assert.ok(getJacCarPhoto("Tepuy Pro").endsWith("tepuy-pro.webp"));
    assert.ok(getJacCarPhoto("Hunter").endsWith("venezolana-pro.webp"));
    assert.ok(getJacCarPhoto("modelo-raro").endsWith("fallback.webp"));
    assert.ok(JAC_LOGIN_HERO_PHOTO.endsWith("tepuy-pro.webp"));
    assert.ok(JAC_LOGIN_HERO_VIDEO.endsWith("lavenezolana-loop.mp4"));
    assert.ok(JAC_LOGIN_HERO_POSTER.endsWith("lavenezolana-poster.webp"));
    assert.equal(brand.copy.portalesNavLabel, "Inicio");
    assert.equal(brand.copy.portalesBackLabel, "Volver al inicio");
    assert.equal(brand.copy.portalesHomeLink, "Ir al inicio");
    assert.equal(brand.productionHost, null);
    assert.equal(brand.vehicleCatalog.locked, true);
    assert.equal(brand.vehicleCatalog.lockedMarca, "JAC");
    assert.equal(brand.vehicleCatalog.modelsProvisional, true);
    assert.ok(JAC_MODELS_PROVISIONAL.includes("T8 Pro"));
    assert.ok(JAC_MODELS_PROVISIONAL.includes("JS4"));

    const applied = applyVehicleBrandFields({ marca: "Toyota", modelo: "t8 pro" });
    assert.equal(applied.marca, "JAC");
    assert.equal(applied.modelo, "T8 Pro");

    const invalid = validateVehicleBrand({ marca: "JAC", modelo: "Hilux" });
    assert.equal(invalid.ok, false);

    const missing = validateVehicleBrand({ marca: "JAC", modelo: "" });
    assert.equal(missing.ok, false);

    const telegram = validateVehicleBrand(
      { marca: null, modelo: null },
      { requireModelo: false }
    );
    assert.equal(telegram.ok, true);
    if (telegram.ok) assert.equal(telegram.marca, "JAC");

    assert.equal(isAllowedModelo("JS-4", brand.vehicleCatalog.models), true);
  });

  it("permite override de modelos por env", () => {
    process.env.NEXT_PUBLIC_BRAND = "jac";
    process.env.NEXT_PUBLIC_JAC_MODELS = "JS4, Hunter";
    const brand = getBrand();
    assert.deepEqual(brand.vehicleCatalog.models, ["JS4", "Hunter"]);
  });
});

describe("intervalos", () => {
  it("conserva 5000 km / 6 meses por defecto", () => {
    delete process.env.NEXT_PUBLIC_BRAND;
    const next = getNextServiceInterval();
    assert.equal(next.km, 5000);
    assert.equal(next.months, 6);
    const health = getHealthThresholds();
    assert.equal(health.kmAtencion, 5000);
    assert.equal(health.kmCritico, 7500);
    assert.equal(health.diasAtencion, 30);
  });

  it("JAC usa los mismos valores hasta que lleguen los de fábrica", () => {
    process.env.NEXT_PUBLIC_BRAND = "jac";
    const brand = getBrand();
    assert.equal(brand.maintenance.source, "factory-pending");
    assert.equal(getNextServiceInterval("T8 Pro").km, 5000);
    assert.equal(getNextServiceInterval("T8 Pro").months, 6);
  });
});

describe("login JAC video enmarcado", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
  const read = (rel: string) => readFileSync(join(root, rel), "utf8");

  it("el clip cabe en web y el login lo usa con autoplay silencioso", () => {
    const videoPath = join(root, "public", JAC_LOGIN_HERO_VIDEO.replace(/^\//, ""));
    const posterPath = join(root, "public", JAC_LOGIN_HERO_POSTER.replace(/^\//, ""));
    const videoBytes = statSync(videoPath).size;
    assert.ok(videoBytes > 100_000, "el mp4 debe existir");
    assert.ok(videoBytes < 3 * 1024 * 1024, "el mp4 debe pesar menos de 3 MB");
    assert.ok(statSync(posterPath).size > 1_000);

    const login = read("components/jac/jac-login.tsx");
    const hero = read("components/jac/jac-hero-video.tsx");
    assert.match(login, /JacHeroVideo/);
    assert.match(login, /copy\.signup/);
    assert.match(hero, /playsInline/);
    assert.match(hero, /prefers-reduced-motion/);
    const smarttallerLogin = read("app/login/page.tsx");
    assert.match(smarttallerLogin, /Tipo de cuenta/);
    assert.match(smarttallerLogin, /¿Olvidaste tu contraseña\?/);
    assert.match(smarttallerLogin, /Dueño/);
  });
});
