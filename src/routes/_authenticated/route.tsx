import { createFileRoute, Outlet, redirect, useLocation, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { identity } from "@/lib/accounts.functions";
import { hasPermission } from "@/lib/rbac";
import { bindIdentity } from "@/lib/pest-store";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
  },
  loader: async ({ location }) => {
    const user = await identity();
    bindIdentity(user);
    const section = location.pathname.slice(1);
    return { user, allowed: section === "painel" || hasPermission(user.role, section) };
  },
  component: Authenticated,
});
function Authenticated() {
  const { user } = Route.useLoaderData();
  const pathname = useLocation({ select: location => location.pathname });
  const section = pathname.slice(1);
  const allowed = section === "painel" || hasPermission(user.role, section);
  return allowed ? <Outlet /> : <main className="mx-auto max-w-xl p-8"><h1 className="text-2xl font-semibold">Acesso restrito</h1><p className="mt-3">Seu cargo não permite acessar esta página.</p><Button asChild className="mt-5"><Link to="/painel">Voltar ao painel</Link></Button></main>;
}