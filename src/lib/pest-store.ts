import { useSyncExternalStore } from "react";
import { hasPermission, type Role } from "./rbac";

export type Severidade = "baixa" | "media" | "alta" | "critica";
export type Perfil = "Administrador" | "Gestor" | "Operador" | "Técnico";
export type TipoSensor = "Armadilha luminosa" | "Estação de roedor" | "Feromônio (insetos)" | "Ambiental (T/UR)";

export interface Sensor {
  id: string; nome: string; area: string; tipo: TipoSensor;
  x: number; y: number; bateria: number; online: boolean;
  contagem: number; temperatura: number; umidade: number; ultimaLeitura: number;
  referencia?: string; instalacao?: string; responsavel?: string;
}
export interface Regra { id: string; tipo: TipoSensor; limiar: number; severidade: Severidade; ativa: boolean }
export interface Alerta { id: string; sensorId: string; ts: number; severidade: Severidade; msg: string; status: "novo" | "reconhecido" | "convertido"; ocorrenciaId?: string }
export interface Acao { ts: number; autor: string; texto: string }
export interface Evidencia { ts: number; autor: string; obs: string; img?: string | undefined }
export interface Ocorrencia {
  id: string; titulo: string; area: string; sensorId?: string; praga: string; severidade: Severidade;
  status: "aberta" | "em_atendimento" | "concluida"; responsavel: string; criadaEm: number; concluidaEm?: number;
  acoes: Acao[]; evidencias: Evidencia[]; alertaId?: string; inspecaoId?: string;
}
export interface Inspecao { id: string; area: string; ts: number; autor: string; conforme: boolean; praga: string; obs: string; sincronizada: boolean; img?: string | undefined; ocorrenciaId?: string }
export interface Auditoria { ts: number; usuario: string; acao: string }
export interface Usuario { id: string; nome: string; perfil: Perfil; unidade: string }
export interface Mqtt { ts: number; topic: string; payload: string }

export interface Unidade { nome: string; areas: string[] }
export interface State {
  unidades: Unidade[];
  unidade: string; areas: string[]; sensores: Sensor[]; regras: Regra[]; alertas: Alerta[];
  ocorrencias: Ocorrencia[]; inspecoes: Inspecao[]; auditoria: Auditoria[]; usuarios: Usuario[];
  usuarioAtual: string; offline: boolean; mqtt: Mqtt[]; simulando: boolean;
}

export const SLA_HORAS: Record<Severidade, number> = { critica: 4, alta: 12, media: 24, baixa: 72 };
export const PRAGAS = ["Roedores", "Baratas", "Traça-dos-cereais", "Gorgulho", "Moscas", "Formigas", "Pássaros", "Outro"];
const KEY = "pestguard-v1";
const H = 3600_000;

