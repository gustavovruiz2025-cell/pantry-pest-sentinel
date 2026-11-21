import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Battery, Camera, CheckCircle2, Download, Pencil, Printer, Radio, Repeat, Plus, Wrench, Trash2, WifiOff } from "lucide-react";
import {
  actions, can, currentUser, download, fmt, PRAGAS, readImage, reincidentes, slaStatus, SLA_HORAS, toCSV, useStore,
  type Ocorrencia, type Perfil, type Severidade, type TipoSensor,
} from "@/lib/pest-store";

const sevTag = (s: Severidade) => <span className={`tag-${s}`}>{s === "critica" ? "crítica" : s === "media" ? "média" : s}</span>;
const slaTag = (st: string) => <span className={st === "Estourado" ? "tag-bad" : st === "Alerta" ? "tag-warn" : "tag-ok"}>{st}</span>;
const statusLbl = { aberta: "Aberta", em_atendimento: "Em atendimento", concluida: "Concluída" } as const;
type Go = (view: string, id?: string) => void;

function Denied() {
  return <div className="panel p-6 text-sm text-muted-foreground">Seu cargo não tem permissão para esta função. Solicite acesso ao Administrador TI.</div>;
}
function Kpi({ label, value, hint, tone }: { label: string; value: string | number; hint?: string; tone?: string }) {
  return (
    <div className="panel p-4">
      <div className="panel-title">{label}</div>
      <div className={`mt-2 text-3xl font-semibold ${tone ?? ""}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

/* ---------------- DASHBOARD ---------------- */
export function Dashboard({ go }: { go: Go }) {
  const s = useStore((x) => x);
  const online = s.sensores.filter((x) => x.online).length;
  const novos = s.alertas.filter((a) => a.status === "novo");
  const abertas = s.ocorrencias.filter((o) => o.status !== "concluida");
  const estouradas = abertas.filter((o) => slaStatus(o).status === "Estourado").length;
  const concl = s.ocorrencias.filter((o) => o.concluidaEm);
  const tmr = concl.length ? concl.reduce((a, o) => a + (o.concluidaEm! - o.criadaEm), 0) / concl.length / 3600_000 : 0;
  const rec = reincidentes(s);
  const porArea = s.areas.map((a) => ({ a, n: s.alertas.filter((al) => s.sensores.find((x) => x.id === al.sensorId)?.area === a).length + s.ocorrencias.filter((o) => o.area === a).length }));
  const max = Math.max(1, ...porArea.map((p) => p.n));
  const rastreio = Math.round((s.sensores.filter((x) => x.online && Date.now() - x.ultimaLeitura < 3600_000).length / s.sensores.length) * 100);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Kpi label="Sensores online" value={`${online}/${s.sensores.length}`} hint="heartbeat MQTT" />
        <Kpi label="Alertas novos" value={novos.length} tone={novos.length ? "text-destructive" : ""} hint="aguardando ação" />
        <Kpi label="Ocorrências abertas" value={abertas.length} hint={`${estouradas} com SLA estourado`} />
        <Kpi label="Tempo médio resposta" value={`${tmr.toFixed(1)}h`} hint="meta: -20%" />
        <Kpi label="Rastreabilidade" value={`${rastreio}%`} hint="meta ≥ 95%" tone={rastreio >= 95 ? "text-success" : "text-accent-foreground"} />
      </div>

      <section className="border-y py-4">
        <h2 className="text-sm font-semibold">Fila de atendimento</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => go("alertas")}>Alertas pendentes · {s.alertas.filter(a => a.status !== "convertido").length}</Button>
          <Button variant="outline" onClick={() => go("ocorrencias")}>Ocorrências em aberto · {abertas.length}</Button>
          <Button variant="outline" onClick={() => go("inspecoes")}>Inspeções não conformes · {s.inspecoes.filter(i => !i.conforme && !i.ocorrenciaId).length}</Button>
          {can("relatorios") && <Button variant="outline" onClick={() => go("relatorios")}>Relatórios</Button>}
        </div>
      </section>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-3">
        <div className="panel p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><div className="panel-title">Eventos por área</div><button className="text-xs underline" onClick={() => go("mapa")}>ver planta</button></div>
          <div className="mt-4 space-y-3">
            {porArea.map((p) => (
              <div key={p.a} className="grid grid-cols-[150px_1fr_30px] items-center gap-3 text-sm">
                <span className="truncate">{p.a}</span>
                <div className="h-3 rounded bg-muted"><div className="h-3 rounded bg-primary transition-all" style={{ width: `${(p.n / max) * 100}%` }} /></div>
                <span className="text-right font-mono">{p.n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel p-5">
          <div className="panel-title flex items-center gap-2"><Repeat className="h-3 w-3" /> Pontos reincidentes</div>
          {rec.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Nenhum ponto com 3+ eventos.</p> : (
            <ul className="mt-3 space-y-2">{rec.map((r) => { const sn = s.sensores.find((x) => x.id === r.sensorId); return (
              <li key={r.sensorId} className="flex items-center justify-between rounded-md bg-destructive/10 px-3 py-2 text-sm"><span><b>{r.sensorId}</b> · {sn?.area}</span><span className="tag-bad">{r.total}x</span></li>
            ); })}</ul>
          )}
        </div>
      </div>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="flex items-center justify-between"><div className="panel-title">Alertas recentes</div><button className="text-xs underline" onClick={() => go("alertas")}>todos</button></div>
          <ul className="mt-3 divide-y">{s.alertas.slice(0, 6).map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2 text-sm">{sevTag(a.severidade)}<span className="flex-1 truncate">{a.msg} · <b>{a.sensorId}</b></span><span className="font-mono text-xs text-muted-foreground">{fmt(a.ts)}</span></li>
          ))}</ul>
        </div>
        <div className="rounded-lg bg-ink p-5 text-ink-foreground">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] opacity-70"><Radio className="h-3 w-3" /> Fluxo MQTT ao vivo {s.offline && "· pausado (offline)"}</div>
          <div className="mt-3 h-56 overflow-hidden font-mono text-[11px] leading-5">
            {s.mqtt.length === 0 && <div className="opacity-60">aguardando mensagens…</div>}
            {s.mqtt.slice(0, 11).map((m, i) => (<div key={i} className="truncate"><span className="text-accent">{new Date(m.ts).toLocaleTimeString("pt-BR")}</span> {m.topic} <span className="opacity-60">{m.payload}</span></div>))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- MAPA / PLANTA ---------------- */
export function Mapa({ initialId, go }: { initialId?: string | undefined; go: Go }) {
  const s = useStore((x) => x);
  const [sel, setSel] = useState<string | null>(initialId ?? null);
  const sensor = s.sensores.find((x) => x.id === sel);
  const alertando = new Set(s.alertas.filter((a) => a.status === "novo").map((a) => a.sensorId));
  return (
    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-4 sm:grid-cols-2">
        {s.areas.map((area) => (
          <div key={area} className="panel overflow-hidden">
            <div className="border-b px-4 py-2 text-sm font-medium">{area}</div>
            <div className="floor relative h-44">
              {s.sensores.filter((x) => x.area === area).map((x) => (
                <button key={x.id} onClick={() => setSel(x.id)} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x.x}%`, top: `${x.y}%` }} title={x.nome}>
                  {alertando.has(x.id) && <span className="pulse-ring absolute inset-0 rounded-full bg-destructive" />}
                  <span className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 font-mono text-[10px] font-semibold ${!x.online ? "border-muted-foreground bg-muted text-muted-foreground" : alertando.has(x.id) ? "border-destructive bg-destructive text-destructive-foreground" : "border-primary bg-card text-primary"} ${sel === x.id ? "ring-4 ring-accent" : ""}`}>{x.id.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="panel h-fit p-5 lg:sticky lg:top-4">
        {!sensor ? <p className="text-sm text-muted-foreground">Toque em um ponto na planta para ver as leituras do sensor.</p> : (
          <div className="space-y-3 text-sm">
            <div className="panel-title">{sensor.tipo}</div>
            <div className="text-xl font-semibold">{sensor.nome}</div>
            <div className="text-muted-foreground">{sensor.area}</div>
            <div className="grid grid-cols-2 gap-2">
              <Stat l="Status" v={sensor.online ? "Online" : "Offline"} />
              <Stat l="Bateria" v={`${sensor.bateria}%`} />
              <Stat l={sensor.tipo === "Ambiental (T/UR)" ? "Umidade" : "Contagem"} v={sensor.tipo === "Ambiental (T/UR)" ? `${sensor.umidade}%` : sensor.contagem} />
              <Stat l="Temp." v={`${sensor.temperatura}°C`} />
            </div>
            <div className="text-xs text-muted-foreground">Última leitura: {fmt(sensor.ultimaLeitura)}</div>
            <div className="text-xs">Histórico: {s.alertas.filter((a) => a.sensorId === sensor.id).length} alerta(s)</div>
            <Button variant="outline" size="sm" onClick={() => go("alertas", sensor.id)}>Ver alertas</Button>
            {s.ocorrencias.filter(o => o.sensorId === sensor.id).map(o => <Button key={o.id} variant="link" className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => go("ocorrencias", o.id)}>{o.id} · {statusLbl[o.status]}</Button>)}
          </div>
        )}
        <div className="mt-5 space-y-1 border-t pt-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-primary" /> Normal</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-destructive" /> Em alerta</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-muted-foreground/40" /> Offline</div>
        </div>
      </div>
    </div>
  );
}
const Stat = ({ l, v }: { l: string; v: string | number }) => <div className="rounded-md bg-muted p-2"><div className="text-[10px] uppercase text-muted-foreground">{l}</div><div className="font-mono font-semibold">{v}</div></div>;

/* ---------------- ALERTAS ---------------- */
export function Alertas({ initialId, go }: { initialId?: string | undefined; go: Go }) {
  const alertas = useStore((x) => x.alertas);
  const sensores = useStore((x) => x.sensores);
  const ocorrencias = useStore(x => x.ocorrencias);
  const [f, setF] = useState<"novo" | "todos">(initialId ? "todos" : "novo");
  const [context, setContext] = useState(initialId);
  const list = alertas.filter(a => (f === "todos" || a.status === "novo") && (!context || a.id === context || a.sensorId === context));
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button className={f === "novo" ? "btn-primary" : "btn-ghost"} onClick={() => setF("novo")}>Novos ({alertas.filter((a) => a.status === "novo").length})</button>
        <button className={f === "todos" ? "btn-primary" : "btn-ghost"} onClick={() => setF("todos")}>Todos</button>
        {context && <Button variant="outline" onClick={() => setContext(undefined)}>Remover filtro · {context}</Button>}
      </div>
      {list.length === 0 && <div className="panel p-8 text-center text-sm text-muted-foreground">Nenhum alerta pendente. Os sensores continuam monitorando.</div>}
      <div className="space-y-2">
        {list.map((a) => { const sn = sensores.find((x) => x.id === a.sensorId); return (
          <div key={a.id} className="panel flex flex-wrap items-center gap-3 p-4">
            {sevTag(a.severidade)}
            <div className="min-w-0 flex-1"><div className="font-medium">{a.msg}</div><div className="text-xs text-muted-foreground">{a.id} · {a.sensorId} · {sn?.area} · {fmt(a.ts)}</div></div>
            <span className="font-mono text-xs uppercase text-muted-foreground">{a.status}</span>
            <Button variant="ghost" size="sm" onClick={() => go("mapa", a.sensorId)}>Ver ponto</Button>
            {a.status === "novo" && <Button variant="outline" onClick={() => actions.ackAlerta(a.id)}>Reconhecer</Button>}
            {a.status !== "convertido" && <Button onClick={() => { try { const id = actions.alertaParaOcorrencia(a.id); toast.success(`Ocorrência ${id} aberta`); go("ocorrencias", id); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível abrir a ocorrência."); } }}>Abrir ocorrência</Button>}
            {a.status === "convertido" && (a.ocorrenciaId || ocorrencias.find(o => o.alertaId === a.id)?.id) && <Button variant="outline" onClick={() => go("ocorrencias", a.ocorrenciaId ?? ocorrencias.find(o => o.alertaId === a.id)?.id)}>Ver ocorrência</Button>}
          </div>
        ); })}
      </div>
    </div>
  );
}

/* ---------------- OCORRÊNCIAS ---------------- */
export function Ocorrencias({ initialId, go }: { initialId?: string | undefined; go: Go }) {
  const s = useStore((x) => x);
  const [sel, setSel] = useState<string | null>(initialId ?? null);
  const [nova, setNova] = useState(false);
  const [filtro, setFiltro] = useState<"abertas" | "todas">(initialId ? "todas" : "abertas");
  const list = filtro === "abertas" ? s.ocorrencias.filter((o) => o.status !== "concluida") : s.ocorrencias;
  const oc = s.ocorrencias.find((o) => o.id === sel);
  return (
    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_420px]">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button className={filtro === "abertas" ? "btn-primary" : "btn-ghost"} onClick={() => setFiltro("abertas")}>Em aberto</button>
          <button className={filtro === "todas" ? "btn-primary" : "btn-ghost"} onClick={() => setFiltro("todas")}>Todas</button>
          <button className="btn-accent ml-auto" onClick={() => { setNova(true); setSel(null); }}><Plus className="h-4 w-4" /> Registrar ocorrência</button>
        </div>
        {list.map((o) => { const sla = slaStatus(o); return (
          <button key={o.id} onClick={() => { setSel(o.id); setNova(false); }} className={`panel block w-full p-4 text-left transition hover:border-primary ${sel === o.id ? "border-primary ring-2 ring-primary/20" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">{sevTag(o.severidade)}{slaTag(sla.status)}<span className="ml-auto font-mono text-xs text-muted-foreground">{o.id}</span></div>
            <div className="mt-2 font-medium">{o.titulo}</div>
            <div className="mt-1 text-xs text-muted-foreground">{o.area} · {o.praga} · {statusLbl[o.status]} · Resp.: {o.responsavel}</div>
          </button>
        ); })}
      </div>
      <div>{nova ? <NovaOcorrencia onDone={() => setNova(false)} /> : oc ? <Detalhe key={oc.id} o={oc} go={go} /> : <div className="panel p-6 text-sm text-muted-foreground">Selecione uma ocorrência para atribuir responsável, registrar ações corretivas e anexar evidências.</div>}</div>
    </div>
  );
}

