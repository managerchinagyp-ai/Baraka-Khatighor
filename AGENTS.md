<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All editable site content (text, phone number, products, prices, images, form endpoint) lives in `src/config/site.ts`; components read from it and never hard-code copy. Why: the owner is a non-programmer who edits one file.
- Order rules (Bangladeshi mobile check, sending the order to the form endpoint, WhatsApp chat link) live in `src/lib/order.ts` with tests in `src/test/order.test.ts`. Why: keeps the form component presentational.
- The owner's Google Sheet script is kept in `docs/google-sheet-apps-script.gs`; the fields it reads must match `orderSheetFields` in `src/lib/order.ts`, and any change means the owner must paste and redeploy it. Why: the script runs in the owner's Google account, not in this app.
- The logo is one image, `BRAND.logoImage`, rendered only through `LogoMark` in `src/components/site/Logo.tsx`; the favicon is `public/favicon.png` made from the same image. Why: one place to swap the logo.
- A product with variants lists them in `types` on its `PRODUCTS` entry; the order selection is keyed product id -> type name ("" when the product has no types). Why: the owner adds a type by adding one line.
- Outbound page links go through `fullUrl` in `src/lib/links.ts`. Why: an address pasted without https:// must not become a relative link.
- Prices, size weights and delivery rates are numbers in `src/config/site.ts`; all money maths (unit price, delivery charge, totals) lives in `src/lib/order.ts` and the form only displays it. A typed product's prices are keyed by type name in `PRICES`. Why: the summary, the sheet row and the success message must show the same amounts.