function seed(): State {
  const now = Date.now();
  const areas = ["Recebimento", "Depósito A — Grãos", "Depósito B — Secos", "Câmara Fria", "Expedição"];
  const tipos: TipoSensor[] = ["Armadilha luminosa", "Estação de roedor", "Feromônio (insetos)", "Ambiental (T/UR)"];
  const sensores: Sensor[] = [];
  let n = 1;
  areas.forEach((area, ai) => {
    for (let i = 0; i < 4; i++) {
      sensores.push({
        id: `P${String(n).padStart(3, "0")}`, nome: `Ponto ${String(n).padStart(3, "0")}`, area, tipo: tipos[i]!,
        x: 12 + i * 24, y: 30 + ((i + ai) % 2) * 40, bateria: 55 + ((n * 7) % 45), online: n !== 14,
        contagem: (n * 3) % 5, temperatura: area === "Câmara Fria" ? 4 : 24 + (n % 4), umidade: 55 + (n % 15), ultimaLeitura: now - n * 60000,
      });
      n++;
    }
  });
  const usuarios: Usuario[] = [
    { id: "u1", nome: "Ana Ribeiro", perfil: "Gestor", unidade: "CD São Paulo" },
    { id: "u2", nome: "Carlos Souza", perfil: "Operador", unidade: "CD São Paulo" },
    { id: "u3", nome: "Dedetiza Pro — Marcos", perfil: "Técnico", unidade: "CD São Paulo" },
    { id: "u4", nome: "Admin TI", perfil: "Administrador", unidade: "CD São Paulo" },
  ];
  return {
    unidades: [{ nome: "CD São Paulo", areas: [...areas] }],
    unidade: "CD São Paulo", areas, sensores, usuarios, usuarioAtual: "u1", offline: false, simulando: true, mqtt: [],
    regras: [
      { id: "r1", tipo: "Armadilha luminosa", limiar: 8, severidade: "media", ativa: true },
      { id: "r2", tipo: "Estação de roedor", limiar: 1, severidade: "critica", ativa: true },
      { id: "r3", tipo: "Feromônio (insetos)", limiar: 6, severidade: "alta", ativa: true },
      { id: "r4", tipo: "Ambiental (T/UR)", limiar: 75, severidade: "baixa", ativa: true },
    ],
    alertas: [
      { id: "A-1001", sensorId: "P006", ts: now - 2 * H, severidade: "critica", msg: "Captura em estação de roedor", status: "convertido", ocorrenciaId: "OC-0001" },
      { id: "A-1002", sensorId: "P007", ts: now - 30 * 60000, severidade: "alta", msg: "Contagem de insetos acima do limiar (7)", status: "novo" },
    ],
    ocorrencias: [
      { id: "OC-0001", titulo: "Roedor capturado — Depósito A", area: "Depósito A — Grãos", sensorId: "P006", alertaId: "A-1001", praga: "Roedores", severidade: "critica", status: "em_atendimento", responsavel: "Dedetiza Pro — Marcos", criadaEm: now - 2 * H, acoes: [{ ts: now - H, autor: "Ana Ribeiro", texto: "OS aberta e atribuída à empresa de controle." }], evidencias: [] },
      { id: "OC-0002", titulo: "Traça encontrada em palete", area: "Depósito B — Secos", praga: "Traça-dos-cereais", severidade: "media", status: "concluida", responsavel: "Carlos Souza", criadaEm: now - 50 * H, concluidaEm: now - 30 * H, acoes: [{ ts: now - 30 * H, autor: "Carlos Souza", texto: "Palete segregado e área higienizada." }], evidencias: [] },
      { id: "OC-0003", titulo: "Gorgulho em sacaria", area: "Depósito A — Grãos", praga: "Gorgulho", severidade: "alta", status: "aberta", responsavel: "Carlos Souza", criadaEm: now - 11 * H, acoes: [], evidencias: [] },
    ],
    inspecoes: [
      { id: "IN-001", area: "Recebimento", ts: now - 26 * H, autor: "Carlos Souza", conforme: true, praga: "-", obs: "Docas limpas, cortinas de ar ok.", sincronizada: true },
    ],
    auditoria: [{ ts: now - 3 * H, usuario: "Sistema", acao: "Plataforma inicializada" }],
  };
}

let state: State = seed();
let loaded = false;
const listeners = new Set<() => void>();
function emit() {
  if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}
export function loadState() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      state = { ...seed(), ...p };
      if (!p.unidades) state.unidades = [{ nome: state.unidade, areas: [...state.areas] }];
    }
  } catch { /* ignore */ }
  emit();
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state), () => sel(state));
}
export const getState = () => state;
let authenticatedIdentity: { id: string; nome: string; role: Role } | null = null;
export function bindIdentity(user: typeof authenticatedIdentity) { authenticatedIdentity = user; listeners.forEach(l => l()); }
export function currentUser(s: State = state): Usuario {
  const user = authenticatedIdentity;
  return user ? { id: user.id, nome: user.nome, perfil: ({ admin: "Administrador", gestor: "Gestor", operador: "Operador", tecnico: "Técnico" } as const)[user.role], unidade: s.unidade } : { id: "", nome: "Sem sessão", perfil: "Operador", unidade: s.unidade };
}

function set(fn: (s: State) => Partial<State>, audit?: string) {
  state = { ...state, ...fn(state) };
  if (audit) state.auditoria = [{ ts: Date.now(), usuario: currentUser().nome, acao: audit }, ...state.auditoria].slice(0, 500);
  emit();
}
const uid = (p: string, list: { id: string }[]) => `${p}-${String(list.length + 1).padStart(4, "0")}`;

// ---- Permissões (RBAC) ----
export const PERMS: Record<string, Perfil[]> = {
  regras: ["Administrador"],
  dispositivos: ["Administrador", "Gestor"],
  usuarios: ["Administrador"],
  unidades: ["Administrador"],
  atribuir: ["Administrador", "Gestor"],
  concluir: ["Administrador", "Gestor", "Técnico"],
};
export const can = (perm: string, _s: State = state) => hasPermission(authenticatedIdentity?.role, perm);