function Detalhe({ o, go }: { o: Ocorrencia; go: Go }) {
  const usuarios = useStore((x) => x.usuarios);
  const st = useStore((x) => x);
  const [acao, setAcao] = useState("");
  const [obs, setObs] = useState("");
  const sla = slaStatus(o);
  const h = Math.abs(sla.restante) / 3600_000;
  return (
    <div className="panel space-y-4 p-5 lg:sticky lg:top-4">
      <div><div className="panel-title">{o.id} · {statusLbl[o.status]}</div><div className="mt-1 text-lg font-semibold">{o.titulo}</div><div className="text-sm text-muted-foreground">{o.area} · {o.praga}</div></div>
      <div className="space-y-2 border-y py-3 text-sm">
        <p className="text-muted-foreground">Origem: {o.alertaId ? `Alerta ${o.alertaId}` : o.inspecaoId ? `Inspeção ${o.inspecaoId}` : "Registro manual"}</p>
        <div className="flex flex-wrap gap-2">
          {o.sensorId && <Button variant="outline" size="sm" onClick={() => go("mapa", o.sensorId)}>Ponto {o.sensorId}</Button>}
          {o.alertaId && <Button variant="outline" size="sm" onClick={() => go("alertas", o.alertaId)}>Histórico de alertas</Button>}
          <Button variant="outline" size="sm" onClick={() => go("inspecoes", o.id)}>Inspecionar área</Button>
          {can("relatorios") && <Button variant="outline" size="sm" onClick={() => go("relatorios")}>Relatório</Button>}
        </div>
        {st.inspecoes.filter(i => i.ocorrenciaId === o.id).map(i => <p key={i.id}>{i.id} · {i.conforme ? "Conforme" : "Não conforme"} · {fmt(i.ts)}{!i.sincronizada && " · pendente de sincronização"}</p>)}
      </div>
      <div className="flex items-center gap-2 rounded-md bg-muted p-3 text-sm">{slaTag(sla.status)} SLA {SLA_HORAS[o.severidade]}h · {sla.restante >= 0 ? `${h.toFixed(1)}h restantes` : `estourado há ${h.toFixed(1)}h`}</div>
      {o.status !== "concluida" && (
        <div>
          <label className="label">Responsável</label>
          <select className="field" disabled={!can("atribuir", st)} value={o.responsavel} onChange={(e) => { actions.atribuir(o.id, e.target.value); toast.success("Responsável atribuído"); }}>
            <option>Não atribuído</option>{usuarios.map((u) => <option key={u.id}>{u.nome}</option>)}
          </select>
        </div>
      )}
      <div>
        <div className="panel-title mb-2">Ações corretivas</div>
        <ul className="space-y-2">{o.acoes.map((a, i) => <li key={i} className="border-l-2 border-primary pl-3 text-sm">{a.texto}<div className="text-xs text-muted-foreground">{a.autor} · {fmt(a.ts)}</div></li>)}</ul>
        {o.status !== "concluida" && <div className="mt-2 flex gap-2"><input className="field" placeholder="Ex.: aplicação de iscas, vedação de fresta…" value={acao} onChange={(e) => setAcao(e.target.value)} /><button className="btn-primary" disabled={!acao.trim() || !can("corrigir", st)} onClick={() => { actions.addAcao(o.id, acao.trim()); setAcao(""); }}>Salvar</button></div>}
      </div>
      <div>
        <div className="panel-title mb-2">Evidências</div>
        <div className="grid grid-cols-3 gap-2">{o.evidencias.map((e, i) => (
          <div key={i} className="text-[10px] text-muted-foreground">{e.img ? <img src={e.img} alt="evidência" className="aspect-square w-full rounded object-cover" /> : <div className="flex aspect-square items-center justify-center rounded bg-muted p-1 text-center">{e.obs}</div>}{fmt(e.ts)}</div>
        ))}</div>
        {o.status !== "concluida" && <div className="mt-2 space-y-2">
          <input className="field" placeholder="Observação da evidência" value={obs} onChange={(e) => setObs(e.target.value)} />
          <label className="btn-ghost w-full cursor-pointer"><Camera className="h-4 w-4" /> Tirar / anexar foto
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const img = await readImage(f); actions.addEvidencia(o.id, { ts: Date.now(), autor: currentUser().nome, obs, img }); setObs(""); toast.success("Evidência anexada"); }} />
          </label>
        </div>}
      </div>
      {o.status !== "concluida" && (
        <button className="btn-primary w-full" disabled={!can("concluir", st) || o.acoes.length === 0} onClick={() => { actions.concluir(o.id); toast.success("Ocorrência concluída"); }}>
          <CheckCircle2 className="h-4 w-4" /> Concluir ocorrência
        </button>
      )}
      {o.status !== "concluida" && o.acoes.length === 0 && <p className="text-xs text-muted-foreground">Registre ao menos uma ação corretiva para concluir.</p>}
    </div>
  );
}

