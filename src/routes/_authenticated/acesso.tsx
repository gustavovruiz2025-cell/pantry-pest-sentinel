import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, KeyRound, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkIam } from "@/lib/compliance";
import { useLocal } from "@/lib/use-local";

export const Route = createFileRoute("/_authenticated/acesso")({
  head: () => ({ meta: [
    { title: "RNF06 — Logins e permissões | PestGuard IoT" },
    { name: "description", content: "Demonstração de criação de logins OIDC, perfis de acesso RBAC e MFA no PestGuard IoT." },
    { property: "og:title", content: "PestGuard IoT — RNF06 Logins e permissões" },
    { property: "og:description", content: "Crie logins de demonstração com perfil de acesso e MFA." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Acesso,
});

const PERFIS = ["Administrador", "Gestor", "Operador", "Técnico"] as const;
type Login = { id: string; nome: string; email: string; perfil: string; mfa: boolean; criado: string };
const SEED: Login[] = [
  { id: "u1", nome: "Ana Ribeiro", email: "ana@empresa.com.br", perfil: "Gestor", mfa: true, criado: "2026-11-01" },
  { id: "u2", nome: "Admin TI", email: "ti@empresa.com.br", perfil: "Administrador", mfa: true, criado: "2026-11-01" },
];

function Acesso() {
  const [logins, setLogins] = useLocal<Login[]>("pestguard-rnf06", SEED);
  const [mfaObrig, setMfaObrig] = useLocal("pestguard-rnf06-mfa", true);
  const [f, setF] = useState({ nome: "", email: "", perfil: "Operador" });
  const [erro, setErro] = useState("");
  const todosMfa = logins.every((l) => l.mfa);
  const ok = checkIam({ protocol: "OIDC", rbac: true, mfa: mfaObrig && todosMfa });

  const criar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) return setErro("Informe nome e e-mail válido.");
    if (logins.some((l) => l.email === f.email)) return setErro("Já existe login com este e-mail.");
    setErro("");
    setLogins([...logins, { id: crypto.randomUUID(), ...f, mfa: mfaObrig, criado: new Date().toISOString().slice(0, 10) }]);
    setF({ nome: "", email: "", perfil: "Operador" });
  };

  return <main className="mx-auto min-h-screen max-w-6xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/painel"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><KeyRound className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF06 · IAM</span></div>
        <h1 className="mt-2 text-2xl font-semibold">Logins e permissões</h1>
        <p className="text-sm text-muted-foreground">Meta: OIDC/OAuth2 + RBAC + MFA</p></div>
      <span className={ok ? "tag-ok" : "tag-bad"}>{ok ? "Atende (simulado)" : "Não atende"}</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">DEMONSTRAÇÃO: os logins ficam salvos apenas neste aparelho; não há provedor OIDC real.</p>

    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <form onSubmit={criar} className="panel space-y-3 p-5">
          <h2 className="font-semibold">Criar login</h2>
          <input className="w-full rounded border bg-background px-3 py-2 text-sm" placeholder="Nome" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          <input className="w-full rounded border bg-background px-3 py-2 text-sm" placeholder="E-mail corporativo" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <select className="w-full rounded border bg-background px-3 py-2 text-sm" value={f.perfil} onChange={(e) => setF({ ...f, perfil: e.target.value })}>
            {PERFIS.map((p) => <option key={p}>{p}</option>)}</select>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          <Button type="submit" className="w-full"><UserPlus /> Criar login</Button>
        </form>
        <div className="panel space-y-2 p-5 text-sm">
          <h2 className="font-semibold">Política de acesso</h2>
          <p>Login: OIDC (OAuth2) · "Entrar com conta corporativa".</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={mfaObrig} onChange={(e) => setMfaObrig(e.target.checked)} /> MFA obrigatório (código de 6 dígitos)</label>
          {!mfaObrig && <p className="text-destructive">Sem MFA obrigatório o requisito deixa de ser atendido.</p>}
          {mfaObrig && !todosMfa && <p className="text-destructive">Há logins sem MFA ativado.</p>}
        </div>
      </div>
      <div className="panel overflow-x-auto p-5">
        <h2 className="mb-3 font-semibold">Logins cadastrados ({logins.length})</h2>
        <table className="table-x"><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>MFA</th><th></th></tr></thead>
          <tbody>{logins.map((l) => <tr key={l.id}>
            <td>{l.nome}</td><td className="break-all">{l.email}</td>
            <td><select aria-label={`Perfil de ${l.nome}`} className="rounded border bg-background px-1 py-0.5" value={l.perfil} onChange={(e) => setLogins(logins.map((x) => x.id === l.id ? { ...x, perfil: e.target.value } : x))}>{PERFIS.map((p) => <option key={p}>{p}</option>)}</select></td>
            <td><input type="checkbox" aria-label={`MFA de ${l.nome}`} checked={l.mfa} onChange={(e) => setLogins(logins.map((x) => x.id === l.id ? { ...x, mfa: e.target.checked } : x))} /></td>
            <td><button aria-label={`Excluir ${l.nome}`} onClick={() => setLogins(logins.filter((x) => x.id !== l.id))}><Trash2 className="h-4 w-4" /></button></td>
          </tr>)}</tbody></table>
        <h3 className="mt-6 font-semibold">Permissões por perfil</h3>
        <ul className="mt-2 list-disc pl-5 text-sm">
          <li><b>Administrador:</b> tudo, inclusive regras, usuários e unidades.</li>
          <li><b>Gestor:</b> dispositivos, atribuir e concluir ocorrências.</li>
          <li><b>Técnico:</b> concluir ocorrências e registrar inspeções.</li>
          <li><b>Operador:</b> visualizar e registrar inspeções.</li>
        </ul>
      </div>
    </div>
  </main>;
}
