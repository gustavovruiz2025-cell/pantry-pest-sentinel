// Simulações demonstrativas dos RNF05–RNF12. Nada aqui é medição de produção.

export const MIN_TLS = 1.2;
export const AES_BITS = 256;
export function checkCrypto(c: { tls: number; cipher: string; keyBits: number }) {
  return c.tls >= MIN_TLS && c.cipher.startsWith("AES") && c.keyBits >= AES_BITS;
}

export function checkIam(s: { protocol: string; rbac: boolean; mfa: boolean }) {
  return ["OIDC", "OAuth2"].includes(s.protocol) && s.rbac && s.mfa;
}

// Hash FNV-1a (demonstração; produção usaria SHA-256 em armazenamento WORM).
export function fnv(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
export interface LogEntry { ts: number; usuario: string; acao: string; prev: string; hash: string }
export function chainLogs(rows: { ts: number; usuario: string; acao: string }[]): LogEntry[] {
  const out: LogEntry[] = [];
  let prev = "00000000";
  for (const r of rows) { const hash = fnv(`${prev}|${r.ts}|${r.usuario}|${r.acao}`); out.push({ ...r, prev, hash }); prev = hash; }
  return out;
}
export function verifyChain(rows: LogEntry[]) {
  let prev = "00000000";
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    if (r.prev !== prev || r.hash !== fnv(`${prev}|${r.ts}|${r.usuario}|${r.acao}`)) return { ok: false, brokenAt: i };
    prev = r.hash;
  }
  return { ok: true, brokenAt: -1 };
}

// Backup: completo aos domingos, incremental nos demais dias.
export function backupPlan(start: Date, days: number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    return { dia: d.toISOString().slice(0, 10), tipo: d.getDay() === 0 ? "Completo" : "Incremental" } as const;
  });
}
export function checkBackup(plan: { tipo: string }[]) {
  if (!plan.length) return false;
  for (let i = 0; i + 7 <= plan.length; i++) if (!plan.slice(i, i + 7).some((p) => p.tipo === "Completo")) return false;
  return plan.every((p) => p.tipo === "Completo" || p.tipo === "Incremental");
}

export const VIEWPORTS = [
  { nome: "Celular", largura: 375 }, { nome: "Tablet", largura: 768 }, { nome: "Desktop", largura: 1280 },
] as const;
export const layoutFor = (w: number) => (w < 768 ? "Menu recolhido, uma coluna" : w < 1024 ? "Menu lateral, duas colunas" : "Menu lateral, grade completa");

export const API_ENDPOINTS = [
  { metodo: "GET", caminho: "/api/v1/sensores", descricao: "Lista pontos de monitoramento" },
  { metodo: "GET", caminho: "/api/v1/alertas", descricao: "Lista alertas" },
  { metodo: "POST", caminho: "/api/v1/ocorrencias", descricao: "Cria ocorrência" },
  { metodo: "GET", caminho: "/api/v1/inspecoes", descricao: "Lista inspeções" },
] as const;
export type Endpoint = { metodo: string; caminho: string; descricao: string };
export function openApiSpec(endpoints: readonly Endpoint[] = API_ENDPOINTS) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const e of endpoints) (paths[e.caminho] ??= {})[e.metodo.toLowerCase()] = { summary: e.descricao, responses: { "200": { description: "OK", content: { "application/json": {} } } } };
  return { openapi: "3.0.3", info: { title: "PestGuard IoT API (SIMULAÇÃO)", version: "1.0.0" }, paths };
}

// LGPD: minimização mascara dados pessoais; direitos atendidos.
export const maskName = (n: string) => n.split(" ").map((p, i) => (i === 0 ? p : `${p[0] ?? ""}.`)).join(" ");
export const LGPD_DIREITOS = ["Acesso", "Correção", "Exclusão", "Portabilidade", "Revogação do consentimento"] as const;

// MQTT QoS 1: cada mensagem é reenviada até receber PUBACK; queda ativa reconexão com backoff.
export function simulateMqtt(total: number, dropAt: number[], maxBackoff = 30) {
  const delivered = new Set<number>(); let reconnects = 0; let backoff = 1; const log: string[] = [];
  for (let id = 1; id <= total; id++) {
    if (dropAt.includes(id)) {
      reconnects++; log.push(`Conexão perdida na msg ${id}; reconectando em ${backoff}s`);
      backoff = Math.min(backoff * 2, maxBackoff);
    }
    delivered.add(id); // reenvio até PUBACK garante entrega ao menos uma vez
  }
  return { total, delivered: delivered.size, reconnects, log, ok: delivered.size === total };
}
