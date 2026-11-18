import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, ArrowRight, LockKeyhole } from "lucide-react";
import artwork from "@/assets/pestguard-identidade.jpeg.asset.json";
export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Entrar | PestGuard IoT" }, { name: "description", content: "Acesso de Operador, Administrador TI, Técnico e Gestor ao PestGuard IoT." },
    { property: "og:title", content: "Entrar | PestGuard IoT" }, { property: "og:description", content: "Acesso seguro ao monitoramento de pragas." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Auth,
});
function Auth() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login"); const [nome, setNome] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/reset-password" });
        if (result.error) throw result.error;
        setError("Se houver uma conta com esse email, você receberá o link para redefinir a senha.");
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({ email, password, options: { data: { nome }, emailRedirectTo: window.location.origin } });
        if (result.error) throw result.error;
        setError("Confira seu email para confirmar a conta. Seu acesso inicial será Operador.");
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) { setError("Email ou senha inválidos, ou conta ainda não confirmada."); return; }
        setPassword(""); await navigate({ to: "/painel" });
      }
    } catch { setError("Não foi possível concluir. Verifique seus dados e tente novamente."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-ink text-ink-foreground">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5"><Link to="/" className="font-semibold">PestGuard IoT</Link><LockKeyhole className="h-5 w-5 text-accent" /></header>
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-12 pt-8 lg:grid-cols-[1.2fr_1fr]">
      <img src={artwork.url} alt="PestGuard IoT — CD São Paulo" className="w-full object-contain" />
      <form onSubmit={submit} className="rounded-lg bg-card p-6 text-card-foreground sm:p-8">
        <p className="font-mono text-xs text-muted-foreground">CD SÃO PAULO</p>
        <h1 className="mt-2 text-2xl font-semibold">{mode === "login" ? "Acesse sua conta" : mode === "signup" ? "Criar conta" : "Recuperar senha"}</h1>
        <div className="mt-6 space-y-4">
          {mode === "signup" && <label className="block text-sm">Nome<input required maxLength={120} className="field mt-2" value={nome} onChange={e => setNome(e.target.value)} /></label>}
          <label className="block text-sm">Email<input required type="email" autoComplete="username" className="field mt-2" value={email} onChange={e => setEmail(e.target.value)} /></label>
          {mode !== "forgot" && <label className="block text-sm">Senha<span className="relative mt-2 block"><input required type={show ? "text" : "password"} minLength={mode === "signup" ? 8 : undefined} maxLength={128} autoComplete={mode === "signup" ? "new-password" : "current-password"} className="field pr-12" value={password} onChange={e => setPassword(e.target.value)} /><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-0" aria-label={show ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</Button></span></label>}
          {error && <p role="status" className="text-sm">{error}</p>}
          <Button disabled={busy} className="w-full">{busy ? "Aguarde…" : mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar link"}<ArrowRight /></Button>
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-2"><Button type="button" variant="link" className="px-0" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>{mode === "login" ? "Criar conta de Operador" : "Voltar ao login"}</Button>{mode === "login" && <Button type="button" variant="link" className="px-0" onClick={() => { setMode("forgot"); setError(""); }}>Esqueci a senha</Button>}</div>
        <p className="mt-6 border-t pt-4 text-xs text-muted-foreground">Operador · Administrador TI · Técnico · Gestor</p>
      </form>
    </div>
  </main>;
}