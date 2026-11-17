import { describe, it, expect } from "vitest";
import { hasPermission } from "./rbac";
describe("Permissões por cargo", () => {
  it("Operador registra inspeções mas não atribui, conclui ou administra", () => {
    expect(hasPermission("operador", "registrar")).toBe(true);
    for (const p of ["atribuir", "concluir", "usuarios", "regras", "auditoria", "relatorios"]) expect(hasPermission("operador", p)).toBe(false);
  });
  it("Técnico conclui e corrige mas não atribui nem administra", () => {
    expect(hasPermission("tecnico", "concluir")).toBe(true);
    expect(hasPermission("tecnico", "corrigir")).toBe(true);
    for (const p of ["atribuir", "usuarios", "dispositivos"]) expect(hasPermission("tecnico", p)).toBe(false);
  });
  it("Gestor atribui, conclui e consulta relatórios sem gerir contas", () => {
    for (const p of ["atribuir", "concluir", "relatorios", "dispositivos"]) expect(hasPermission("gestor", p)).toBe(true);
    expect(hasPermission("gestor", "usuarios")).toBe(false);
  });
  it("Administrador TI administra usuários, regras e unidades", () => {
    for (const p of ["usuarios", "regras", "unidades", "acesso", "api-rest"]) expect(hasPermission("admin", p)).toBe(true);
  });
  it("Sem cargo ou permissão desconhecida o acesso é negado", () => {
    expect(hasPermission(null, "dashboard")).toBe(false);
    expect(hasPermission("admin", "desconhecida")).toBe(false);
  });
});