// ---- SLA ----
export function slaStatus(o: Ocorrencia, now = Date.now()) {
  const prazo = o.criadaEm + SLA_HORAS[o.severidade] * H;
  const fim = o.concluidaEm ?? now;
  const restante = prazo - fim;
  const total = SLA_HORAS[o.severidade] * H;
  const status = restante < 0 ? "Estourado" : restante < total * 0.25 ? "Alerta" : "No prazo";
  return { prazo, restante, status } as const;
}
export function reincidentes(s: State) {
  const c: Record<string, number> = {};
  s.alertas.forEach((a) => (c[a.sensorId] = (c[a.sensorId] ?? 0) + 1));
  s.ocorrencias.forEach((o) => { if (o.sensorId && !o.alertaId && !s.alertas.some(a => a.ocorrenciaId === o.id)) c[o.sensorId] = (c[o.sensorId] ?? 0) + 1; });
  return Object.entries(c).filter(([, v]) => v >= 3).map(([k, v]) => ({ sensorId: k, total: v }));
}

// ---- Ações ----
const rawActions = {
  setUser: (id: string) => set(() => ({ usuarioAtual: id }), "Troca de usuário/perfil"),
  toggleOffline: () => set((s) => ({ offline: !s.offline }), state.offline ? "Conexão restabelecida" : "Modo offline ativado"),
  toggleSim: () => set((s) => ({ simulando: !s.simulando })),
  reset: () => { state = seed(); emit(); },
  ackAlerta: (id: string) => set((s) => ({ alertas: s.alertas.map((a) => (a.id === id && a.status === "novo" ? { ...a, status: "reconhecido" } : a)) }), `Alerta ${id} reconhecido`),
  alertaParaOcorrencia: (id: string) => {
    const a = state.alertas.find((x) => x.id === id);
    if (!a) throw new Error("Alerta não encontrado.");
    const linked = state.ocorrencias.find(o => o.alertaId === id || o.id === a.ocorrenciaId);
    if (linked) return linked.id;
    if (a.status === "convertido") throw new Error("Este alerta já foi convertido; consulte o histórico de ocorrências.");
    const sen = state.sensores.find((x) => x.id === a.sensorId);
    if (!sen) throw new Error("Ponto de monitoramento não encontrado.");
    const oc: Ocorrencia = { id: uid("OC", state.ocorrencias), titulo: `${a.msg} — ${sen.nome}`, area: sen.area, sensorId: sen.id, alertaId: id, praga: sen.tipo === "Estação de roedor" ? "Roedores" : sen.tipo === "Ambiental (T/UR)" ? "Risco ambiental" : "Insetos", severidade: a.severidade, status: "aberta", responsavel: "Não atribuído", criadaEm: Date.now(), acoes: [], evidencias: [] };
    set((s) => ({ ocorrencias: [oc, ...s.ocorrencias], alertas: s.alertas.map((x) => (x.id === id ? { ...x, status: "convertido", ocorrenciaId: oc.id } : x)) }), `Ocorrência ${oc.id} criada a partir do alerta ${id} (${sen.id})`);
    return oc.id;
  },
  inspecaoParaOcorrencia: (id: string) => {
    const ins = state.inspecoes.find(i => i.id === id);
    if (!ins || ins.conforme) throw new Error("Selecione uma inspeção não conforme.");
    const linked = state.ocorrencias.find(o => o.inspecaoId === id || o.id === ins.ocorrenciaId);
    if (linked) return linked.id;
    const oc: Ocorrencia = { id: uid("OC", state.ocorrencias), titulo: `${ins.praga} — inspeção ${id}`, area: ins.area, praga: ins.praga, severidade: "media", status: "aberta", responsavel: "Não atribuído", criadaEm: Date.now(), inspecaoId: id, acoes: [], evidencias: [{ ts: ins.ts, autor: ins.autor, obs: ins.obs, img: ins.img }] };
    set(s => ({ ocorrencias: [oc, ...s.ocorrencias], inspecoes: s.inspecoes.map(i => i.id === id ? { ...i, ocorrenciaId: oc.id } : i) }), `Ocorrência ${oc.id} criada a partir da inspeção ${id}`);
    return oc.id;
  },
  novaOcorrencia: (o: Pick<Ocorrencia, "titulo" | "area" | "praga" | "severidade" | "responsavel">, ev?: Evidencia) => {
    const oc: Ocorrencia = { ...o, id: uid("OC", state.ocorrencias), status: "aberta", criadaEm: Date.now(), acoes: [], evidencias: ev ? [ev] : [] };
    set((s) => ({ ocorrencias: [oc, ...s.ocorrencias] }), `Ocorrência ${oc.id} registrada manualmente`);
  },
  atribuir: (id: string, resp: string) => set((s) => ({ ocorrencias: s.ocorrencias.map((o) => (o.id === id ? { ...o, responsavel: resp, status: o.status === "aberta" ? "em_atendimento" : o.status } : o)) }), `Ocorrência ${id} atribuída a ${resp}`),
  addAcao: (id: string, texto: string) => set((s) => ({ ocorrencias: s.ocorrencias.map((o) => (o.id === id ? { ...o, acoes: [...o.acoes, { ts: Date.now(), autor: currentUser(s).nome, texto }] } : o)) }), `Ação corretiva registrada em ${id}`),
  addEvidencia: (id: string, ev: Evidencia) => set((s) => ({ ocorrencias: s.ocorrencias.map((o) => (o.id === id ? { ...o, evidencias: [...o.evidencias, ev] } : o)) }), `Evidência anexada em ${id}`),
  concluir: (id: string) => {
    const oc = state.ocorrencias.find(o => o.id === id);
    if (!oc || oc.acoes.length === 0) throw new Error("Registre ao menos uma ação corretiva para concluir.");
    if (oc.status === "concluida") return;
    set((s) => ({ ocorrencias: s.ocorrencias.map((o) => (o.id === id ? { ...o, status: "concluida", concluidaEm: Date.now() } : o)) }), `Ocorrência ${id} concluída`);
  },
  novaInspecao: (i: Omit<Inspecao, "id" | "ts" | "autor" | "sincronizada">) => {
    const oc = i.ocorrenciaId ? state.ocorrencias.find(o => o.id === i.ocorrenciaId) : undefined;
    if (i.ocorrenciaId && (!oc || oc.area !== i.area)) throw new Error("A inspeção deve pertencer à mesma área da ocorrência.");
    const ins: Inspecao = { ...i, id: `IN-${String(state.inspecoes.length + 1).padStart(3, "0")}`, ts: Date.now(), autor: currentUser().nome, sincronizada: !state.offline };
    set((s) => ({ inspecoes: [ins, ...s.inspecoes] }), `Inspeção ${ins.id} registrada${oc ? ` para ${oc.id}` : ""}${ins.sincronizada ? "" : " (offline)"}`);
  },
  sincronizar: () => {
    if (state.offline) throw new Error("Restabeleça a conexão antes de sincronizar.");
    const n = state.inspecoes.filter((i) => !i.sincronizada).length;
    set((s) => ({ inspecoes: s.inspecoes.map((i) => ({ ...i, sincronizada: true })) }), `${n} registro(s) offline sincronizado(s)`);
    return n;
  },
  salvarRegra: (r: Regra) => set((s) => ({ regras: s.regras.map((x) => (x.id === r.id ? r : x)) }), `Regra de alerta (${r.tipo}) alterada: limiar ${r.limiar}, ${r.severidade}`),
  novoSensor: (sn: Omit<Sensor, "bateria" | "online" | "contagem" | "temperatura" | "umidade" | "ultimaLeitura">) => set((s) => ({ sensores: [...s.sensores, { ...sn, bateria: 100, online: true, contagem: 0, temperatura: 24, umidade: 60, ultimaLeitura: Date.now() }] }), `Dispositivo ${sn.id} cadastrado`),
  manutencao: (id: string) => set((s) => ({ sensores: s.sensores.map((x) => (x.id === id ? { ...x, bateria: 100, online: true, contagem: 0 } : x)) }), `Manutenção/troca do dispositivo ${id}`),
  removerSensor: (id: string) => {
    if (state.alertas.some(a => a.sensorId === id) || state.ocorrencias.some(o => o.sensorId === id)) throw new Error("Este ponto possui histórico vinculado e não pode ser excluído.");
    set((s) => ({ sensores: s.sensores.filter((x) => x.id !== id) }), `Dispositivo ${id} removido`);
  },
  editarSensor: (id: string, p: Partial<Sensor>) => set((s) => ({ sensores: s.sensores.map((x) => (x.id === id ? { ...x, ...p, id } : x)) }), `Dispositivo ${id} editado`),
  setPerfil: (id: string, perfil: Perfil) => set((s) => ({ usuarios: s.usuarios.map((u) => (u.id === id ? { ...u, perfil } : u)) }), `Perfil de usuário alterado para ${perfil}`),
  novoUsuario: (nome: string, perfil: Perfil) => set((s) => ({ usuarios: [...s.usuarios, { id: `u${Date.now()}`, nome, perfil, unidade: s.unidade }] }), `Usuário ${nome} criado`),

  // ---- RF01: Unidades e áreas ----
  selecionarUnidade: (nome: string) => set((s) => ({ unidade: nome, areas: [...(s.unidades.find((u) => u.nome === nome)?.areas ?? [])] }), `Unidade ativa: ${nome}`),
  addUnidade: (nome: string) => {
    if (state.unidades.some((u) => u.nome.toLowerCase() === nome.toLowerCase())) return "Já existe uma unidade com esse nome";
    set((s) => ({ unidades: [...s.unidades, { nome, areas: [] }] }), `Unidade ${nome} cadastrada`);
    return undefined;
  },
  renomearUnidade: (antigo: string, novo: string) => {
    if (state.unidades.some((u) => u.nome.toLowerCase() === novo.toLowerCase() && u.nome !== antigo)) return "Já existe uma unidade com esse nome";
    set((s) => ({
      unidades: s.unidades.map((u) => (u.nome === antigo ? { ...u, nome: novo } : u)),
      unidade: s.unidade === antigo ? novo : s.unidade,
      usuarios: s.usuarios.map((u) => (u.unidade === antigo ? { ...u, unidade: novo } : u)),
    }), `Unidade ${antigo} renomeada para ${novo}`);
    return undefined;
  },
  removerUnidade: (nome: string) => {
    if (state.unidades.length <= 1) return "É preciso manter ao menos uma unidade";
    if (state.unidade === nome) return "Selecione outra unidade antes de excluir a unidade ativa";
    set((s) => ({ unidades: s.unidades.filter((u) => u.nome !== nome) }), `Unidade ${nome} excluída`);
    return undefined;
  },
  addArea: (unidade: string, area: string) => {
    const u = state.unidades.find((x) => x.nome === unidade)!;
    if (u.areas.some((a) => a.toLowerCase() === area.toLowerCase())) return "Essa área já existe nesta unidade";
    set((s) => {
      const unidades = s.unidades.map((x) => (x.nome === unidade ? { ...x, areas: [...x.areas, area] } : x));
      return { unidades, areas: s.unidade === unidade ? [...s.areas, area] : s.areas };
    }, `Área ${area} cadastrada em ${unidade}`);
    return undefined;
  },
  renomearArea: (unidade: string, antiga: string, nova: string) => {
    const u = state.unidades.find((x) => x.nome === unidade)!;
    if (u.areas.some((a) => a.toLowerCase() === nova.toLowerCase() && a !== antiga)) return "Essa área já existe nesta unidade";
    set((s) => {
      const r = (a: string) => (a === antiga ? nova : a);
      const unidades = s.unidades.map((x) => (x.nome === unidade ? { ...x, areas: x.areas.map(r) } : x));
      if (s.unidade !== unidade) return { unidades };
      return {
        unidades, areas: s.areas.map(r),
        sensores: s.sensores.map((x) => ({ ...x, area: r(x.area) })),
        ocorrencias: s.ocorrencias.map((x) => ({ ...x, area: r(x.area) })),
        inspecoes: s.inspecoes.map((x) => ({ ...x, area: r(x.area) })),
      };
    }, `Área ${antiga} renomeada para ${nova} (${unidade})`);
    return undefined;
  },
  removerArea: (unidade: string, area: string) => {
    if (state.unidade === unidade) {
      const n = state.sensores.filter((x) => x.area === area).length;
      if (n > 0) return `Remova ou mova os ${n} dispositivo(s) desta área antes de excluí-la`;
    }
    set((s) => ({
      unidades: s.unidades.map((x) => (x.nome === unidade ? { ...x, areas: x.areas.filter((a) => a !== area) } : x)),
      areas: s.unidade === unidade ? s.areas.filter((a) => a !== area) : s.areas,
    }), `Área ${area} excluída de ${unidade}`);
    return undefined;
  },
};


