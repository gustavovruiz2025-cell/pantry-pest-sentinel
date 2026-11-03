import { describe, expect, it } from "vitest";
import { backupPlan, chainLogs, checkBackup, checkCrypto, checkIam, simulateMqtt, verifyChain, maskName, openApiSpec } from "./compliance";

describe("RNF05–RNF12 simulados", () => {
  it("RNF05 exige TLS 1.2+ e AES-256", () => {
    expect(checkCrypto({ tls: 1.2, cipher: "AES-GCM", keyBits: 256 })).toBe(true);
    expect(checkCrypto({ tls: 1.1, cipher: "AES-GCM", keyBits: 256 })).toBe(false);
    expect(checkCrypto({ tls: 1.3, cipher: "AES-GCM", keyBits: 128 })).toBe(false);
  });
  it("RNF06 exige OIDC/OAuth2 + RBAC + MFA", () => {
    expect(checkIam({ protocol: "OIDC", rbac: true, mfa: true })).toBe(true);
    expect(checkIam({ protocol: "OIDC", rbac: true, mfa: false })).toBe(false);
  });
  it("RNF07 detecta adulteração do log", () => {
    const c = chainLogs([{ ts: 1, usuario: "a", acao: "x" }, { ts: 2, usuario: "b", acao: "y" }]);
    expect(verifyChain(c).ok).toBe(true);
    c[0] = { ...c[0]!, acao: "alterado" };
    expect(verifyChain(c)).toEqual({ ok: false, brokenAt: 0 });
  });
  it("RNF08 incremental diário + completo semanal", () => {
    const p = backupPlan(new Date("2026-11-01T12:00:00"), 30);
    expect(p.filter((x) => x.tipo === "Completo")).toHaveLength(5);
    expect(checkBackup(p)).toBe(true);
    expect(checkBackup(p.map((x) => ({ tipo: "Incremental" })))).toBe(false);
  });
  it("RNF10 gera OpenAPI e RNF11 minimiza nomes", () => {
    expect(openApiSpec().openapi).toBe("3.0.3");
    expect(openApiSpec([{ metodo: "DELETE", caminho: "/api/v1/x", descricao: "d" }]).paths["/api/v1/x"]).toHaveProperty("delete");
    expect(maskName("Ana Ribeiro")).toBe("Ana R.");
  });
  it("RNF12 entrega todas as mensagens com reconexão", () => {
    const r = simulateMqtt(100, [20, 55]);
    expect(r).toMatchObject({ delivered: 100, reconnects: 2, ok: true });
  });
});
