import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/reset-password")({ head: () => ({ meta: [
  { title: "Redefinir senha | PestGuard IoT" }, { name: "description", content: "Defina uma nova senha de acesso ao PestGuard IoT." },
  { property: "og:title", content: "Redefinir senha | PestGuard IoT" }, { property: "og:description", content: "Recuperação segura da sua conta." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: ResetPassword });
function ResetPassword() {
  const [valid, setValid] = useState(false); const [password, setPassword] = useState(""); const [message, setMessage] = useState("");
  useEffect(() => { setValid(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery"); }, []);
  return <main className="mx-auto max-w-md p-8"><h1 className="text-2xl font-semibold">Redefinir senha</h1>{valid ? <form className="mt-6 space-y-4" onSubmit={async e => { e.preventDefault(); const { error } = await supabase.auth.updateUser({ password }); setMessage(error ? "Não foi possível alterar a senha." : "Senha atualizada."); setPassword(""); }}><label className="block">Nova senha<input required type="password" minLength={8} autoComplete="new-password" className="field mt-2" value={password} onChange={e => setPassword(e.target.value)} /></label><Button>Salvar senha</Button></form> : <p className="mt-4">Abra esta página pelo link de recuperação enviado ao seu email.</p>}{message && <p role="status">{message}</p>}<Button asChild variant="link"><Link to="/auth">Voltar ao login</Link></Button></main>;
}