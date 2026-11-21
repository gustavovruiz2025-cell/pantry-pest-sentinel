<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Operational sample data remains local and simulated; Cloud Auth owns real accounts, profiles and separately protected roles, because demo records must not be represented as production data.
- All internal content routes live under the authenticated gate, and a default-deny permission matrix controls demo tools/actions; privileged account operations validate the caller’s role server-side before using the admin client.
- Availability simulation uses a browser-safe calculation module and a dedicated content route; why: deterministic scenarios can be tested without representing simulated records as production monitoring.
- Performance simulation uses deterministic browser-safe scenario data in a dedicated route, separate from operational state; why: hypothetical network and concurrent-user results must not be presented as real load tests.
- Scalability checks use isolated fixtures and the same pure IoT cycle as the operational simulator; why: exercise actual demo processing without mutating user records or claiming broker/production capacity.
- Operational relationships use explicit alert/inspection/occurrence IDs and contextual selection in the existing workspace; why: preserve traceability and avoid duplicate cases without turning local simulation into production integration.