function NovaOcorrencia({ onDone }: { onDone: () => void }) {
  const areas = useStore((x) => x.areas);
  const usuarios = useStore((x) => x.usuarios);
  const [f, setF] = useState({ titulo: "", area: areas[0]!, praga: PRAGAS[0]!, severidade: "media" as Severidade, responsavel: "Não atribuído" });
  const [img, setImg] = useState<string>();
  return (
    <form className="panel space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); actions.novaOcorrencia(f, img ? { ts: Date.now(), autor: currentUser().nome, obs: "Foto inicial", img } : undefined); toast.success("Ocorrência registrada"); onDone(); }}>
      <div className="text-lg font-semibold">Nova ocorrência</div>
      <div><label className="label">O que foi encontrado?</label><input required className="field" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder="Ex.: fezes de roedor próximo à doca 3" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Área</label><select className="field" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{areas.map((a) => <option key={a}>{a}</option>)}</select></div>
        <div><label className="label">Praga</label><select className="field" value={f.praga} onChange={(e) => setF({ ...f, praga: e.target.value })}>{PRAGAS.map((a) => <option key={a}>{a}</option>)}</select></div>
        <div><label className="label">Severidade</label><select className="field" value={f.severidade} onChange={(e) => setF({ ...f, severidade: e.target.value as Severidade })}><option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option><option value="critica">Crítica</option></select></div>
        <div><label className="label">Responsável</label><select className="field" disabled={!can("atribuir")} value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })}><option>Não atribuído</option>{usuarios.map((u) => <option key={u.id}>{u.nome}</option>)}</select></div>
      </div>
      <label className="btn-ghost w-full cursor-pointer"><Camera className="h-4 w-4" /> {img ? "Foto anexada ✓" : "Anexar foto"}<input type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const fl = e.target.files?.[0]; if (fl) setImg(await readImage(fl)); }} /></label>
      <div className="flex gap-2"><button type="button" className="btn-ghost flex-1" onClick={onDone}>Cancelar</button><button className="btn-primary flex-1">Registrar</button></div>
    </form>
  );
}

