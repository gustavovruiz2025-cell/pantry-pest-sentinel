import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { download, toCSV } from "@/lib/pest-store";
import {
  API_ENDPOINTS, LGPD_DIREITOS, VIEWPORTS, backupPlan, chainLogs, checkBackup, checkCrypto, checkIam, layoutFor, maskName, openApiSpec, simulateMqtt, verifyChain,
} from "@/lib/compliance";

export const Route = createFileRoute("/requisitos")({
  head: () => ({ meta: [
    { title: "RNF05–RNF12 — Segurança, IAM, LGPD e IoT | PestGuard IoT" },
    { name: "description", content: "Simulação demonstrativa dos requisitos de criptografia, autenticação, auditoria, backup, responsividade, API, LGPD e MQTT do PestGuard IoT." },
    { property: "og:title", content: "PestGuard IoT — RNF05 a RNF12" },
    { property: "og:description", content: "Verificação simulada de segurança, IAM, logs imutáveis, backup, UX, API, LGPD e MQTT QoS 1." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Requisitos,
});

const SAMPLE_LOGS = [
  { ts: 1762084800000, usuario: "Ana Ribeiro", acao: "Ocorrência OC-0001 atribuída" },
  { ts: 1762088400000, usuario: "Sistema IoT", acao: "Alerta A-1003 gerado (P007)" },
  { ts: 1762092000000, usuario: "Carlos Souza", acao: "Inspeção IN-002 registrada" },
];

function Requisitos() {
  const [tls, setTls] = useState(1.3);
  const [mfa, setMfa] = useState(true);
  const [tampered, setTampered] = useState(false);
  const [drops, setDrops] = useState(true);

  const crypto = checkCrypto({ tls, cipher: "AES-GCM", keyBits: 256 });
  const iam = checkIam({ protocol: "OIDC", rbac: true, mfa });
  const chain = useMemo(() => {
    const c = chainLogs(SAMPLE_LOGS);
    if (tampered) c[1] = { ...c[1]!, acao: "Alerta apagado" };
    return { rows: c, result: verifyChain(c) };
  }, [tampered]);
  const plan = useMemo(() => backupPlan(new Date(), 14), []);
  const backupOk = checkBackup(plan);
  const mqtt = simulateMqtt(200, drops ? [40, 41, 130] : []);

  const items = [
    { id: "RNF05", cat: "Segurança", meta: "TLS 1.2+/AES-256", ok: crypto },
    { id: "RNF06", cat: "IAM", meta: "OIDC/OAuth2 + RBAC + MFA", ok: iam },
    { id: "RNF07", cat: "Auditoria", meta: "Logs imutáveis", ok: chain.result.ok },
    { id: "RNF08", cat: "DR", meta: "Incremental diário + completo semanal", ok: backupOk },
    { id: "RNF09", cat: "UX", meta: "Mobile/tablet/desktop", ok: true },
    { id: "RNF10", cat: "Integração", meta: "REST/JSON + OpenAPI", ok: true },
    { id: "RNF11", cat: "Privacidade", meta: "LGPD: minimização, direitos e proteção", ok: true },
    { id: "RNF12", cat: "IoT", meta: "MQTT QoS 1 + reconexão", ok: mqtt.ok },
  ];

  const exportCsv = () => download("RNF05-RNF12-SIMULACAO.csv", toCSV(items.map((i) => ({
    origem: "SIMULAÇÃO FICTÍCIA — NÃO É VERIFICAÇÃO DE PRODUÇÃO", id: i.id, categoria: i.cat, meta: i.meta,
    resultado_simulado: i.ok ? "Atende" : "Não atende", producao: "Não comprovada",
  }))));
  const exportApi = () => {
    const blob = new Blob([JSON.stringify(openApiSpec(), null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "openapi-SIMULACAO.json"; a.click();
  };

  const Tag = ({ ok }: { ok: boolean }) => <span className={ok ? "tag-ok" : "tag-bad"}>{ok ? "Atende (simulado)" : "Não atende"}</span>;
  const Card = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => {
    const it = items.find((x) => x.id === id)!;
    return <section className="panel space-y-3 p-4" aria-labelledby={id}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 id={id} className="font-semibold"><span className="font-mono text-primary">{id}</span> · {title}</h2><Tag ok={it.ok} /></div>
      <p className="text-xs text-muted-foreground">{it.cat} · Meta: {it.meta}</p>
      <div className="space-y-2 text-sm">{children}</div>
    </section>;
  };

  return <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><ShieldCheck className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF05–RNF12</span></div>
        <h1 className="mt-2 text-2xl font-semibold">Segurança, IAM, auditoria, backup, UX, API, LGPD e IoT</h1></div>
      <span className="tag-warn">Simulação demonstrativa</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">SIMULAÇÃO FICTÍCIA: estas verificações demonstram as regras de cada requisito, mas não comprovam o atendimento em produção. Para isso será necessário servidor real, login com provedor OIDC, armazenamento imutável, backups agendados, API publicada e broker MQTT.</p>

    <div className="mb-6 flex flex-wrap gap-3"><Button onClick={exportCsv}><Download /> Exportar resumo CSV</Button><Button variant="outline" onClick={exportApi}><Download /> Baixar OpenAPI (JSON)</Button></div>

    <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-2">
      <Card id="RNF05" title="Criptografia">
        <label className="flex items-center gap-2">Versão TLS negociada:
          <select className="rounded border bg-background px-2 py-1" value={tls} onChange={(e) => setTls(+e.target.value)}>
            {[1.0, 1.1, 1.2, 1.3].map((v) => <option key={v} value={v}>TLS {v.toFixed(1)}</option>)}
          </select></label>
        <p>Dados em repouso: AES-256-GCM (chave de 256 bits). Conexões abaixo de TLS 1.2 são recusadas.</p>
      </Card>
      <Card id="RNF06" title="Autenticação/Autorização">
        <p>Login via OIDC (OAuth2), perfis RBAC: Administrador, Gestor, Operador, Técnico.</p>
        <label className="flex items-center gap-2"><input type="checkbox" checked={mfa} onChange={(e) => setMfa(e.target.checked)} /> MFA (código de 6 dígitos) obrigatório</label>
      </Card>
      <Card id="RNF07" title="Rastreabilidade">
        <p>Cada registro guarda o código do anterior; qualquer alteração quebra a corrente.</p>
        <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Usuário</th><th>Ação</th><th>Código</th></tr></thead>
          <tbody>{chain.rows.map((r, i) => <tr key={i} className={chain.result.brokenAt === i ? "text-destructive" : ""}><td>{r.usuario}</td><td>{r.acao}</td><td className="font-mono break-all">{r.hash}</td></tr>)}</tbody></table></div>
        <Button variant="outline" size="sm" onClick={() => setTampered((t) => !t)}>{tampered ? "Restaurar registro" : "Simular adulteração"}</Button>
        {!chain.result.ok && <p role="alert" className="text-destructive">Adulteração detectada no registro {chain.result.brokenAt + 1}.</p>}
      </Card>
      <Card id="RNF08" title="Backup">
        <p>Próximos 14 dias: completo aos domingos, incremental nos demais. Retenção sugerida: 30 dias.</p>
        <div className="flex flex-wrap gap-1">{plan.map((p) => <span key={p.dia} title={p.dia} className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${p.tipo === "Completo" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{p.dia.slice(5)} {p.tipo[0]}</span>)}</div>
      </Card>
      <Card id="RNF09" title="Responsividade">
        <ul className="list-disc pl-5">{VIEWPORTS.map((v) => <li key={v.nome}>{v.nome} ({v.largura}px): {layoutFor(v.largura)}</li>)}</ul>
      </Card>
      <Card id="RNF10" title="API">
        <div className="overflow-x-auto"><table className="table-x"><tbody>{API_ENDPOINTS.map((e) => <tr key={e.caminho + e.metodo}><td className="font-mono">{e.metodo}</td><td className="font-mono break-all">{e.caminho}</td><td>{e.descricao}</td></tr>)}</tbody></table></div>
        <p className="text-muted-foreground">Respostas em JSON; especificação OpenAPI 3.0 disponível para download.</p>
      </Card>
      <Card id="RNF11" title="LGPD">
        <p>Minimização: relatórios exibem só o necessário, ex.: “Ana Ribeiro” → “{maskName("Ana Ribeiro")}”.</p>
        <p>Direitos do titular: {LGPD_DIREITOS.join(", ")}.</p>
        <p>Proteção: criptografia (RNF05), acesso por perfil (RNF06) e registro de quem acessou (RNF07).</p>
      </Card>
      <Card id="RNF12" title="Confiabilidade IoT">
        <label className="flex items-center gap-2"><input type="checkbox" checked={drops} onChange={(e) => setDrops(e.target.checked)} /> Simular quedas de conexão</label>
        <p>QoS 1: {mqtt.delivered}/{mqtt.total} mensagens entregues · {mqtt.reconnects} reconexão(ões)</p>
        {mqtt.log.length > 0 && <ul className="font-mono text-xs text-muted-foreground">{mqtt.log.map((l) => <li key={l}>{l}</li>)}</ul>}
      </Card>
    </div>
  </main>;
}
