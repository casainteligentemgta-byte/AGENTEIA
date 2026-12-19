import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSmartallerSystemPrompt } from "@/lib/ai/smartaller-prompt";
import type { VehicleChatContext } from "@/lib/ai/vehicle-context";
import type { CategoriaSaludResumen } from "@/lib/vehicles/vehicle-health";
import {
  buildJacAppointmentPrompt,
  buildJacChatCita,
  buildJacMaintenancePlanItems,
  getJacChatGreeting,
  JAC_CHAT_SUGERENCIAS,
  shouldShowAppointmentCard,
  shouldShowMaintenancePlanCard,
} from "../jac-chat";

describe("jac-chat", () => {
  it("genera el saludo formal según la hora en Caracas", () => {
    assert.equal(getJacChatGreeting(9, "Carlos"), "Buenos días, Carlos");
    assert.equal(getJacChatGreeting(15, "Carlos"), "Buenas tardes, Carlos");
    assert.equal(getJacChatGreeting(21, "Carlos"), "Buenas noches, Carlos");
    assert.equal(getJacChatGreeting(10, "  "), "Buenos días");
  });

  it("expone las cuatro consultas sugeridas aprobadas en español formal", () => {
    assert.deepEqual(
      JAC_CHAT_SUGERENCIAS.map((s) => s.text),
      [
        "¿Cuándo debo cambiar el aceite?",
        "¿Qué mantenimientos tengo pendientes?",
        "¿Cuál es el color de mi vehículo?",
        "Resuma mi historial de visitas",
      ]
    );
  });

  it("ordena el plan de mantenimiento por urgencia y traduce los estados", () => {
    const categorias: CategoriaSaludResumen[] = [
      {
        id: "aceite",
        label: "Aceite",
        estado: "bien",
        fechaRevision: "24 oct 2026",
        notas: "Nivel y color correctos",
        fuente: "categorias",
      },
      {
        id: "bateria",
        label: "Batería",
        estado: "critico",
        fechaRevision: "24 oct 2026",
        notas: "12,0 V — programar sustitución",
        fuente: "categorias",
      },
      {
        id: "neumaticos",
        label: "Neumáticos",
        estado: "atencion",
        fechaRevision: "24 oct 2026",
        notas: "Rotación recomendada en los próximos 2.000 km",
        fuente: "categorias",
      },
    ];

    const plan = buildJacMaintenancePlanItems(categorias);
    assert.deepEqual(
      plan.map((p) => [p.id, p.statusLabel]),
      [
        ["bateria", "Requiere atención"],
        ["neumaticos", "Próximo"],
        ["aceite", "En orden"],
      ]
    );
    assert.equal(plan[0]?.detail, "12,0 V — programar sustitución");
  });

  it("construye la próxima cita limpiando JAC del taller y generando el texto formal", () => {
    const cita = buildJacChatCita({
      recordatorio: {
        id: "rec-1",
        fecha_programada: "2026-12-20",
        kilometraje_objetivo: 45000,
        estado: "pendiente",
      },
      tallerNombre: "Concesionario JAC Caracas",
      todayKey: "2026-12-18",
      categorias: [
        {
          id: "bateria",
          label: "Batería",
          estado: "critico",
          fechaRevision: null,
          notas: null,
          fuente: "categorias",
        },
      ],
    });

    assert.ok(cita);
    assert.equal(cita.tallerNombre, "Concesionario Caracas");
    assert.equal(cita.estado, "confirmada");
    assert.equal(
      buildJacAppointmentPrompt("Tepuy Pro", cita),
      "Su Tepuy Pro tiene una cita confirmada para el domingo 20 de diciembre. ¿Desea mantenerla o prefiere otra fecha?"
    );
  });

  it("detecta consultas de plan de mantenimiento y citas", () => {
    assert.equal(shouldShowMaintenancePlanCard("¿Qué mantenimientos tengo pendientes?"), true);
    assert.equal(shouldShowMaintenancePlanCard("¿Cuál es el color de mi vehículo?"), false);
    assert.equal(shouldShowAppointmentCard("¿Cuándo es mi próxima cita?"), true);
    assert.equal(shouldShowAppointmentCard("Resuma mi historial de visitas"), false);
  });

  it("usa trato de usted y omite JAC/Smartaller en el prompt del sistema cuando NEXT_PUBLIC_BRAND=jac", () => {
    const prev = process.env.NEXT_PUBLIC_BRAND;
    process.env.NEXT_PUBLIC_BRAND = "jac";
    try {
      const ctx: VehicleChatContext = {
        vehiculo: {
          id: "veh-1",
          placa: "AA90T01",
          marca: "JAC",
          modelo: "JAC Tepuy Pro",
          color: "Blanco",
          nick: "Tepuy",
          tipo_vehiculo: "auto",
          tipo_activo: null,
          serial_alternativo: null,
          unidad_odometro: "km",
          kilometraje_ultimo: 42150,
          horas_motor_ultimo: null,
          horometro_actual: null,
          taller_id: null,
          created_at: "2026-01-01T00:00:00Z",
        },
        titulo: "JAC Tepuy Pro",
        subtitulo: "AA90T01",
        tipoLabel: "Automóvil",
        odometroTexto: "42.150 km",
        modulos: ["Aceite", "Batería", "Neumáticos"],
        resumen: {
          vinculado: true,
          totalVisitas: 6,
          totalServicios: 6,
          ultimaVisita: "24 oct 2026",
          ultimaVisitaKm: 42150,
          ultimoCentro: "Concesionario JAC Caracas",
          proximoRecordatorio: {
            id: "rec-1",
            fecha_programada: "2026-12-20",
            kilometraje_objetivo: 45000,
            estado: "pendiente",
          },
          recordatoriosPendientes: [],
          mantenimientos: [],
        },
        salud: {
          categorias: [],
          peorEstado: null,
          recordatoriosUrgentes: 0,
        },
      };

      const prompt = buildSmartallerSystemPrompt(ctx);
      assert.match(prompt, /usted/i);
      assert.match(prompt, /Concesionario Caracas/);
      assert.doesNotMatch(prompt, /Concesionario JAC Caracas/);
      assert.doesNotMatch(prompt, /JAC Tepuy Pro/);
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_BRAND;
      else process.env.NEXT_PUBLIC_BRAND = prev;
    }
  });
});