const ACTION_PERMISSIONS: Record<string, string> = {
  setUser: "never", setPerfil: "never", novoUsuario: "never", toggleOffline: "registrar", toggleSim: "simulador", reset: "simulador",
  ackAlerta: "reconhecer", alertaParaOcorrencia: "registrar", inspecaoParaOcorrencia: "registrar", novaOcorrencia: "registrar", atribuir: "atribuir", addAcao: "corrigir", addEvidencia: "registrar", concluir: "concluir", novaInspecao: "registrar", sincronizar: "sincronizar",
  salvarRegra: "regras", novoSensor: "dispositivos", manutencao: "dispositivos", removerSensor: "dispositivos", editarSensor: "dispositivos",
  selecionarUnidade: "unidades", addUnidade: "unidades", renomearUnidade: "unidades", removerUnidade: "unidades", addArea: "unidades", renomearArea: "unidades", removerArea: "unidades",
};
export const actions = new Proxy(rawActions, { get(target, property, receiver) {
  const original: unknown = Reflect.get(target, property, receiver);
  if (typeof original !== "function") return original;
  return (...args: unknown[]) => {
    if (!can(ACTION_PERMISSIONS[String(property)] ?? "never")) throw new Error("Seu cargo não permite esta ação.");
    return Reflect.apply(original, target, args);
  };
} });