/* ---------------- INSPEÇÕES (offline) ---------------- */
export function Inspecoes({ initialId, go }: { initialId?: string | undefined; go: Go }) {
  const s = useStore((x) => x);
  const initialOc = s.ocorrencias.find(o => o.id === initialId);
  const [f, setF] = useState({ area: initialOc?.area ?? s.areas[0] ?? "", ocorrenciaId: initialOc?.id ?? "", conforme: true, praga: "-", obs: "" });
  const [img, setImg] = useState<string>();
  const pend = s.inspecoes.filter((i) => !i.sincronizada).length;
  return (
    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[380px_1fr]">
      <form className="panel h-fit space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); try { actions.novaInspecao({ ...f, img }); setF({ ...f, obs: "", praga: "-", conforme: true }); setImg(undefined); toast.success(s.offline ? "Salva no aparelho — será sincronizada" : "Inspeção registrada"); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível registrar a inspeção."); } }}>
        <div className="text-lg font-semibold">Registrar inspeção</div>
        {s.offline && <div className="flex items-center gap-2 rounded-md bg-warning/20 p-2 text-xs"><WifiOff className="h-4 w-4" /> Sem conexão: os dados ficam salvos no aparelho.</div>}
        <div><label className="label" htmlFor="inspection-case">Ocorrência vinculada</label><select id="inspection-case" className="field" value={f.ocorrenciaId} onChange={e => { const oc = s.ocorrencias.find(o => o.id === e.target.value); setF({ ...f, ocorrenciaId: e.target.value, area: oc?.area ?? f.area }); }}><option value="">Inspeção de rotina</option>{s.ocorrencias.map(o => <option key={o.id} value={o.id}>{o.id} · {o.area}</option>)}</select></div>
        <div><label className="label">Área inspecionada</label><select className="field" disabled={!!f.ocorrenciaId} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{s.areas.map((a) => <option key={a}>{a}</option>)}</select></div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={f.conforme ? "btn-primary" : "btn-ghost"} onClick={() => setF({ ...f, conforme: true, praga: "-" })}>Conforme</button>
          <button type="button" className={!f.conforme ? "btn-danger" : "btn-ghost"} onClick={() => setF({ ...f, conforme: false, praga: PRAGAS[0]! })}>Não conforme</button>
        </div>
        {!f.conforme && <div><label className="label">Sinal de praga</label><select className="field" value={f.praga} onChange={(e) => setF({ ...f, praga: e.target.value })}>{PRAGAS.map((p) => <option key={p}>{p}</option>)}</select></div>}
        <div><label className="label">Observações</label><textarea className="field" rows={3} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} /></div>
        <label className="btn-ghost w-full cursor-pointer"><Camera className="h-4 w-4" /> {img ? "Foto anexada ✓" : "Foto (opcional)"}<input type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const fl = e.target.files?.[0]; if (fl) setImg(await readImage(fl)); }} /></label>
        <button className="btn-primary w-full">Salvar inspeção</button>
      </form>
      <div className="space-y-3">
        {pend > 0 && <div className="panel flex items-center justify-between p-4"><span className="text-sm">{pend} registro(s) pendente(s) de sincronização</span><button className="btn-accent" disabled={s.offline} onClick={() => toast.success(`${actions.sincronizar()} registro(s) sincronizado(s)`)}>Sincronizar</button></div>}
        <div className="panel overflow-x-auto">
          <table className="table-x"><thead><tr><th>ID</th><th>Data</th><th>Área</th><th>Resultado</th><th>Autor</th><th>Sync</th><th>Ocorrência</th></tr></thead>
            <tbody>{s.inspecoes.map((i) => (
              <tr key={i.id}><td className="font-mono">{i.id}</td><td>{fmt(i.ts)}</td><td>{i.area}<div className="text-xs text-muted-foreground">{i.obs}</div></td><td>{i.conforme ? <span className="tag-ok">conforme</span> : <span className="tag-bad">{i.praga}</span>}</td><td>{i.autor}</td><td>{i.sincronizada ? "✓" : <span className="tag-warn">pendente</span>}</td><td>{i.ocorrenciaId ? <Button variant="link" size="sm" onClick={() => go("ocorrencias", i.ocorrenciaId)}>{i.ocorrenciaId}</Button> : !i.conforme ? <Button size="sm" onClick={() => { try { const id = actions.inspecaoParaOcorrencia(i.id); toast.success(`Ocorrência ${id} aberta`); go("ocorrencias", id); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível abrir a ocorrência."); } }}>Abrir ocorrência</Button> : "—"}</td></tr>
            ))}</tbody></table>
        </div>
      </div>
    </div>
  );
}

/* ---------------- DISPOSITIVOS ---------------- */
export function Dispositivos() {
  const s = useStore((x) => x);
  const blank = () => ({ id: "", nome: "", area: s.areas[0] ?? "", tipo: "Armadilha luminosa" as TipoSensor, x: 50, y: 50, referencia: "", instalacao: new Date().toISOString().slice(0, 10), responsavel: "" });
  const [f, setF] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  if (!can("dispositivos", s)) return <Denied />;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) { actions.editarSensor(editId, { ...f, nome: f.nome || editId }); toast.success("Dispositivo atualizado"); }
    else {
      if (s.sensores.some((x) => x.id === f.id)) { toast.error("ID já existe"); return; }
      actions.novoSensor({ ...f, nome: f.nome || f.id }); toast.success("Dispositivo cadastrado");
    }
    setEditId(null); setF(blank());
  };
  const editar = (x: (typeof s.sensores)[number]) => {
    setEditId(x.id);
    setF({ id: x.id, nome: x.nome, area: x.area, tipo: x.tipo, x: x.x, y: x.y, referencia: x.referencia ?? "", instalacao: x.instalacao ?? "", responsavel: x.responsavel ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <div className="space-y-6">
      <form className="panel grid gap-4 p-5 lg:grid-cols-[1fr_320px]" onSubmit={submit}>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2 font-semibold">{editId ? `Editando ${editId}` : "Novo ponto de monitoramento"}</div>
          <div><label className="label">ID do dispositivo</label><input required disabled={!!editId} className="field" value={f.id} onChange={(e) => setF({ ...f, id: e.target.value.toUpperCase() })} placeholder="P021" /></div>
          <div><label className="label">Nome</label><input className="field" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div><label className="label">Área</label><select className="field" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{s.areas.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div><label className="label">Tipo</label><select className="field" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoSensor })}>{s.regras.map((r) => <option key={r.tipo}>{r.tipo}</option>)}</select></div>
          <div className="md:col-span-2"><label className="label">Ponto de referência</label><input className="field" value={f.referencia} onChange={(e) => setF({ ...f, referencia: e.target.value })} placeholder="Ex.: pilar 3, ao lado da porta de carga" /></div>
          <div><label className="label">Data de instalação</label><input type="date" className="field" value={f.instalacao} onChange={(e) => setF({ ...f, instalacao: e.target.value })} /></div>
          <div><label className="label">Responsável</label><select className="field" disabled={!can("atribuir")} value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })}><option value="">—</option>{s.usuarios.map((u) => <option key={u.id}>{u.nome}</option>)}</select></div>
          <div className="md:col-span-2 flex gap-2">
            <button className="btn-primary"><Plus className="h-4 w-4" /> {editId ? "Salvar alterações" : "Cadastrar"}</button>
            {editId && <button type="button" className="btn-ghost" onClick={() => { setEditId(null); setF(blank()); }}>Cancelar</button>}
          </div>
        </div>
        <div>
          <label className="label">Posição na planta (clique para escolher)</label>
          <div className="relative aspect-[4/3] w-full cursor-crosshair overflow-hidden rounded-md border border-border bg-muted/30"
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setF({ ...f, x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) }); }}>
            {s.sensores.filter((x) => x.id !== editId).map((x) => <span key={x.id} className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground/50" style={{ left: `${x.x}%`, top: `${x.y}%` }} />)}
            <span className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary" style={{ left: `${f.x}%`, top: `${f.y}%` }} />
          </div>
          <div className="mt-1 font-mono text-xs text-muted-foreground">x {f.x}% · y {f.y}%</div>
        </div>
      </form>
      <div className="panel overflow-x-auto">
        <table className="table-x"><thead><tr><th>ID</th><th>Tipo</th><th>Área</th><th>Referência</th><th>Instalação</th><th>Responsável</th><th>Status</th><th>Bateria</th><th>Última leitura</th><th></th></tr></thead>
          <tbody>{s.sensores.map((x) => (
            <tr key={x.id}><td className="font-mono font-semibold">{x.id}</td><td>{x.tipo}</td><td>{x.area}</td><td className="text-xs">{x.referencia || "-"}</td><td className="text-xs">{x.instalacao ? new Date(x.instalacao + "T00:00").toLocaleDateString("pt-BR") : "-"}</td><td className="text-xs">{x.responsavel || "-"}</td><td>{x.online ? <span className="tag-ok">online</span> : <span className="tag-bad">offline</span>}</td>
              <td><span className={`inline-flex items-center gap-1 ${x.bateria < 30 ? "text-destructive" : ""}`}><Battery className="h-4 w-4" />{x.bateria}%</span></td><td>{fmt(x.ultimaLeitura)}</td>
              <td className="whitespace-nowrap"><button className="btn-ghost px-2 py-1" title="Editar" onClick={() => editar(x)}><Pencil className="h-4 w-4" /></button> <button className="btn-ghost px-2 py-1" title="Manutenção" onClick={() => actions.manutencao(x.id)}><Wrench className="h-4 w-4" /></button> <button className="btn-ghost px-2 py-1" title="Remover" onClick={() => { try { actions.removerSensor(x.id); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível remover o ponto."); } }}><Trash2 className="h-4 w-4" /></button></td></tr>
          ))}</tbody></table>
      </div>
    </div>
  );
}

/* ---------------- REGRAS ---------------- */
export function Regras() {
  const s = useStore((x) => x);
  if (!can("regras", s)) return <Denied />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {s.regras.map((r) => (
        <div key={r.id} className="panel space-y-3 p-5">
          <div className="flex items-center justify-between"><div className="font-semibold">{r.tipo}</div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.ativa} onChange={(e) => actions.salvarRegra({ ...r, ativa: e.target.checked })} /> ativa</label></div>
          <div><label className="label">{r.tipo === "Ambiental (T/UR)" ? "Alertar quando umidade ≥ (%)" : "Alertar quando contagem ≥"}</label>
            <input type="number" min={1} className="field" value={r.limiar} onChange={(e) => actions.salvarRegra({ ...r, limiar: Math.max(1, +e.target.value) })} /></div>
          <div><label className="label">Severidade gerada</label>
            <select className="field" value={r.severidade} onChange={(e) => actions.salvarRegra({ ...r, severidade: e.target.value as Severidade })}><option value="baixa">Baixa (SLA 72h)</option><option value="media">Média (SLA 24h)</option><option value="alta">Alta (SLA 12h)</option><option value="critica">Crítica (SLA 4h)</option></select></div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- RELATÓRIOS ---------------- */
export function Relatorios({ go }: { go: Go }) {
  const s = useStore((x) => x);
  const [area, setArea] = useState("Todas");
  const [dias, setDias] = useState(30);
  const rows = useMemo(() => s.ocorrencias.filter((o) => (area === "Todas" || o.area === area) && o.criadaEm > Date.now() - dias * 86400_000).map((o) => ({
    ID: o.id, Data: fmt(o.criadaEm), Area: o.area, Praga: o.praga, Severidade: o.severidade, Status: statusLbl[o.status], Responsavel: o.responsavel, SLA: slaStatus(o).status, Acoes: o.acoes.map((a) => a.texto).join(" | "), Evidencias: o.evidencias.length, Origem: o.alertaId ?? o.inspecaoId ?? "Manual", Ponto: o.sensorId ?? "—", Inspecoes: s.inspecoes.filter(i => i.ocorrenciaId === o.id).map(i => `${i.id}: ${i.conforme ? "Conforme" : "Não conforme"}`).join(" | "),
  })), [s.ocorrencias, s.inspecoes, area, dias]);
  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-end gap-3 p-4 print:hidden">
        <div><label className="label">Área</label><select className="field" value={area} onChange={(e) => setArea(e.target.value)}><option>Todas</option>{s.areas.map((a) => <option key={a}>{a}</option>)}</select></div>
        <div><label className="label">Período</label><select className="field" value={dias} onChange={(e) => setDias(+e.target.value)}><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option><option value={365}>12 meses</option></select></div>
        <button className="btn-ghost" onClick={() => download("ocorrencias.csv", toCSV(rows))}><Download className="h-4 w-4" /> Exportar CSV</button>
        <button className="btn-ghost" onClick={() => download("inspecoes.csv", toCSV(s.inspecoes.map(({ img: _i, ...r }) => ({ ...r, ts: fmt(r.ts) }))))}><Download className="h-4 w-4" /> Inspeções CSV</button>
        <button className="btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Relatório de auditoria (PDF)</button>
      </div>
      <div className="panel p-5">
        <div className="mb-3"><div className="text-lg font-semibold">Relatório de controle de pragas — {s.unidade}</div><div className="text-xs text-muted-foreground">Gerado em {new Date().toLocaleString("pt-BR")} por {currentUser(s).nome} · {area} · últimos {dias} dias</div></div>
        <div className="overflow-x-auto"><table className="table-x"><thead><tr>{["ID", "Data", "Área", "Praga", "Sev.", "Status", "Responsável", "SLA", "Ações", "Origem", "Ponto", "Inspeções"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.ID}><td className="font-mono"><Button variant="link" size="sm" onClick={() => go("ocorrencias", r.ID)}>{r.ID}</Button></td><td>{r.Data}</td><td>{r.Area}</td><td>{r.Praga}</td><td>{r.Severidade}</td><td>{r.Status}</td><td>{r.Responsavel}</td><td>{r.SLA}</td><td className="text-xs">{r.Acoes || "-"}</td><td>{r.Origem}</td><td>{r.Ponto}</td><td>{r.Inspecoes || "—"}</td></tr>)}</tbody></table></div>
        {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Sem ocorrências no filtro selecionado.</p>}
      </div>
    </div>
  );
}

/* ---------------- AUDITORIA + USUÁRIOS ---------------- */
export function Auditoria() {
  const log = useStore((x) => x.auditoria);
  return (
    <div className="panel overflow-x-auto">
      <table className="table-x"><thead><tr><th>Data/hora</th><th>Usuário</th><th>Operação</th></tr></thead>
        <tbody>{log.slice(0, 200).map((a, i) => <tr key={i}><td className="whitespace-nowrap font-mono text-xs">{new Date(a.ts).toLocaleString("pt-BR")}</td><td>{a.usuario}</td><td>{a.acao}</td></tr>)}</tbody></table>
    </div>
  );
}

export function Usuarios() {
  const s = useStore((x) => x);
  const [nome, setNome] = useState(""); const [perfil, setPerfil] = useState<Perfil>("Operador");
  if (!can("usuarios", s)) return <Denied />;
  const perfis: Perfil[] = ["Administrador", "Gestor", "Operador", "Técnico"];
  return (
    <div className="space-y-4">
      <form className="panel flex flex-wrap items-end gap-3 p-4" onSubmit={(e) => { e.preventDefault(); actions.novoUsuario(nome, perfil); setNome(""); }}>
        <div className="flex-1"><label className="label">Nome</label><input required className="field" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div><label className="label">Perfil</label><select className="field" value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>{perfis.map((p) => <option key={p}>{p}</option>)}</select></div>
        <button className="btn-primary"><Plus className="h-4 w-4" /> Adicionar</button>
      </form>
      <div className="panel overflow-x-auto"><table className="table-x"><thead><tr><th>Nome</th><th>Unidade</th><th>Perfil</th></tr></thead>
        <tbody>{s.usuarios.map((u) => <tr key={u.id}><td>{u.nome}</td><td>{u.unidade}</td><td><select className="field max-w-48" value={u.perfil} onChange={(e) => actions.setPerfil(u.id, e.target.value as Perfil)}>{perfis.map((p) => <option key={p}>{p}</option>)}</select></td></tr>)}</tbody></table></div>
    </div>
  );
}
