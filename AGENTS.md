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

## Project architecture

- Keep Iridium as a single scrolling product page at `/`; its compact section navigation is intentionally anchor-based.
- Keep the interactive hero background dependency-free with Canvas and reduced-motion support for a lightweight first load.
- Keep the original procedural character in a lazy-loaded, client-only React Three Fiber scene, portal its fixed journey layer to the document body to avoid page overflow clipping, and keep scroll-driven motion in refs so frame updates stay render-free and SSR-safe.
