import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState, Suspense } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import {
  Bell, Bug, ClipboardCheck, Cpu, FileText, LayoutDashboard, Map, Menu, ScrollText, SlidersHorizontal, Users, Wifi, WifiOff, X, Play, Pause, RotateCcw,
} from "lucide-react";
import { actions, currentUser, getState, loadState, tick, useStore, can } from "@/lib/pest-store";
import { Alertas, Auditoria, Dashboard, Dispositivos, Inspecoes, Mapa, Ocorrencias, Regras, Relatorios } from "@/components/pest/views";
import { Unidades } from "@/components/pest/unidades";
import { Building2 } from "lucide-react";
import { Activity, Gauge, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

import { supabase } from "@/integrations/supabase/client";
import { AccountManagement } from "@/components/account-management";
import { LogOut } from "lucide-react";
const NAV = [
  { id: "dashboard", label: "Painel", icon: LayoutDashboard },
  { id: "mapa", label: "Planta da unidade", icon: Map },
  { id: "alertas", label: "Alertas", icon: Bell },
  { id: "ocorrencias", label: "Ocorrências / OS", icon: Bug },
  { id: "inspecoes", label: "Inspeções", icon: ClipboardCheck },
  { id: "dispositivos", label: "Dispositivos IoT", icon: Cpu },
  { id: "regras", label: "Regras de alerta", icon: SlidersHorizontal },
  { id: "relatorios", label: "Relatórios", icon: FileText },
  { id: "auditoria", label: "Trilha de auditoria", icon: ScrollText },
  { id: "usuarios", label: "Usuários e perfis", icon: Users },
  { id: "unidades", label: "Unidades e áreas", icon: Building2 },
];

export function PestApp() {
  const navigate = useNavigate();
  const router = useRouter();
  const { queryClient } = router.options.context;
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("dashboard");
  const [contextId, setContextId] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const s = useStore((x) => x);

  useEffect(() => { loadState(); setReady(true); }, []);
  useEffect(() => {
    const t = setInterval(() => tick((a, sn) => {
      if (a.severidade === "critica" || a.severidade === "alta") toast.error(`${a.msg}`, { description: `${sn.nome} · ${sn.area}` });
    }), 3500);
    const off = () => !getOffline() && actions.toggleOffline();
    const on = () => getOffline() && actions.toggleOffline();
    window.addEventListener("offline", off); window.addEventListener("online", on);
    return () => { clearInterval(t); window.removeEventListener("offline", off); window.removeEventListener("online", on); };
  }, []);

  if (!ready) return <div className="flex min-h-screen items-center justify-center font-mono text-sm text-muted-foreground">Conectando aos sensores…</div>;

  const novos = s.alertas.filter((a) => a.status === "novo").length;
  const pend = s.inspecoes.filter((i) => !i.sincronizada).length;
  const go = (v: string, id?: string) => { if (!can(v)) return; setContextId(id); setView(v); setOpen(false); window.scrollTo(0, 0); };
  const current = NAV.find((n) => n.id === view) ?? NAV[0];
  const u = currentUser(s);

  return (
    <><Toaster richColors position="top-right" />
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-ink p-4 text-ink-foreground transition-transform lg:static lg:w-auto lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"} print:hidden`}>
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-accent-foreground"><Bug className="h-5 w-5" /></div>
            <div><div className="font-semibold leading-tight">PestGuard IoT</div><div className="font-mono text-[10px] uppercase tracking-widest opacity-60">{s.unidade}</div></div></div>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="h-5 w-5" /></button>
        </div>
        <nav className="space-y-1">
          {NAV.filter(n => can(n.id)).map((n) => (
            <button key={n.id} onClick={() => go(n.id)} className={`nav-item ${view === n.id ? "nav-item-active" : ""}`}>
              <n.icon className="h-4 w-4" /><span className="flex-1 text-left">{n.label}</span>
              {n.id === "alertas" && novos > 0 && <span className="rounded bg-destructive px-1.5 font-mono text-[10px] text-destructive-foreground">{novos}</span>}
              {n.id === "inspecoes" && pend > 0 && <span className="rounded bg-warning px-1.5 font-mono text-[10px] text-accent-foreground">{pend}</span>}
            </button>
          ))}
          {can("disponibilidade") && <Button variant="ghost" asChild className="nav-item justify-start font-normal"><Link to="/disponibilidade"><Activity className="h-4 w-4" />Disponibilidade · RNF01</Link></Button>}
          {can("performance") && <Button variant="ghost" asChild className="nav-item justify-start font-normal"><Link to="/performance"><Gauge className="h-4 w-4" />Performance · RNF02</Link></Button>}
          {can("escalabilidade") && <Button variant="ghost" asChild className="nav-item justify-start font-normal"><Link to="/escalabilidade"><TrendingUp className="h-4 w-4" />Escalabilidade · RNF04</Link></Button>}
          {can("acesso") && <Button variant="ghost" asChild className="nav-item justify-start font-normal"><Link to="/acesso"><ShieldCheck className="h-4 w-4" />Logins e permissões · RNF06</Link></Button>}
          {can("logs-imutaveis") && <Button variant="ghost" asChild className="nav-item justify-start font-normal"><Link to="/logs-imutaveis"><ShieldCheck className="h-4 w-4" />Logs imutáveis · RNF07</Link></Button>}
          {can("api-rest") && <Button variant="ghost" asChild className="nav-item justify-start font-normal"><Link to="/api-rest"><ShieldCheck className="h-4 w-4" />API · RNF10</Link></Button>}
        </nav>
        {can("simulador") && <div className="mt-6 space-y-2 border-t border-ink-foreground/15 pt-4 text-xs">
          <div className="font-mono uppercase tracking-widest opacity-60">Simulador IoT</div>
          <div className="flex gap-2">
            <button className="nav-item justify-center border border-ink-foreground/20" onClick={actions.toggleSim}>{s.simulando ? <><Pause className="h-3 w-3" /> Pausar</> : <><Play className="h-3 w-3" /> Iniciar</>}</button>
            <button className="nav-item w-auto border border-ink-foreground/20" title="Restaurar dados de demonstração" onClick={() => { actions.reset(); toast("Dados restaurados"); }}><RotateCcw className="h-3 w-3" /></button>
          </div>
        </div>}
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} />}

      <main className="min-w-0">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:px-8 print:hidden">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="h-5 w-5" /></button>
          <h1 className="text-lg font-semibold md:text-xl">{current?.label ?? "Painel"}</h1>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={actions.toggleOffline} className={s.offline ? "tag-bad py-1.5" : "tag-ok py-1.5"} title="Alternar modo offline">
              {s.offline ? <><WifiOff className="h-3 w-3" /> offline</> : <><Wifi className="h-3 w-3" /> online</>}
            </button>
            <span className="text-xs">{u.nome} · {u.perfil === "Administrador" ? "Administrador TI" : u.perfil}</span>
            <Button variant="ghost" size="icon" title="Sair" aria-label="Sair" onClick={async () => { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }}><LogOut /></Button>
          </div>
        </header>
        <div className="p-4 md:p-8">
          {view === "dashboard" && <Dashboard go={go} />}
          {view === "mapa" && <Mapa initialId={contextId} go={go} />}
          {view === "alertas" && <Alertas initialId={contextId} go={go} />}
          {view === "ocorrencias" && <Ocorrencias initialId={contextId} go={go} />}
          {view === "inspecoes" && <Inspecoes initialId={contextId} go={go} />}
          {view === "dispositivos" && <Dispositivos />}
          {view === "regras" && <Regras />}
          {view === "relatorios" && <Relatorios go={go} />}
          {view === "auditoria" && <Auditoria />}
          {view === "usuarios" && can("usuarios") && <Suspense fallback={<p>Carregando usuários…</p>}><AccountManagement /></Suspense>}
          {view === "unidades" && <Unidades />}
          <p className="mt-8 text-xs text-muted-foreground print:hidden">Perfil atual: {u.perfil}. Dados operacionais demonstrativos salvos neste aparelho. Login e cargos verificados pelo Lovable Cloud.</p>
        </div>
      </main>
    </div></>
  );
}

function getOffline() { return getState().offline; }
