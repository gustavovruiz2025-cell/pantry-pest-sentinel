import { beforeEach, describe, expect, it } from "vitest";
import { actions, bindIdentity, getState, reincidentes, simulateIoTCycle } from "./pest-store";

describe("Fluxo operacional integrado demonstrativo", () => {
  beforeEach(() => {
    bindIdentity({ id: "test-admin", nome: "Administrador de teste", role: "admin" });
    actions.reset();
  });

  it("transfere origem, ponto, área e severidade e não duplica a conversão", () => {
    const id = actions.alertaParaOcorrencia("A-1002");
    expect(actions.alertaParaOcorrencia("A-1002")).toBe(id);
    expect(getState().ocorrencias.filter(o => o.alertaId === "A-1002")).toHaveLength(1);
    expect(getState().ocorrencias.find(o => o.id === id)).toMatchObject({ alertaId: "A-1002", sensorId: "P007", area: "Depósito A — Grãos", severidade: "alta" });
    expect(getState().alertas.find(a => a.id === "A-1002")).toMatchObject({ status: "convertido", ocorrenciaId: id });
    actions.ackAlerta("A-1002");
    expect(getState().alertas.find(a => a.id === "A-1002")?.status).toBe("convertido");
  });

  it("permite converter um alerta reconhecido sem perder a origem", () => {
    actions.ackAlerta("A-1002");
    const id = actions.alertaParaOcorrencia("A-1002");
    expect(getState().ocorrencias.find(o => o.id === id)?.alertaId).toBe("A-1002");
  });

  it("leva a evidência da inspeção não conforme para uma única ocorrência", () => {
    actions.novaInspecao({ area: "Recebimento", conforme: false, praga: "Roedores", obs: "Fezes junto à doca", img: "data:image/jpeg;base64,example" });
    const ins = getState().inspecoes[0];
    if (!ins) throw new Error("Inspeção ausente");
    const id = actions.inspecaoParaOcorrencia(ins.id);
    expect(actions.inspecaoParaOcorrencia(ins.id)).toBe(id);
    expect(getState().ocorrencias.find(o => o.id === id)).toMatchObject({ inspecaoId: ins.id, area: "Recebimento", praga: "Roedores", evidencias: [{ obs: "Fezes junto à doca", img: "data:image/jpeg;base64,example" }] });
    expect(getState().inspecoes.find(i => i.id === ins.id)?.ocorrenciaId).toBe(id);
    expect(() => actions.inspecaoParaOcorrencia("IN-001")).toThrow("não conforme");
  });

  it("mantém acompanhamento na mesma área da ocorrência e preserva o vínculo offline", () => {
    actions.toggleOffline();
    expect(() => actions.novaInspecao({ ocorrenciaId: "OC-0001", area: "Recebimento", conforme: true, praga: "-", obs: "" })).toThrow("mesma área");
    actions.novaInspecao({ ocorrenciaId: "OC-0001", area: "Depósito A — Grãos", conforme: true, praga: "-", obs: "Área verificada" });
    expect(getState().inspecoes[0]).toMatchObject({ ocorrenciaId: "OC-0001", sincronizada: false });
    expect(() => actions.sincronizar()).toThrow("conexão");
    actions.toggleOffline();
    expect(actions.sincronizar()).toBe(1);
    expect(getState().inspecoes[0]).toMatchObject({ ocorrenciaId: "OC-0001", sincronizada: true });
  });

  it("não apaga pontos com histórico nem conta a conversão como nova reincidência", () => {
    expect(() => actions.removerSensor("P006")).toThrow("histórico");
    actions.alertaParaOcorrencia("A-1002");
    expect(reincidentes(getState())).toEqual([]);
  });

  it("exige ação corretiva para concluir e mantém cargo como limite de ações", () => {
    expect(() => actions.concluir("OC-0003")).toThrow("ação corretiva");
    actions.addAcao("OC-0003", "Sacaria segregada");
    bindIdentity({ id: "test-operator", nome: "Operador", role: "operador" });
    expect(() => actions.concluir("OC-0003")).toThrow("cargo");
    bindIdentity({ id: "test-tech", nome: "Técnico", role: "tecnico" });
    actions.concluir("OC-0003");
    expect(getState().ocorrencias.find(o => o.id === "OC-0003")?.status).toBe("concluida");
    expect(getState().auditoria[0]?.acao).toContain("OC-0003 concluída");
  });

  it("não gera telemetria offline nem alertas duplicados no mesmo ciclo", () => {
    const s = getState();
    expect(simulateIoTCycle({ ...s, offline: true }, 123, () => 0.5).mqtt).toEqual([]);
    const sensor = s.sensores.find(x => x.id === "P006");
    if (!sensor) throw new Error("Sensor ausente");
    const input = { ...s, sensores: [{ ...sensor, online: true, contagem: 2 }], alertas: [] };
    const result = simulateIoTCycle(input, 123, () => 0.5);
    expect(result.alertas).toHaveLength(1);
  });
});