// ---- Simulador IoT (substitui o broker MQTT na demonstração) ----
export function tick(onAlert?: (a: Alerta, s: Sensor) => void) {
  if (!state.simulando) return;
  state = simulateIoTCycle(state, Date.now(), Math.random, onAlert);
  emit();
}

// Shared by the operational simulator and isolated local capacity checks.
export function simulateIoTCycle(input: State, now: number, random: () => number, onAlert?: (a: Alerta, s: Sensor) => void): State {
  if (input.offline) return input;
  const sensores = input.sensores.map((s) => ({ ...s }));
  const novos: Alerta[] = []; const msgs: Mqtt[] = [];
  const picks = [0, 1, 2].map(() => sensores[Math.floor(random() * sensores.length)]);
  for (const s of picks) {
    if (!s) continue;
    if (random() < 0.03) s.online = !s.online;
    if (!s.online) continue;
    s.bateria = Math.max(0, +(s.bateria - random() * 0.4).toFixed(1));
    s.ultimaLeitura = now;
    if (s.tipo === "Ambiental (T/UR)") s.umidade = Math.min(95, Math.max(40, Math.round(s.umidade + (random() * 6 - 2.6))));
    else if (random() < (s.tipo === "Estação de roedor" ? 0.06 : 0.45)) s.contagem += 1;
    const valor = s.tipo === "Ambiental (T/UR)" ? s.umidade : s.contagem;
    msgs.push({ ts: now, topic: `pest/${input.unidade.replace(/\s/g, "").toLowerCase()}/${s.id}/telemetry`, payload: JSON.stringify({ v: valor, bat: s.bateria, t: s.temperatura }) });
    const regra = input.regras.find((r) => r.tipo === s.tipo && r.ativa);
    const aberto = [...input.alertas, ...novos].some((a) => a.sensorId === s.id && a.status !== "convertido");
    if (regra && valor >= regra.limiar && !aberto && !input.offline) {
      const a: Alerta = { id: `A-${1000 + input.alertas.length + novos.length + 1}`, sensorId: s.id, ts: now, severidade: regra.severidade, status: "novo", msg: s.tipo === "Ambiental (T/UR)" ? `Umidade elevada (${valor}%) favorece infestação` : s.tipo === "Estação de roedor" ? "Captura em estação de roedor" : `Contagem de insetos acima do limiar (${valor})` };
      novos.push(a); onAlert?.(a, s);
      if (s.tipo !== "Ambiental (T/UR)") s.contagem = 0;
    }
  }
  return { ...input, sensores, alertas: [...novos, ...input.alertas].slice(0, 300), mqtt: [...msgs, ...input.mqtt].slice(0, 40),
    auditoria: novos.length ? [...novos.map((a) => ({ ts: now, usuario: "Sistema IoT", acao: `Alerta ${a.id} gerado (${a.sensorId})` })), ...input.auditoria] : input.auditoria };
}

export const fmt = (ts: number) => new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export function toCSV(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const h = Object.keys(rows[0]!);
  return [h.join(";"), ...rows.map((r) => h.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(";"))].join("\n");
}
export function download(name: string, content: string) {
  const blob = new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
}
export function readImage(file: File): Promise<string> {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => { const c = document.createElement("canvas"); const k = Math.min(1, 480 / img.width); c.width = img.width * k; c.height = img.height * k; c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.7)); };
      img.src = r.result as string;
    };
    r.readAsDataURL(file);
  });
}
