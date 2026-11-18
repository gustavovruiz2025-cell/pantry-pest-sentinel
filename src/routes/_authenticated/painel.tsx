import { createFileRoute } from "@tanstack/react-router";
import { PestApp } from "@/components/pest/app";
import { accountsOptions } from "@/components/account-management";
import { identity } from "@/lib/accounts.functions";
export const Route = createFileRoute("/_authenticated/painel")({
  loader: async ({ context }) => { const user = await identity(); if (user.role === "admin") await context.queryClient.ensureQueryData(accountsOptions); },
  head: () => ({ meta: [
    { title: "Painel de monitoramento | PestGuard IoT" },
    { name: "description", content: "Sensores, alertas e inspeções de controle de pragas com acesso por cargo." },
    { property: "og:title", content: "Painel | PestGuard IoT" },
    { property: "og:description", content: "Monitoramento de pragas com acesso autorizado." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: PestApp,
});