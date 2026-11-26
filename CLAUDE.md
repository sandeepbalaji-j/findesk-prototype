> **Git (26 Nov 2026):** public repo https://github.com/sandeepbalaji-j/findesk-prototype (branch `main`). `.gitignore` keeps internal docs out: `AGENTS.prod.md`, `PRD-V2-IMPLEMENTATION.md`, `_reference/`, `shots/`. Keep it that way; never commit production-repo details here.

> **Brand: FinDesk + Dex (11 Nov 2026).** In this copy the product is **FinDesk** (was AI Accountant) and the assistant is **Dex** (was Neo) in every user-visible string. Code identifiers, file paths, routes (`?module=NEO`), storage keys and the `aia-*` postMessage contract still say neo/aia on purpose. Sections below written before the rebrand still say Neo; read them as Dex. See "FinDesk brand" at the end.

> **This copy: FinOps (11 Nov 2026).** Duplicated from `~/Desktop/AI Accountant/inbox` into `~/Desktop/FinOps/inbox` and independent of it (own `node_modules`, no shared git, `.next` not copied). Dev runs on **:3017** (`npm run dev`) so it can run beside the original on :3007. Everything below describes the state at the time of copying.

> **This copy: single-module prototype — Inbox (11 Nov 2026).** One of the sibling folders in `~/Desktop/AI Accountant/`, each duplicated from `~/Downloads/AIA-2.0-Final-main` and independent of it (own `node_modules`, no shared git). Dev runs on **:3007** (`npm run dev`). Only Inbox and Neo (incl. Neo's AGENTS/AUTO pages) open; every other module stays in the sidebar but shows an info toast "<Module> isn't part of this prototype" instead. Notifications, profile, org switcher, theme and the command palette keep working. Gate lives in `config/prototype.ts` (`PROTOTYPE_MODULE` picks the module): the sidebar's `select` and the workspace's `selectNav` (also used by the palette) check `isNavInPrototype`; `routeStatus` sends links into other modules home with the toast (record deep links carrying `upload`, `split`, `id` or `transaction` still open), and the bare Inbox home quietly in non-Inbox copies.

# AI Accountant — Unified Inbox prototype

Next.js 14 (Pages Router) prototype of the AI Accountant document inbox plus module screens. All state is mocked in the browser. Local git only (baseline `22f8270`, 3 Oct 2026, taken before the UX/UI overhaul). Run with `npx next dev -p 3002`; `/` redirects to `/inbox`.

See `README.md` (folder-copy contract to `aiaccountant-app`) and `PRD-V2-IMPLEMENTATION.md` (what v2 implements). `AGENTS.prod.md` is the production repo's agent guide; its patterns apply here.

## Architecture

- **Everything renders from `components/inbox/v2/workspace.tsx`** (~6.7k lines). Both `pages/inbox/index.tsx` and `pages/inbox/[id].tsx` re-export it. Document links use `/inbox?id=…`.
- **View chain** (workspace, in order): no permissions → item unavailable → document detail (`?id`) → `?module=GST|COA|INV|BANK` → `?module=AR&upload=…` (sales upload) → `?module=AP` (`bill-register.tsx`) → `?module=AR|JV` (`register.tsx`) → default Inbox list.
- **Shell:** `components/sidebar-layout/index.tsx` (prototype stub; `components/ui/sidebar.tsx` is unused) and `components/top-bar-layout/`. Document detail is full-screen: no sidebar, no top bar.
- **Store:** `components/inbox/v2/store.ts`, a `useSyncExternalStore` store. Routes are `AP | AR | JV`. Statuses: Received, Extracting, Needs Review, Approved, Failed, Duplicate, Deleted. It writes localStorage `aia.inbox.prd.v2` but reseeds on every load. Uploaded files live in IndexedDB `aia-inbox-files`.
- **Modules:** banking, gst, chart-of-accounts, inventory, sales-upload and bill-splitter live under `components/inbox/v2/<module>/`, with their own hooks in `hooks/pages/inbox/use-*.ts` and mocks in `config/pages/inbox/mock-*.ts`. They are not store routes.
- **AP/AR entry sheets are vanilla-JS engines, not React and not iframes.**
  - `public/{ap,ar}/index.html` is split by `scripts/build-{ap,ar}-sheet.cjs` into `sheet.{html,css,js}`. The CSS is scoped under `.ap-sheet` / `.ar-sheet`.
  - The engines are injected by `ap-sheet.tsx` / `ar-sheet.tsx` and talk to the inbox via `window.postMessage`. The contract is `aia-inbox*` ↔ `aia-ap*`/`aia-ar*`; see `sheet.tsx` and `invoice-sheet.tsx`.
  - They own their tokens (`--brand`, `--radius`…), dialogs, toasts and SVGs.
  - `scripts/sync-ap-sheet.cjs` re-pulls the AP sheet from an upstream prototype, so hand edits to `public/ap/*` can be overwritten.
- **Legacy code removed (overhaul phase 6, Oct 2026):** the pre-v2 list and detail (`components/inbox/{index,detail,ar,conversion,table}`), unused `common/*` components, the hooks `use-inbox-list`, `use-inbox-detail` and `use-bill-review`, `components/ui/sidebar.tsx` and `config/pages/inbox/columns.tsx`. All of it is recoverable from git. From the old tree, v2 still uses only `components/inbox/journal/` (the JV form) and `components/inbox/common/file-icon`.
- **Tests:** `tests/ar-predictions` and `tests/inbox-v2` already failed at baseline `22f8270`. `button`, `badge` and `inbox-table-sizing` pass.

## AI features from the Campfire study, Phase 1 (13 Oct 2026, branch `ai-features`)

User asked to bring Campfire-style AI features into AIA, in three phases, with an evidence-based (never percentage) auto-approve threshold, a new Automation sidebar group, and Neo ported unchanged from AIA-Experiment in Phase 2.
- **Automation module** (`?module=AUTO&page=activity|rules[&tab=]`, `components/inbox/v2/automation/`). Pages are listed in `AUTOMATION_PAGES` (automation/index.tsx); the sidebar group and `NAV_TRAIL` entries are in `components/sidebar-layout/index.tsx`; the workspace maps nav ids to pages through `AUTOMATION_PAGES`.
- **Activity log** (`hooks/pages/inbox/use-activity.ts`): one attributed list of what the AI and people did. `logActivity(entry, undo?)` records; an entry with `undoable` and an undo function gets Undo in the log, the document History panel and toasts (`undoActivity`). Rows: `automation/common/activity-row.tsx`. Every AI action carries a "Why" (evidence), every edit a before → after.
- **#1 Earned auto-approve** (`use-auto-approve.ts`, `mock-trust.ts`, `rules/auto-approve.tsx`): per vendor + ledger, N approvals in a row with no edits, amount within a band; approved bills wait in Approved (nothing reaches ERP until sync) and can be undone; an edit pauses trust. Inbox strip and held-bill banner in `workspace.tsx`.
- **#5 History panel** (`automation/common/history-panel.tsx`): History button on every review header.
- **#2 Bank matching** (`use-bank-matches.ts`, `banking/match-panel.tsx`): exact, multi-invoice, part payment and net-of-TDS (194C 2%) matches; Accept drafts Receipt + TDS Receivable journal and moves the line to Accounting Ready.
- **#3 Bank rules** (`use-bank-rules.ts`, `banking/rule-prompt.tsx`, `rules/bank-rules.tsx`): "Always do this?" after the 3rd identical manual coding; rule-coded lines still wait for review and cite the rule.
- **#4 Learned from ERP** (`use-tally-learning.ts`, `automation/learning-sheet.tsx`, `rules/tally-learning.tsx`): read-only history read, summary, resolve split vendors. `learnedEvidence(company, vendor)` returns "Freight Inward · 38 of 40 past bills".
- **#6 Upload cleanup** (`automation/common/cleanup-steps.tsx`): cleanup panel before mapping on the sales Excel upload and the GST purchase-register upload.

## AI features Phase 2 — Neo port (13 Oct 2026)

Neo is mounted globally through `pages/_app.tsx`, with the reference panel, runtime, four action tiers, task cards, keyboard controls and live intake task from AIA-Experiment. Store adapters use the existing AIA 2.0 mutations. Drafts carry `preparedBy` and activity entries; drafts and edits can be undone until approval. Evidence replaces confidence in approval and triage. New tasks compute freight movement and Q2 ITC risk, and review each Malhar ledger change separately. Reference screenshots are in `shots/ai-features/`.
Deliberate port adaptations: in-house icons, live company lookup, Precision Indigo tokens (Neo uses the white avatar text token on navy), and the current cost-centre contract. The reference live run hands its prepared batch to the existing Inbox approval/Sync controls; that behavior is preserved. No model or new dependencies.

## AI features Phase 2 — Compliance checks (13 Oct 2026)

`?module=CHECKS` ranks open issues by rupee impact, filters by check and separates resolved work. `use-compliance.ts` seeds four document checks and derives missing-in-books issues from the GST store. Review chrome links affected bills to checks. Approval reruns the checks. Fixes preview a balanced JV or an editable message; sending is simulated. Critical notices remain actionable until resolved. A resolved correction means a draft was prepared, not that it reached ERP. Existing GST data determines missing-bill amounts rather than the illustrative ₹38,000 in the brief.

## AI features Phase 2 — Client policy (13 Oct 2026)

`?module=AUTO&page=policy` supports plain-language entry, scripted parsing, condition/action preview, actual matching history, confirmation, switches, editing and firm-template application. Arkaya starts empty. `POLICY-PUMP` is a ₹8,40,000 pump skid plus ₹1,51,200 GST; policy evidence appears in React review chrome and History without changing the vanilla AP engine. Supported parser vocabulary is equipment/pump, lab/testing and generator diesel. Source facsimiles are used for added records.

## AI features Phase 2 — Playbooks (13 Oct 2026)

`?module=AUTO&page=playbooks` lists GST close, bank tidy-up, TDS checks and overdue receivables, with organisation selection, progress matrix, source-store results and reviewable vendor messages. Runs are company-scoped and logged. Bank rules use the existing coding action. GST uses available reconciled records and reports the current portal session honestly. Sync state is owned by the workspace hook, so the summary explicitly asks the operator to confirm sync rather than claiming books are synced.

## AI features Phase 2 — Schedules (13 Oct 2026)

`?module=AUTO&page=playbooks&tab=schedules` adds schedule editing, enable switches, run-now and message previews. Seeded recurrence choices are monthly on the 14th at 09:00 or Monday at 08:00, relative to 13 Oct 2026. Expired GST authentication pauses with the existing OTP notice. Schedules are demo configuration; no background scheduler or real message delivery is installed.

## AI features Phase 2 — WhatsApp (13 Oct 2026)

`?module=AUTO&page=whatsapp` shows registered numbers and read-only permissions, switches, a conversation preview and unknown-sender refusal. Freight and overdue answers share Inbox records; GST reads current reconciliation and an output-tax mock. The answer explicitly describes available reconciled records, as the baseline GST seed is not a complete September return. No approval, edit or posting is allowed from WhatsApp. Every question and answer is logged.

## AI features Phase 3 — Dashboard and forecast (13 Oct 2026)

`?module=DASH` replaces the launch dialog. Typed monthly MIS records drive KPIs, margin arithmetic, token-coloured Recharts, CSV export and source-record drilldown. Anvaya's gross margin is 14.2% in August and 11.8% in September. Freight uses the same underlying bills as Neo and WhatsApp; overdue values use Collections' outstanding balances. The 390px layout wraps header actions and stacks panels. Fixed-rule calculations have no AI mark, following the existing AI-mark rule; reasons and formulas are visible instead.

The ten-week cash forecast starts from typed bank balances exported by `use-banking.ts`. Scheduled flows use approved unpaid future-due documents, including bank-match outstanding balances. Estimates are explicitly labelled demo recurring assumptions, not a claim of a trained model. Notes parse amounts/dates and affect only estimates (₹4L on 1 Nov subtracts exactly ₹4,00,000); History can undo them. No voucher is posted. MIS source records are aggregate ledger totals, not a complete ERP voucher import. GST continues to use the existing limited reconciliation dataset.

## AI features Phase 3 — Collections (13 Oct 2026)

Sales' Overdue tab uses approved invoices, date arithmetic anchored to 13 Oct 2026 and Phase 1 bank-match remaining amounts where available. Arkaya's three invoices total ₹1,48,00,000; Bhairav Forge AM/26-27/091 is ₹82,00,000 and 74 days overdue. Individual and bulk drafting opens Neo. Message edits are preserved verbatim; only Send (simulated) adds the reminder and person-attributed History entry. Nothing leaves the prototype. The same helper powers Dashboard and WhatsApp.

## AI features Phase 3 — Year-end provisions (13 Oct 2026)

Journals offers FY 25–26 estimates and source schedules, editable amounts/ledgers, and separate optional 1 Apr reversals. Neo exposes the same preparation service. Four groups create seven balanced Needs Review journals with `preparedBy`, not approved vouchers. Audit fee arithmetic is ₹1,65,000 × 1.09 = ₹1,79,850; tax WDV uses general machinery 15% under IT Rules Appendix I, explicitly not Companies Act book depreciation. Source schedules/engagement evidence are bundled read-only demo records. Marks disappear after manual edits. Individual/group undo refuses changed or approved drafts.

## AI features Phase 3 — Invoice from PO (13 Oct 2026)

Anvaya's WhatsApp intake includes Raghava PO RRL/KA/2610/1042. A source facsimile is used, with Raghava as issuer and Anvaya as supplier; the source PDF and preview are generated from the invoice fixture. Customer matches the AR engine master, stock matches its existing 15 L sunflower-oil item, PO reference reaches Customer PO no., and the sales ledger is the existing Local GST ledger. 2,000 × ₹2,150 = ₹43,00,000; HSN 151219, CGST/SGST ₹1,07,500 each, total ₹45,15,000. The normal AR review/approval flow is preserved. Neo opens the existing draft rather than duplicating it; Arkaya has an honest no-PO state. `public/ar/index.html` is rebuilt into `sheet.js` and the version stamp; keep the added Raghava master when syncing upstream.

Validation: production build and TypeScript pass; calculation tests cover shared amounts, forecast notes, balanced drafts/reversals and undo; browser tests cover both organisations, editable collection send, policies/checks/schedules, Neo diffs, the mobile dashboard and PO review. Reviewed screenshots are in `shots/ai-features/`. Existing `tests/inbox-v2.test.cjs` has an outdated standalone module loader (`date-fns.ts`) and old assertion wording; it is unchanged. No dependency was added.

## Neo proposition (14 Oct 2026, supersedes parts of the Neo port above)

User asked whether Neo solves a real problem, then to build the proposition (artifact https://claude.ai/artifact/D1Pgqh2QWQLt8w23mNguq4): Neo does the work no screen can, and hands the accountant something to sign. Test for any Neo task: if one button already does it, Neo doesn't. The user chose all four phases, the firm brief from the two live companies plus one mocked "other clients" line, and a checkpoint commit (`a71fa30`) first.
- **One name.** Every AI actor is "Neo · X" (`Neo · Auto-approve`, `Neo · Bank rule`, `Neo · Routine`…). `preparedBy: Neo` is only on work a Neo run made: provisions and compliance fixes use `personCreate` and credit the person.
- **Removed from Neo:** approve-batch, inbox-sync, duplicates, invoice-from-PO, explain, provisions, and the per-bill Malhar re-ledger. Those live on their screens. Explain's "vendor not in masters" moved into the review as a banner with "Ask to confirm GSTIN" (`components/neo/chase-banner.tsx`).
- **Navigation:** a Neo group with Today (`?module=NEO`) and Sources (the old Agents page). Playbooks are titled Routines (trail Neo › Routines); the Automation group stays out of the sidebar, as the checkpoint left it.
- **Change by rule** (`tasks/change-by-rule.ts`, `common/changeset-card.tsx`): vendor + optional "from" + target, for Ledger or Cost centre. One sign-off card: rule, ticked count of total, rupees, approved-and-untouched count, before → after per bill. Rows Neo doubts (duplicate, amount > 1.6× the vendor's median, odd description) arrive unticked with the reason. The button reads "Move 6 bills". Drafts only; Undo in Tasks.
- **Chases** (`hooks/pages/neo/use-chases.ts`, `mock-chases.ts`, `types/pages/neo/chases.ts`): waiting → received → closed. Recorded by the chase task, collection reminders (`sendReminder`) and source copy requests. A chase closes itself when its document is approved or deleted (payment chases excepted). Replies are simulated (`simulateReply`); a GSTIN reply confirms the GSTIN printed in `mock-parties.ts`. Shown in Neo's Tasks tab, the review banner and the brief. Arkaya seeds two payment chases (091 replied, 092 waiting).
- **Ask the books** (`tasks/ask-books.ts`): spend by vendor or ledger with an optional month, top vendors, vendors not in masters (→ chase), who owes us (→ reminders). Answers show their sources; read-only answers no longer hold the run open.
- **Offers** (`hooks/pages/neo/use-neo-offers.ts`, `components/neo/offers.tsx`, above the Inbox list): two identical manual ledger changes on one vendor with more open bills still on the old ledger leads to "Show the N", which opens the sign-off; and one clean approval short of auto-approve trust. "Not now" hides an offer until its evidence grows; twice dismissed, never again for that vendor. One at a time.
- **Firm brief** (`components/neo/brief`, `hooks/pages/neo/use-firm-brief.ts`, `mock-firm.ts`): live ITC at risk (Q2), waiting bills, duplicates, unreadable, overdue, open compliance checks and chases per company, ranked needs-you first then by rupees. GSTR-3B 20 Oct is the countdown. "29 other clients" is the one mocked line. Opening a signal switches company (`openIn` in workspace) and goes there. "What needs me across my clients" in Neo answers from the same data.
- **Panel:** the Live run card is gone (the task remains, by typing); suggestions come from data (`suggestions.ts`: a vendor whose open bills sit on a different ledger from their approved ones, overdue, not-in-masters, top vendor); unmatched requests get the three closest example chips (`closestExamples`). Prototype notes ("Scripted prototype", "simulated") show only with `NEO_DEMO_NOTES` (`config/pages/neo/demo.ts`, off).
- Verified headless at 1440 and 390: brief, panel, sign-off, ask-the-books, fallback chips, chase send → reply, offer → sign-off. Production build passes. Not tested: the trust offer (no seeded pattern sits at 4 of 5 with a waiting bill), chase auto-close on approval.

## Neo as a place (19 Oct 2026, supersedes the Navigation line of the Neo proposition)

User shared two reference screens (a chat home and an Agents page) and asked for Neo to look like them. They chose: keep the docked panel as well as the page; keep the navy rail rather than the screens' light one; Needs attention and Activity reuse the existing brief and activity log; Today and Sources fold into the new navigation.
- **Route:** `?module=NEO[&page=chat|agents|attention|activity]`, default chat. `?module=AGENTS&page=document-collection` (the old Sources detail) renders inside it under Agents; `?module=AGENTS` alone shows the Agents page. The sidebar has one **Neo** item (the star, see below) instead of the Today/Sources group. On every Neo page the workspace asks the rail to fold to icons (the same unsaved ask the docked record uses).
- **Neo column** (`components/neo/page/nav.tsx`): New chat, Chat, Agents, Needs attention (count = non-neutral brief signals across the live clients), Activity, then Recent chats.
- **Chat** (`components/neo/page/chat.tsx`): empty, a home with the solid star, "Hi {first name}, what can I help you with?", the page-variant composer (`Composer variant="page"`), four prompt chips (`HOME_PROMPTS` in suggestions.ts) and the confirmation note, over a dotted brand-tint wash (`.neo-home-wash`, tokens only). With messages, the same `Message` cards run down a 760px column, composer pinned below. Chips map to real tasks: Find unpaid invoices → ask-books (`unpaid` added; with nothing overdue it names the other client that has some), Upload purchase bills → batch entry (`upload` added), Create an invoice → sales from purchase, Create an agent → create-agent.
- **The docked panel stays** for every other screen and shows the same conversation. On the chat page itself the panel and its edge tab are not drawn, NeoShell stops making room, and the top-bar Neo button focuses the prompt box (`utils/pages/neo/route.ts`).
- **Recent chats** (runtime `chats`, `chatId`, `openChat`; seed `mock-chats.ts`): the current chat is filed as soon as it has a message, titled by the first request. New chat starts another; opening one restores its messages. Both are blocked while a run is live. In memory.
- **Agents** (`components/neo/page/agents.tsx`, store `hooks/pages/neo/use-agents.ts`, types `types/pages/neo/agents.ts`, seed + recipes + ready-to-use in `mock-agents.ts`): Your agents (Document collection from the collection agent, then the store's agents: Bill validator draft, TDS deduction check scheduled, per company), Recommended agents (five recipes, "Create"), Ready to use (five assistants, "Start chat" with a prompt the planner handles). Create agent, Create and an agent card all open a fresh chat.
- **Create-agent task** (`tasks/create-agent.ts`, card kind `agent`, `common/agent-card.tsx`): what it does (skipped when the prompt names a recipe) → when it runs → flag only or drafts too → card with Turn on / Save as draft / Not now. One agent per recipe: creating it again updates the one you have. "Edit agent <name>" opens a saved agent at its card. Agents flag or draft; nothing approves.
- **Needs attention** is the firm brief, retitled, without its own button. Today's links now point to `page=attention`.
- Verified headless at 1440 (dev server): home, agents, attention, activity; create-agent from the chip and from a recipe (no duplicate), unpaid answer, upload and invoice chips reach their first question, recent chats, dock on the Inbox with the same conversation. Production build not run (it would overwrite the running dev server's `.next`).

## One Neo, two sizes (19 Oct 2026, later; supersedes the panel rules above)

User: "It feels like 'Neo' exists in 2 places." The case: one agent and one conversation, drawn as two products (three marks, two front doors with different greetings, the panel's Tasks tab repeating the page, the chat lost on following a link, the panel docking over Neo's own pages). Rule: **the page is Neo's home, at full size; the panel is the same chat made small beside the work. Never both on screen; each leads to the other.** The user chose the star mark and moving Tasks to Activity.
- **One mark:** the solid star (`NeoStar` in components/icons, the sparkle's star without accents). Bare in the sidebar, the Neo column and the home; white on a brand tile in `NeoMark` (top-bar button, panel header, edge tab, offers, batch strip, presence). The duotone `Sparkle` again means only "the AI decided this value". Ready-to-use agent cards use the star too.
- **Panel = the small chat** (`components/neo/index.tsx`): header is mark, the chat's title (or Neo / Accounting agent), Recent chats menu, New chat, **Expand**, Close. No Chat/Tasks tabs, no greeting. Empty state: "Ask about this screen" (`suggestionsFor(context)`) and "Open Neo for agents, findings and history". The runtime's `tab` state is gone.
- **Neo tasks live in Activity:** Neo › Activity has a fourth tab, Neo tasks (`components/neo/page/activity.tsx` passes `tasks` to `ActivityLog`), with every run, its outcome and Undo. Chases were already in Needs attention.
- **Hand-offs** (`hooks/pages/neo/use-neo-runtime.ts`, `utils/pages/neo/route.ts`): Expand sets `carried` (the panel's "this") and opens the page, which shows the context chip above its prompt box until New chat or ×. Following a link or a run's `navigate` out of the page chat docks the panel on the same chat where you land (`dockAfter`); panel-to-record keeps closing the panel. Neo's own pages (`?module=NEO|AGENTS`) never draw the panel: entering one folds it, and Ctrl J or the top-bar button go to Neo › Chat's prompt box.
- **Fixed on the way:** ask-books didn't match "aren't in my masters" (its own example), only "not in".
- Verified headless at 1440: dock on a record → Expand with "Looking at Malhar Logistics Ltd" carried; page answer → INB-2042 with the panel docked on the same chat; Ctrl J on Agents → Chat with the prompt box focused; Activity › Neo tasks lists a run.

## Neo chat, rebuilt as a chat app (19 Oct 2026)

User: Neo's chat "looks generic" next to Claude and the other LLM chats. The plan covered turn anatomy, the working state, sources, documents beside the chat, the composer, scrolling, chat management, the home and the panel. The user chose: Neo gets its own reading face, the canvas goes on both the page and the panel, and `react-markdown` + `remark-gfm` may be added (the production repo will need them too). A pre-change snapshot of the work tree is at `refs/checkpoints/pre-neo-chat-redesign`.
- **Reading face:** Source Serif 4. It is bundled in `public/fonts/`, with the latin-ext cut loaded as a second family only for ₹. It is exposed as `--font-family-reading`, `.neo-reading` and `.neo-prose` in `styles/neo-workspace.css`. Answers are 16.5px / 1.65 on the page and 15.5px in the panel. The UI stays Open Sans.
- **One thread for both sizes** (`common/thread.tsx`):
  - Messages are grouped into turns: request, Neo's messages, then an action row.
  - A new or edited request scrolls to the top of the view. The last turn has a min-height equal to the view, so the answer arrives below it.
  - "Jump to latest" appears when there is content below the fold.
  - While working, the star breathes (`.neo-breathe`) and the status line shimmers (`.neo-shimmer`). Both are off under reduced motion.
- **Your message** (`common/user-message.tsx`):
  - A grey `pi-fill` bubble.
  - Long messages fold behind "Show more".
  - Hover shows Copy and Edit. Edit re-runs from that request.
  - Versions are kept as `NeoMessage.versions` / `version` and switched with ‹ 2 / 2 ›.
  - More than four attachments fold to three plus "+N more".
- **Neo's message** (`common/message.tsx`):
  - Text is rendered as Markdown by `common/prose.tsx`.
  - Any id, invoice no. or voucher no. of the current company in the text becomes a citation pill (`common/source-pill.tsx`) that previews the bill on hover.
  - Tables right-align figure columns and have Copy as CSV.
  - Sign-offs with draft, commit or external risk sit in an approval card whose head says what they risk.
  - Follow-ups are quiet ↩ lines.
  - `triage` and `ask-books` now write Markdown (bold verdicts, lists).
- **Steps** (`common/steps.tsx`):
  - Open while running, folded when done ("label · N steps · 1.4s").
  - `NeoStep.startedAt` / `endedAt` record the timings.
  - A failure never folds.
- **Action row** (`common/turn-actions.tsx`):
  - Copy, Retry, 👍 and 👎. 👎 asks for a reason chip and an optional note, stored as `NeoMessage.feedback`.
  - "N sources" lists the records with previews. Only records with an `itemId` count.
- **Streaming:** `say()` writes word by word at about 30ms a word, capped at 2.4s, and sets `streaming` while it runs. Reduced motion shows the text at once.
- **Canvas** (`common/canvas.tsx`, `utils/pages/neo/canvas.ts`):
  - Voucher, batch, change set, diff, collection setup, dry run and lists over five rows show in the thread as a tile. The document opens beside the chat on the page, and to the left of the panel over the work when docked.
  - It opens automatically when a run shows one.
  - ‹ › steps through the chat's documents. Esc or × closes it.
  - Below 1024px it covers the screen.
  - It renders the same `CardBody`, so edits there are the ones the sign-off counts.
  - Runtime state: `canvas` / `setCanvas`.
- **Composer** (`common/composer.tsx`, state in `hooks/pages/neo/use-composer.ts`):
  - Two rows: the text on top, then a toolbar with +, the context pill and Send. Send becomes Stop while Neo works.
  - + offers Upload bills and the sample batch.
  - `@` lists the company's vendors and customers.
  - `/` at the start lists `NEO_COMMANDS` (suggestions.ts).
  - ↑ in an empty box edits the last request (`EDIT_LAST_EVENT`).
  - Attachments show as file tiles.
  - Files dropped anywhere on the chat attach to the next message (`common/drop-zone.tsx`).
  - The key legend is gone. Ctrl / opens `common/shortcuts.tsx`.
- **Chat management:**
  - `page/chat-title.tsx`: click the title to rename it. Its caret offers Star, Rename, Export as Markdown and Delete.
  - Titles are written once Neo answers: the first sentence, up to eight words.
  - The Neo column has a chat search, Starred / Today / Yesterday / Previous 7 days / Older groups and a ⋯ menu per chat.
  - Runtime: `renameChat`, `toggleStar`, `deleteChat`, `retry`, `edit`, `switchVersion` and `rate`.
  - Ctrl Shift O starts a new chat.
- **Home:**
  - The greeting reads "Good morning/afternoon/evening, {name}" in the reading face.
  - Four category chips (Find, Enter, Chase, Tidy up) each open three requests the planner handles, including data-derived ones from `suggestionsFor`.
  - The dotted wash is now a faint tint.
- **Panel:**
  - Header: mark, chat title, Recent, New, Expand, Close. The company and the context chip moved into the composer.
  - The left edge drags the width from 384 to 560px (`panelWidth`, localStorage `aia.neo.panelWidth`). `NeoShell` and the toast offsets follow `--neo-w`.
  - The run strip (`presence.tsx`) is hidden on Neo's chat page and centres on the actual panel width.
- **Icons added:** `ThumbsUp`, `ThumbsDown`, `Star`.
- **Continue after stopping (added the same day):**
  - A stopped run now ends on a notice (`NeoMessage.stopped`: reason, records touched, company) with Continue and Start over. Start over is the same as Retry, so it creates a version.
  - The runtime keeps each run's prompt, attachments, context and every decision in order (`runMeta`). A decision is an ask answer, or a card action plus the edited card.
  - `continueRun` removes the stopped run's messages and runs the same task again with those decisions replayed. While replaying, asks and cards answer themselves, waits are 0 and text appears whole. Once the decisions run out, or the run asks something different, it goes live.
  - Continue is disabled when the stop left records changed ("would repeat changes already made") or the company is different.
  - Known side effect: replaying batch entry makes a fresh batch id (B-…-02). The first batch stays in the in-memory batch store with no drafts.
- **Pick from Inbox (added the same day):**
  - The prompt box's + menu opens `common/inbox-picker.tsx`: the company's documents, with search, an All / Needs review / Approved filter, ticks and "Use N documents".
  - The picks become "this" through the runtime's `picked` / `pickRecords`: one document becomes `itemId`, several become `selectedIds`. So tasks that read selected rows ("move the selected bills…", chases, collections) work from Neo's page.
  - Picks show as brand-tint tiles in the prompt box (removable) and as chips on the request they were sent with (`NeoMessage.records`).
  - Picks stay until ×, a new chat or a company switch.
- **Verified** headless at 1440 and 390 (dev server):
  - Home and categories.
  - Triage Markdown.
  - Streaming.
  - Spend answer with sources and preview.
  - / and @ menus.
  - Retry and edit, with versions.
  - 👎 feedback.
  - Change-by-rule in the canvas on the page and in the panel.
  - Batch entry with attachments into the canvas.
  - Panel resize.
  - Dark mode.
  - Typecheck passes.
- **Not done:**
  - No production build (it would overwrite the running dev server's `.next`).
  - Citation pills only appear where a task's text names a record number.
  - The Neo column still breaks layouts under ~700px, as before this work.

## Document collection set up in Neo's chat, phase 1 (19 Oct 2026)

Plan doc "Document Collection setup — research and plan" (https://claude.ai/artifact/PTQdv2fgGaJbrg6UVBtodr), from research on ChatGPT, Gemini, Copilot, Zapier, Lindy, n8n, Dext, Hubdoc, QuickBooks, Zoho and Ramp. The user approved: setup in the chat, forwarding address first, firm-inbox routing by buyer GSTIN in phase 3, phase 1 now and stop for review.
- **Task** `config/pages/neo/tasks/collection-setup.ts` (score 60; "Set up document collection", "Edit agent Document collection", "collect my bills from Gmail…"). Steps:
  1. Where bills arrive (single pick of channel combos; WhatsApp suggested when the Inbox has WhatsApp items).
  2. Connect: the forwarding address is always first and connected at once (`forwardingAddress(slug)`, Gmail's confirmation code caught as `MOCK_FORWARDING_CODE`). Then optional Gmail label `AIA/Bills` behind a sample consent, with a filter to copy (`MOCK_GMAIL_FILTER`). Drive offers an AIA-created folder or an existing one. WhatsApp uses the business number.
  3. Senders (vendors and staff / anyone) and non-bills (skip / hold).
  4. Routing is not asked yet.
  5. Backfill: period (1 Sep, suggested for the 20 Oct GSTR-3B) / last 30 days / FY / new.
  6. Dry run, then Turn on / Save as draft / Not now; Save changes / Cancel when editing an agent that is on.
  - Turn on commits and `chain`s the ordinary collection run. A stopped or finished run discards any unsaved draft.
- **Setup card** (`common/collection-card.tsx`, card kind `collection-setup`) reads the draft live from the source store. While drafting, every rule is a select. A hand edit is listed in `edited` and Neo never asks about it or overwrites it (`patchCollectionDraft`). After saving, the card reads the saved setup.
- **Dry run** (`common/dry-run-card.tsx`, kind `collection-dry-run`): five groups (would prepare, already in your books, needs your decision, skipped, unreadable), with Allow sender / Exclude sender / Include again on rows. The sign-off reads "Turn on and prepare N drafts". `rows` freezes it on save.
- **One rule set** (`classify` in `use-inbox-sources.ts`), used by `dryRunCollection` and `collectSources`, in this order: excluded sender → not a bill → unknown sender → duplicate (content hash, also across channels in one pass) → unreadable → no invoice no. → prepared. Skipped files and held non-bills get receipts and no item. Verified: the dry run's 4 prepared / 1 decision / 1 unreadable matched the real run.
- **Store:** `drafts`, `CollectionAgent.setup` (configured=false + setup = Draft), `sinceFor`, `BACKFILL_LABEL`, `startCollectionDraft`, `setDraftChannel` (keeps card order), `commitCollectionSetup(company, "on"|"draft")`.
- **Types:** `SourceProvider` gains "Forwarding"; candidates carry `sender`, `knownSender` and `kind`; receipts can be `skipped`; `CollectionSetup`, `CollectionChannel`, `CollectionDryRunRow`.
- **Mock data** (`mock-sources.ts`): forwarding carries the whole accounts@ inbox. That includes the four bills, an August Blue Dawn bill (FY backfill only), and a bank statement, a payment advice, a quote and a newsletter. Gmail carries the same four bills (same hashes). Drive has the Malhar duplicate and Dakshin Couriers. WhatsApp has VRL, and Ganesh Tempo from an unknown number.
- **Screens:** the Agents card opens the chat when not set up (Draft → continue). `components/agents/index.tsx` is now only the agent's own screen: "Set up with Neo" when not set up; the Setup tab shows the card read-only, a Channels list with Disconnect/Reconnect, and "Change in Neo". `connection-setup.tsx` and `run-mode.tsx` are deleted; the dead Sources list branch is gone; in-house icons. `hooks/pages/neo/use-start-chat.ts` starts a fresh chat on Neo's page.
- **Asking to collect** before setup now chains into setup.
- **No missing-invoice-number strip** (user: "It is not needed"): `sources/document-issue.tsx` now shows only the unreadable-attachment strip. The form's Supplier invoice no. field already marks the gap. `resolveSourceReference` is gone, and the header reason reads "No supplier invoice number on the bill; add it before approving".
- **Not built (phases 2–3):** status-board Overview, Run now as a chat, reconnect health in Needs attention, firm inbox routing, WhatsApp "which company?", the daily summary notice (the Notices choice is stored, not sent). Known: the Neo column breaks layouts under ~700px; that predates this work.

## Neo through a CA's eyes: fixes (19 Oct 2026)

User asked for a UX analysis of Neo from an accountant's seat (artifact https://claude.ai/artifact/RGpiK1LJHWDhDRZZt9knKu, 6/10), then "Implement this on the prototype". They chose all three phases and a checkpoint commit first (`c9f6570`).
- **Follow-ups (thread frame).** A task calls `api.remember(...)` (`NeoFrame` in types: kind, vendor/ledger/topic, period, status, ids, label). The runtime keeps it with the question that set it; `utils/pages/neo/frame.ts` (`resolveFollowUp`) reads "and August?", "same for Blue Dawn", "only the open ones" (rebuilds the spend question) and "move/tag them …", "remind them", "chase them" (act on the frame's ids as `selectedIds`). The reading is said back as a done step: "Taken as “…”". The frame shows as a brand chip in the composer; × = new topic. Cleared by New chat, opening a chat, Ctrl Shift O or another company.
- **Company named in a request** ("Who owes Arkaya money?") switches company before the run (`companyNamed` in the runtime: full name or a ≥5-letter first word) and says "Switched to …". "What about Arkaya?" re-asks the frame's question there. `NeoRef.company` makes a link switch first (`goTo`).
- **Periods** (`utils/pages/neo/period.ts`, anchored to `DEMO_TODAY`): months (a later month means last year), last/this month, Q1–Q4 (Indian FY), this/last quarter, this/last FY, YTD/till date. `isoDate` reads "2026-09-10", "10 Sep 2026", "10-Sep-26".
- **Ask the books:** "how much / total / what did we spend" now outranks the freight insight (score 9 vs 8; ask-books steps aside for "why / went up / increase"). Topics (`freight`, `courier`, `packing`, `rent`, `electricity`, `repairs`) sum lines whose ledger or description mention them, across ledgers, and say which ledgers that covered. Open/approved-only filters. Source lists group by month (`sourceList`). Hinglish triggers: kitna, kharch, baaki, bakaya, udhaar. Known: "freight" by topic (₹3,78,000 for September) is wider than the freight insight's FREIGHT-* bills (₹3,40,000), because other seeded bills carry freight lines.
- **Freight insight** answers "why" with a per-vendor movement list and the bills grouped by month in one tile; no more twenty inline pills. `Message` collapses more than three links into one "N source records" pill.
- **Fallback by entity** (`config/pages/neo/doors.ts`): TDS → the TDS deduction agent (with its last run) and Routines; GST/2B/ITC/reco → GST Reconciliation + the Q2 ITC question; bank → Banking; debit/credit notes → credit-note chase; payroll/depreciation → journal examples; a named vendor or customer → what Neo can do for them; else the closest examples. Every miss is logged to Activity as "Couldn't answer".
- **Waiting vs working:** the composer says "Waiting for your sign-off · Ctrl ↵ applies · Esc cancels", "Pick an answer above (1–N)", or "Neo is working"; Stop reads Cancel while Neo waits. Stopping at a sign-off ends "Cancelled at the sign-off" with **Back to the sign-off** (the existing replay). The canvas header carries the same sign-off buttons (`useSignoff` in message.tsx, shared labels like "Move 3 bills"); "← Sign off in the chat" is gone.
- **Undo** is a button in the action row of the answer that made the change (while the run is undoable), and all copy now says Activity (Tasks moved there); chases are "in Needs attention".
- **Text answers** (`api.askText`, `NeoAsk.input`): a field under the question, quick fills as chips, and the prompt box answers it too (`neo.textAsk`). `parse` + `retry` re-ask on a bad value. Used for the journal amount (fills = amounts last booked on that ledger) and the chase's new contact. Digit keys skip text questions.
- **Chase channels** (`hooks/pages/neo/use-contacts.ts`, `config/pages/neo/mock-contacts.ts`): the bill's sender email, then the vendor master's email and WhatsApp. More than one → "Send it how?". None → add a WhatsApp number or email in the chat (saved to the master, in memory) or copy the text. WhatsApp cards name the approved template (`vendor_document_request_v2`). Not exercised headless: no seeded open bill lacks a contact; only live WhatsApp arrivals do.
- **Composer company pill** (`CompanyPill` in composer.tsx): always shown, switches company. The panel's footer no longer repeats the company.
- **Home** leads with **Today at {company}** (`todayFor` in suggestions.ts: Q2 ITC at risk, a vendor's bills on the wrong ledger, overdue here or at the other client, vendors not in masters, the brief), each row a request. **What can Neo do?** opens `NEO_EXAMPLE_GROUPS`. Find/Enter/Chase/Tidy up are gone; `HOME_PROMPTS` is unused.
- **Needs attention:** `BriefClient.parts` (ITC at risk, waiting, overdue, largest first) replace "₹53L to decide"; ranking is by the largest single part; the next action follows that part. **Due next** strip from `COMPLIANCE_CALENDAR` (mock-firm.ts: 3B 20 Oct, 26Q 31 Oct, TDS deposit 7 Nov, GSTR-1 11 Nov, advance tax 15 Dec). ITC, review and checks signals carry "3B · 20 Oct". The brief's chat answer names parts and ends on "Open … for {client}" (switches company).
- **Agents:** a card with findings opens them under the grid (`utils/pages/neo/agent-findings.ts`: bill validator checks, duplicates, GST, TDS 194C/194J over ₹30,000 with no TDS line), each opening the bill; "Edit in Neo" keeps the chat set-up. The count on the card is the real findings count. "Ready to use" is removed (`READY_AGENTS` unused).
- **One clock:** seed chats and agent runs moved to 8–13 Oct; chat groups count from `DEMO_TODAY`. The greeting is still time of day.
- **Phones:** below 1024px the Neo column is a sheet (`NeoMenuButton` in page/index.tsx; pages other than Chat get a slim bar with it). Smaller greeting, tighter padding, full-width sign-off buttons. Read-only lists don't auto-open the canvas below 1024px.
- **Polish:** step times only from 2s; the "Neo prepares; you approve" note hides after the first sign-off of the visit (`signedOff`); seed chat "Set up the Bill validator".
- Verified headless at 1440 and 390 on the dev server: home, examples, last month → "and August?" → "only the open ones", TDS door, move with canvas sign-off and Undo, "tag them" → cost-centre change, cancel at sign-off → back, Arkaya switch, journal amount "12k", chase channel pick, brief answer, Needs attention, Agents findings, phone menu and answer, docked panel toolbar at 384px. Typecheck passes; ESLint isn't configured in this repo.

## Three-way reconciliation in Neo, phases 0–4 (20 Oct 2026)

> **Re-themed 10 Nov 2026** (see "Software-company dataset" below): the client is now Vernacle Technologies (consumer language-learning app). Read this section with: POS day-end (Petpooja) → Chargewell billing export; card/UPI (HDFC TIDs) → Cobaltpay cards and UPI AutoPay (MIDs 96201256, Vernacle Kids 96201257 is the wrong-app report); cash → B2B bank transfers into HDFC Collections A/c ·7720, swept to ·0418 Mon/Thu (Contra); Zaika Eats / Swaadly / Oota → Google Play / App Store / Edvault (`PLAY_PAYOUTS`, `APPSTORE_PAYOUTS`, `EDVAULT_PAYOUTS`; platforms collect the price and remit the tax, ENT-04); GST 18% inclusive (`/1.18`), vouchers `SV/VRN/…`; CTRLX = Oota → QUILLNET = Edvault; LLP transfers → Vernacle Studios Ltd; the milk bill → `cafeteria-bill-12sep.jpg`. Channel ids (`cash`, `zomato`, `swiggy`, `ownly`), question ids and `POS_*` constants were kept in code. Counts unchanged (179 sales, 93 bank lines, 27 tests).

From "3-Way Recon Skill Architecture" v3 (19 Oct 2026). Explainer and plan artifact: https://claude.ai/artifact/D2ef2BznYPyAHjkRQFkQCm. The user said "Implement this on the prototype" without picking the open decisions, so the recommended ones were taken: a third client, phases 0–2 plus review subtasks, bank entries in Banking, sales in the Sales book, rule IDs in checklists and Why rather than prose. A snapshot of the tree before this work is at `refs/checkpoints/pre-recon`.
- **Client:** Sannidhi Hospitality (`nandhini` in `SEED_COMPANIES`; Bengaluru, GSTIN 29AADCS5532H1Z8, branches JP Nagar and Koramangala). Banking seeds its HDFC ·0418 (September, 93 uncoded lines), ICICI ·4105 and Cash, with its own ledger groups (`mock-banking.ts`). The AR engine's customer master has its six channel receivables (`public/ar/index.html`, rebuilt).
- **Data** (`config/pages/neo/mock-recon.ts`): one seeded POS day-end per day (31 Aug–30 Sep, six channels: card, UPI, cash, Zaika Eats, Swaadly, Oota). Card and UPI settle T+1; Zaika Eats pays each Mon–Sun week on the Wednesday, Swaadly on the Thursday, Oota (as "CTRLX Technologies") on the Monday. Fees: card MDR 1.8% + 18% GST; Zaika Eats 18% commission, ads, 18% GST on fees, 0.1% TDS 194-O; Swaadly 20%. Traps, each commented where set: ₹0.01 Zaika Eats round-off, Swaadly ₹10 short, Swaadly summary ₹130 off its rows, 22% Zaika Eats commission in week 4, 0.3% MDR on 17 Sep UPI, Koramangala's MPR (its 12 Sep net equals a JP Nagar credit), the statement attached again, a milk receipt, CTRLX unknown, Sannidhi Food Services Ltd (not a contra), ICICI ·4105 (a contra), an Amazon Pay debit with no history, 8 Sep card sales already booked bill-wise. History patterns for the policy are `HISTORY_PATTERNS`.
- **Engine** (`hooks/pages/neo/use-recon.ts`, types `types/pages/neo/recon.ts`): the brief's "engineer" part. Leg B first (payout waterfall, match by UTR, TID/MID + net + T+1, or payer + amount + expected day), then Leg A (days × channels: paid, not due yet, already in books), then the other bank lines (history rules, then answers, else suspense), then vouchers from the templates (Sales, Receipt, Payment, Contra only). Every result carries `RuleHit`s (rule ID, severity, text). Policy: `draftPolicy` (LRN-01 evidence → from your books / asked / assumed / not copied), `answerPolicy`, `approvePolicy` (writes two Client policy rules). A run's questions are answered with `answerRun`, which recomputes everything; an answer holds only what it touches (POS "exclusive" leaves just the sales vouchers needing input).
- **Chat** (`config/pages/neo/tasks/recon-setup.ts`, `recon-run.ts`; card kind `recon` with views policy · reports · payouts · sales · bank · register · drafts in `components/neo/common/recon-card.tsx`, all in the canvas). "Reconcile September for Sannidhi Hospitality" switches company, chains the setup the first time (3 questions: gross cut-off, allocation order, own account), then: which reports (+ › "Sample: Sannidhi's September reports") → reports → 5 questions → payouts → sales → bank lines → register ("Only what needs a look" by default; rows open to Dr/Cr and rule hits; "Not drafted" lists the blocked, rejected and already-booked) → "Create 272 drafts" → drafts card and the open receivables at 30 Sep with the next step (S9).
- **Drafts:** 179 sales vouchers as AR items in Sales › Needs Review (`SV/JPN/MMDD/CD|UP|CA|ZO|SW|OW`, dated the day of sale through `NeoPrepared.voucherDate` → `ArSeedDocument.voucherDate` → the AR engine's `seed`). 93 bank lines typed and explained on Banking (party ledger first, `matchNote` with rule IDs, Agst Refs in `matchedDocuments`), left in Needs Review, not ready. Undo in Activity reverses both, except lines since marked ready or synced.
- **Review:** the drafts card is a review set (`kind: "recon"`); a sales draft opens as a subtask with its rule hits as the checklist (ENT-04's 9(5) treatment needs you while it is "proposed").
- **Evals:** `node tests/recon.test.cjs` (17: every voucher balances, 100% bank coverage, IDN-03 / DUP-01 / DOC-01 / DUP-04 / ALC-04 / IDN-04 / DUP-06 / ENT-04 / MAT-06 / ASK-04, plus the data's own proofs). Loads TypeScript through `jiti`.
- **Elsewhere:** Neo home shows "93 September bank lines not reconciled" for Sannidhi until a run codes them; the steps list truncates long labels instead of scrolling the thread sideways.
- Verified headless at 1440 on the dev server: the whole chat run with policy, every canvas view, a Zaika Eats sales draft's subtask (1 Sep voucher date, "Documents 4 of 179 · Inbox › Reconciliation JP Nagar, Sep"), Sannidhi's HDFC lines in Banking, Needs attention and the home with three clients. Typecheck passes.
- **Phases 3–4 (same day, user: "go ahead with phases 3 and 4").** The engine now takes a period (`PERIODS`: September, and 1–15 October; `startRun(company, files, period)`); the data runs to 18 Oct (`STATEMENT_ALL`, `statementBetween`, `saleOn`, October debits including Amazon Pay and the LLP again). September's numbers are unchanged.
  - **Close** (`tasks/recon-close.ts`, view `close`): "Close September with the 1–7 Oct statement" reads `CLOSE_STATEMENT` into Banking (`bankingActions.importStatement`: only rows Banking lacks) and checks each receivable open on 30 Sep: collected (the credit shown), not due (expected after the statement: Swaadly 28–30 Sep, 8 Oct) or overdue (blocks). Each open suspense line is asked once: Swaadly's ₹10 → payment-gateway fee (Swaadly Commission) or carry; Amazon → this time / from now on / carry. `resolveSuspense` rewrites the voucher and its bank line. The card shows coverage, the evidence, the suspense schedule (opening · new · resolved · closing) and, outside the close, how many drafts are approved. "Close September" only when `closeReadiness` is ready; `closeRun` logs to Activity. Closing posts nothing.
  - **Banking status:** every coded line's `matchNote` starts with its status ("Ready for review" or "To suspense") and the run id; resolving suspense re-codes it.
  - **Learning** (`rules` in the store, `LearnedRule`, view `rules`, `tasks/recon-rules.ts` for "What has Neo learned…"): only from signed-off runs (LRN-04). DOC-06 format memory for every report read; "always" answers (CTRLX = Oota, every LLP transfer a loan) active at once; "from now on" (Amazon Pay → Office expenses) a shadow needing 3 confirmations; a tax-ledger rule waits for one approval; two contradictions send it to review. `questionsFor` skips what an active rule answers and turns a shadow into a "… again?" confirmation.
  - **October run** ("Reconcile 1–15 October for Sannidhi Hospitality"): formats recognised, the statement's 1–7 Oct rows already in Banking (DUP-03, 28 new rows), receipts closing September's Agst Refs; asks 2 questions against September's 5 and says so; the rules card heads with questions per run (EV-LRN).
  - Evals: 27 (`tests/recon.test.cjs`), adding close evidence, suspense blocking and resolving, rules learned, October asking less, DUP-03, October balance and coverage, and the shadow at 2 of 3.
  - Verified headless at 1440: September → close (6 of 7 collected, Swaadly 28–30 Sep not due, ₹10 resolved, closed) → October (2 questions, 6 rules applied, 140 drafts) → "What has Neo learned" → Banking's HDFC lines across both months.
- **Fixed (20 Oct 2026):** the 179 sales drafts were in the store but hidden: Sannidhi was never in `startedCompanies`, so the Inbox and the registers drew the empty kickstart queue. `createDraft` (store.ts) now marks the draft's company started, for every Neo or person draft.
- **Not built:** Koramangala's own run; LRN-06's six-month expiry (contradictions are counted); reconciliation of drafts approved after the close. Known: editing `use-recon.ts` in dev hot-reloads its store empty (cards go blank until a new run).

## Neo asks once: the decision sheet (20 Oct 2026)

User: "the number of inputs I give on every conversation is too much"; questions should be "very well defined and structured". Diagnosis: one question per turn, always serial (a September recon was 15 inputs end to end); questions Neo could answer from the books still asked; questions written as two-line paragraphs with rule IDs; answers and the sign-off as separate steps; no sense of how many were left. The user chose the **decision sheet** over "assume, review at sign-off" and a tightened one-at-a-time flow.
- **The sheet** (card kind `decisions`, `components/neo/common/decisions-card.tsx`, `NeoDecisionItem` in types): every question a run needs, on one card. An item is one line (`question`), `why` folded behind "Why", `options` with `recommended`. Neo's pick is preselected and marked Recommended; the other answers fold behind "N other answers". Items with `settled` (the evidence: "collections equal Sales on every day") fold under **Already settled** with Change. `when` hides an item until another item's pick allows it (Drive folder only with Drive). `recommended: ""` means Neo has no basis: nothing is picked, no tag, every answer shows, and the button reads "Answer N more to continue" until it's answered (`unanswered` in `utils/pages/neo/decisions.ts`; Ctrl ↵ waits too). Answered, it reads as a short summary with your changes marked.
- **One button answers and acts.** The sheet's foot carries the sign-off (risk line + buttons from `useSignoff`), so "Use these and create drafts" is the run's sign-off. Tasks call `decide(api, title, items, actions)` in `tasks/shared.ts`; it returns `{ choice, picks }`, strips "Suggested" from hints, and replays like any card (runtime copies `items` back on replay and edit).
- **Never ask what has one working answer.** No reports / bills / statement attached → Neo reads the sample and says so in the step ("Reading the sample: Sannidhi's September reports"). The batch instruction falls back to the sample's, shown on the settings card.
- **Inputs per flow, before → after** (counted headless at 1600): recon setup 4 → 1; recon run 7 → 1 (the sheet creates the drafts; with nothing to ask, the register's sign-off is the one input); close 4 → 1 (carrying suspense is the recommendation, so the close goes ahead without a guess); batch entry 8 → 3 (settings check, exceptions sheet, register with ticks); collection setup ~8 → 2 (+1 Google consent if a Gmail label is chosen; choosing WhatsApp on the sheet is the go-ahead for the business number); create agent 3–4 → 1 (the sheet's buttons turn it on or save the draft); journal up to 5 → 1–2 (the amount stays a typed answer when the request doesn't give it); sales from purchase up to 6 → 2 (the voucher preview is still the create); chase up to 3 → 2 (the message preview is still the send); change by rule up to 3 → 2.
- **Still single questions:** picking a bill, typed amounts and contacts, Google's consent, the "Change …" buttons on the sales preview, batch actions and collections.
- Typecheck and `tests/recon.test.cjs` (27) pass.

## Questions asked the way Claude asks them; the recon summary table (20 Oct 2026, later)

User: "It's better to ask the questions just like how Claude chat does it", and the recon answer "lacks a recon summary table to let the user know whether the three records reconcile or not".
- **The question card** (`decisions-card.tsx`, still card kind `decisions` and `decide()`): a tab per question across the top (`NeoDecisionItem.header`, a word or two) with a tick once answered and a dot while open, then a **Submit** tab. One question at a time: the question in bold, the why under it, numbered answers with "(Recommended)" after Neo's pick. 1–9 or ↑↓ + Enter pick and move to the next question; ← → change question. **Something else** (`other: { fallback, placeholder }`) takes your words: the task gets `fallback` as the pick and the words in `notes` (recon run: suspense; close: carry; Neo says them back). The Submit tab reviews every answer (click one to go back), lists what your records settle, then the risk line and the buttons ("Submit and create drafts"). Recommendations are prefilled, so Submit can come at once; a question Neo has no basis for keeps Submit disabled. Answered, it collapses to question → answer. Helpers in `utils/pages/neo/decisions.ts` (`OTHER`, `applies`, `answered`, `unanswered`).
- **The questions rise out of the prompt box, and the box stays** (user: "This needs to emerge out of the input box itself just like claude", then "The input box still needs to be there"). While a run waits on a `decisions` card, `Composer` draws `QuestionsInBox` (message.tsx: the live card plus its sign-off) joined to the top edge of the prompt box, slightly inset, sliding up from it, capped at 60vh and scrolling inside. The prompt box stays underneath: its placeholder says what typing does ("Pick an answer above, or type your own · Enter sends it"), and Enter or Send answers the open question as Something else (`typed` / `onActive` props on the card) and moves to the next tab. A question without `other` can't be answered by typing; the box then says "Pick an answer above (1–N)". The thread draws nothing while it's live and keeps the answered record after. Page and docked panel alike.
- **Three-way summary** (`reconSummary(run)` in use-recon.ts; `summaryText` in tasks/recon-run.ts): said in the run's answer right after the payouts, sales and bank are proved, before the register. A verdict ("September reconciles three ways on 4 of 5 channels. Swaadly: ₹10.00 short in the bank.") and a table per channel: POS sales (for the days each proved payout covers) | Report gross | Net payout | Bank credit | Status (✓ Reconciled, ✓ Within ₹1, ✗ ₹10 short, No report), and a "With a report" total. Cash has no report (deposits are contras). Not-due payouts are listed under it. September: Card, UPI, Oota reconcile; Zaika Eats ₹0.01 round-off; Swaadly ₹10 short. Six columns so it fits the chat; prose table cells no longer break inside words, and the first and last columns don't wrap (`styles/neo-workspace.css`).
- Verified headless at 1600: the recon run is 2 inputs (setup's one question, the run's three); the question tabs, Submit review and the table. Typecheck passes.

## Neo refined for small laptops; Agents became Skills; recon answers cut to the point (20 Oct 2026, evening)

User: "Refine the UI of the Neo and it's flows a lot more with precision", "We don't have any agents instead those are skills", users work on "smaller sized windows screens", and "Remove the unneccessary responses from the chat … for 3 way recon". Targets: 1366×768 and 1280×720. The user chose a Skills library with /, the Neo column folding to icons, and documents over the chat below 1440px.
- **Recon answers.** The run says nothing on the way: no "Before the first run…", no policy paragraph (its step reads "Drafted the policy from 1,284 vouchers · 6 from your books, 3 from the restaurant template"), no set-aside paragraphs, no tiles mid-run. Steps fold into one line. The answer is one message: verdict + summary table + "Not due yet: ₹10.6L…", **Needs you** (suspense lines with their reason, payouts worth a check, files set aside by reason, vouchers waiting), "Created 179 sales drafts and coded 93 bank lines. Nothing is approved or posted.", links, then the six documents as one strip and the Close chip. Setup ends "Policy v1 approved, effective 1 Sep 2026." The close ends with four lines (bank, open receivables, suspense, nothing posted). About 840 words became about 480, a third of it the table. `api.show(card, { open: false })` keeps closing documents from opening themselves; documents only open on their own from 1440px.
- **Document strip** (`DocStrip` in message.tsx; `segments`/`docOnly` in thread.tsx): two or more document-only messages in a row become one "Documents · N" row of chips with the type icon; the open one is marked.
- **Skills** (`config/pages/neo/skills.ts`, page `components/neo/page/skills.tsx`, route `?module=NEO&page=skills`; `page=agents` and `?module=AGENTS` still land there). 18 skills in five groups (Reconcile, Enter, Collect and chase, Check, Ask the books), each with a slash, one line on what it does, what it works from, rules learned (recon), and Use (prefills the prompt box for /move and /spend via `prefillComposer` / `useStartChat(prompt, { prefill })`). Skills that can run on their own (Document collection, Bill validation, Duplicate check, GST check, TDS check, Bank mismatch review) show "Runs automatically · daily · last run 10 Oct", "N to review" (findings under the row), Settings or Run automatically. POS-only skills are disabled with the reason on other clients. The / menu is generated from the same list (`NEO_COMMANDS`). The create-agent task answers "… to run automatically" and speaks of skills; visible "agent" wording is gone (agents.tsx deleted, backup in the session scratchpad).
- **Small screens.** The Neo column folds below 1440px to a 52px strip (New chat, Chat, Skills, Needs attention with count, Activity, Recent chats in a menu, Show chats); the choice is remembered (`aia.neo.navOpen`). The chat title and its menu sit in the top bar's trail (`Crumb` may be `{ node, label }`), so the chat has one header row; the old 56px title row is gone (a slim row with the menu button remains below 1024px). Documents on Neo's page open as a sheet over the chat below 1440px, leaving 360px of the thread and its prompt box. The reading face steps down to 15.5px (panel 14.5px) below 1440px. The home starts higher and has "All skills". The prompt box reads "Ask Neo, or type / for a skill". The Skills page has no second heading: its row is the count, the / hint and search.
- Verified headless at 1366×768 and 1280×720 on the dev server: home, Skills, Needs attention, the recon run (2 inputs) end to end, a document opened over the chat, the docked panel. Typecheck passes.

## Neo is per company (20 Oct 2026; supersedes the cross-client parts above)

User: "Neo should be per company based, there should be no option to switch companies separately in Neo." The top bar's company switcher is the only way to change company. The user chose to scope the firm-wide views to the company too, and to have Neo say so when a request names another client rather than switch.
- **Chats belong to a company** (`NeoChat.company`; seeds: Arkaya's "Find unpaid invoices", the rest Anvaya's). The runtime files a chat under `chatCompany` and exposes only the current company's chats, so Recent chats in the column and the panel follow the top bar. Switching company in the top bar keeps the chat filed under its own company and starts a new one. A live run is stopped by its company guard first, and the new chat starts once the stopped notice is written. `openChat` refuses another company's chat.
- **No switching from Neo:** the composer's company pill (`CompanyPill`) is gone. A request naming another client ("Who owes Arkaya money?") gets "Neo here only answers about X. Switch to Y in the top bar…" and runs nothing; "What about Arkaya?" re-asking is gone. `goTo` never changes company: a link or record from another company answers the same way.
- **Needs attention** (`components/neo/brief`, `useCompanyBrief` / `companyBrief` in use-firm-brief.ts) is this company's brief: its deadline, the overnight line counted for this company, a "What needs you" list with Open per signal, due next, and this company's chases. The other-clients row and the client ranking are gone. The nav count is this company's.
- **"What needs me today?"** (triage) answers for this company; asked "across my clients", it says Neo works one company at a time. Suggestions and examples use "What needs me today?". Today's overdue line and ask-books' "nobody is overdue here" no longer point at another client. The recon tasks on a non-POS client say to switch to Sannidhi Hospitality in the top bar, with no chip that would name it.
- Verified headless at 1600 on the dev server: no pill; the Arkaya question declined with the company unchanged; switching to Arkaya clears the chat and lists only its chat; back on Anvaya its chats are there; triage "across my clients"; Needs attention for Anvaya. Typecheck passes. `firmBrief()` still computes every client (used by `companyBrief`); `MOCK_FIRM_REST` is now unused on screen.

## Neo's documents read as documents (20 Oct 2026)

User: documents in Neo's canvas looked like "random AI slop output". The cause was structural: each was the chat card blown up (grey page, a bordered box, a grey bar repeating the header's title), the finding sat in a grey meta line, every row carried a status (180 green dots on Sales to payouts, "Active" ×6), engineering rule IDs showed as coloured chips (a red LRN-03 read as an error), every row had an uppercase kicker, and each re-show became a new document (13 in one recon chat). The user chose **three document types** and **one document, updated, per repeat**.
- **Primitives** (`components/neo/common/doc.tsx`): `DocPage` (white, 760px measure), `DocLede` (the finding in the reading face, then one context line), `DocBar` (segmented share + legend that doubles as totals), `DocSection` (heading, total or verdict on the right, a firm ink rule; collapsible with `defaultOpen`), `Mark` (a status word, only where a row differs from its section), `Notes` (rule hits as plain sentences; soft rules amber; the ID only in the tooltip), `DocFootnotes` (standing rules as small print at the foot).
- **Shapes** (`docShape` in `utils/pages/neo/canvas.ts`): **Ledger** (reports, payouts, sales, bank lines, register, drafts: exceptions first, e.g. Payouts' "Needs a look" with each reason), **Rulebook** (policy, what Neo has learned: two-column terms, grouped), **Statement** (the close: each question's answer in its heading, the suspense schedule as one equation, the signature at the foot). Anything else is a **record** and keeps its own card on the grey canvas.
- **Merged repeats:** `canvasKey` (recon views only; vouchers and change sets are edited per message, so each stays its own). ‹ › steps documents, not showings; the header says "updated once in this chat"; an earlier tile opens the same document (`sameDoc`). Recon views read live, so there are no snapshots of earlier versions.
- **Icons:** ledger `Ledger`, rulebook `BookOpen`, statement `Stamp`, voucher `Receipt` (`docIcon` in message.tsx), in the canvas header and the thread tile.
- Sales to payouts: no per-cell dots; not-due cells sit on a tint (the month's open tail reads as a shape), with a total row and column. Bank lines group by where the coding came from (suspense, your answers, your rules, history) and lead with the ledger, the narration underneath in the UI face.
- Verified headless at 1600 on the dev server through setup → September run → rules → close; all nine documents. Typecheck and `tests/recon.test.cjs` (27) pass. Not done: the record cards (voucher, batch, change set, diff, collection setup, dry run, long lists) are unchanged inside the new shell; dark mode not checked.

## A bill handed over for review is a subtask of its chat (20 Oct 2026)

User: on a bill opened from Batch drafts, the dock showed the whole batch chat, which was "confusing and not intuitive"; the bill's actions should be "a kind of subtask inside the main chat". The user chose the hybrid of a subtask thread and a review mode.
- **When:** the bill is in a review set of the chat on screen (`utils/pages/neo/review-sets.ts`, `subtask = { itemId, set }` in the runtime). Sets: a voucher-entry batch (its card; drafts in register order, named "Batch B-…"), and any list card with `review` set, so far Document collection's "Collection results" (`review: "Collection run"`, rows in the card's order). The user asked for the collection agent chat to work the same way. Anything else docks as before.
- **Dock on the bill** (`components/neo/bill-subtask.tsx`):
  - Header: breadcrumb "‹ {chat title} / {bill no.}". ‹ goes up to the chat (`dockView`); Recent chats and New chat hide while on the bill.
  - No navigation in the dock (user: "Having the bill navigation in two sections is confusing, just keep the navigation in the form"). Opening a batch bill sets the store `queue` to the batch's drafts in register order with `queueFrom` "inbox:{set name}", so the form's counter reads "Documents 9 of 9 · Inbox › Batch B-1020-01" or "Documents 4 of 5 · Inbox › Collection run" and its ‹ › and Approve & Next walk the batch.
  - Checklist (`utils/pages/neo/bill-checks.ts`). **Collected bill** (`collectedReview`, from the run's receipt and the document as read): unreadable, held (unless only for the missing number), linked to a bill already in, possible duplicate, vendor not in masters (`bill.vendorMissing`), no supplier invoice number, fields the reading was unsure of, the ledger read from the lines; folded: where it was collected from, the total, the bill date. **Batch bill** (`billReview`), read from the register row, so every line says what Neo did and stays true after the form is edited. **Needs you:** new vendor (GSTIN check), a ledger or cost centre Neo picked, reverse charge. **Matched** (folded): ledger/centre from the instruction or a rule, total vs the PDF, GST, TDS. Ticks are the accountant's notes (`use-bill-checks.ts`, in memory) and never gate Approve. Approved: "N left in the batch", or **Back to {chat}** once every bill is done.
  - Thread: only the turns asked from this bill. Composer reads "Ask about {bill no.}".
- **Scope:** a request sent from the bill view is tagged `NeoMessage.scope` (its run's replies via `runScopes` / `scopeOf`). A set-level request ("batch", "collection", "this run", "all the drafts", "the rest") is answered in the chat and the dock goes up to it. In the chat, each bill's turns fold to one line, "On KPR/114 · N questions ›", which opens that bill.
- **Fixed on the way:** opening a record closes the canvas (it covered the form); the register's note for a freight bill whose ledger Neo chose said "Freight isn't freight".
- Verified headless at 1440 and 390 on the dev server: KPR/114 from the drafts canvas, tick, bill question kept in the subtask and folded in the chat, a batch-level approve from the bill going up to the chat, approved bill; the form counter naming the batch. Collection: setup chat → Turn on → HT-0927 from Collection results, its checklist, a question folded in the chat. Typecheck passes.
- **Not built:** a bill-scoped answerer (a TDS or ledger question on the bill still gets the general fallback); a set's bill opened while another chat is loaded docks as a plain record; the collected-bill checklist misses a new vendor when the document doesn't carry `vendorMissing` (HT-0927 shows New on the form but not in the checklist).

## Neo voucher entry, phase A (14 Oct 2026)

User: "neo should be helpful in doing the core accounting tasks like Voucher creation … creation of 10 bills from instructions and uploads." Plan artifact https://claude.ai/artifact/4aPK6gptSju9SJVNHNB8Ex; the user chose phase A (batch purchases) in depth, then said "It should happen inside the chat interface, not in the main UI": the Batches page, its nav entry and the upload dialog's instruction field were removed. It revises part one's rule: one record → the screen; a batch, or context the document doesn't carry → Neo.
- **In the chat** (`config/pages/neo/tasks/batch-entry.ts`): the composer's clip attaches files or the sample (`NeoAttachment`, `startRun(text, attachments)`, chips on the user's message). Then: "Which bills?" if none → "What don't the bills say?" if no instruction → step "Read 10 bills" → **settings card** (`common/batch-card.tsx`, view `settings`: period, voucher date, GST registration, freight ledger, cost centre, TDS, narration; tagged Yours or with the AI mark when Neo chose; click to edit while live) → one `ask` per kind of exception, suggestion marked (goods not freight, cost centre not in masters, new vendors grouped, 194C(6)) → **register card** (view `register`: tick per voucher, a row opens to Dr = Cr and the source PDF, totals and reconciliation; the button reads "Create N drafts") → drafts card (view `drafts`, live statuses) with "Review in Inbox" and follow-up chips (`api.suggest`).
- **Follow-ups** (`tasks/batch-actions.ts`, "… batch B-xxxx-xx"): approve the clean drafts (a commit card listing them with the total; nothing guessed, no new vendor, no reverse charge — 5 of 9 in the sample), save the freight rule as client policy (`savePolicies`), undo the batch, review in Inbox. The run's Undo in Tasks also discards the batch.
- **Store:** `hooks/pages/neo/use-batches.ts`, types `types/pages/neo/batch.ts`. Cards read the batch live from the store. In memory; a reload loses batches (the drafts stay in the Inbox store until it reseeds).
- **Sample:** `config/pages/neo/mock-batch-documents.ts`, ten Harihar plant bills (HRH-01…10) printed by `scripts/source-docs/generate.cjs` to `public/docs/HRH-*` with regions appended to `mock-source-documents.ts`. When re-running the generator, existing PDFs come out byte-different; restore them and keep only the HRH additions. Attached files are matched to the sample by file name; any other file is listed as not read.
- **Checks in the store:** masters = the chart's sundry creditors plus vendors with approved bills (name-normalised, so "Blue Dawn" = "Bluedawn"); goods = qty + non-99 HSN; RCM = GTA SAC with no tax printed (5%); TDS 194C at 2% / 1% (PAN 4th letter P/H), single > ₹30,000 or the year (`MOCK_VENDOR_TDS.priorFyTotal` + earlier batch bills) > ₹1,00,000, 194C(6) declarations; duplicates within the batch and against the Inbox by vendor + invoice no.
- **Ledgers are the AP book's:** "Freight Inward" in an instruction resolves to the form's "Freight & Cartage Inward" (every word said is in the name); other services take the ledger their SAC is filed on. `config/pages/neo/ap-ledgers.ts` is a hand copy of the AP engine's `MASTERS.expenseLedgers`; change both together.
- **Drafts are ordinary items:** `itemFromMock` on the sample document with the batch's answers, `neoCreate` (Needs Review, `preparedBy` Neo), `Item.batch = {id, instruction}`. The document carries `neo` (`NeoPrepared` in types/pages/inbox): ledger id, cost centre id, narration, the year-to-date before the bill, a TDS exemption, a reverse-charge rate. `apDocumentFor` hands those to the AP form instead of blanks.
- **AP engine change** (`public/ap/index.html`, rebuilt into sheet.js): `suggestTdsLines` reads `SAMPLE.fyServices` and `SAMPLE.tdsExempt`, and `seed()` turns reverse charge on for `doc.reverseCharge`. A re-sync from upstream must keep these. The form agrees with the register: Malhar 0431 deducts ₹500 on the yearly limit, Om Sai nil under 194C(6) and RCM ₹2,100 excluded from the total with the RCM ledger dialog.
- **Inbox:** `?batch=<id>` filters the list to the batch with a strip (counts, the instruction, Open in Neo), so Approve & Next walks it. Review and approval stay in the main UI.
- Verified headless at 1440 in the panel: attach sample → instruction → settings → 4 questions → register (row open) → Create 9 drafts → approve the 5 clean → Review the rest. Not built: phases B–E; the stock item for the boxes is the AP form's own proposal.

## GST Reconciliation reads like the other modules (8 Oct 2026)

User: "clean up GST Recon and make it polished as well, to have the same clarity of other modules". The user chose the name "GST Reconciliation" and a compact summary strip on Summary only.
- **Name:** GST Reconciliation in the sidebar (no GSTR-2B tag), the trail and the page title. The sheet is "New Reconciliation".
- **Page pattern:**
  - Row 1: tabs **Summary · By Month · By Vendor · Invoices**, each with its row count, beside Export and New Reconciliation (`PageTopBar`).
  - Toolbar: search (By Vendor and Invoices only, where it applies), then GSTIN and Period.
  - The PageHead, the three KPI cards and `ResultTabs` are gone from the page.
- **Summary strip** (`SummaryStrip` in gst/table-parts): Matched 84 of 108 · To review 36 · ITC at risk, on Summary only. Each figure opens Invoices filtered to its statuses.
  - Invoices replaces its two little tables (2B/PR/tax difference, ITC split) with the same strip, counted over the filtered rows.
- **Tables:**
  - Headers are shorter: GSTR-2B / Purchase Register / Difference (2B − PR) over Invoices · Taxable Value · Tax. Month and Vendor use Invoices · Taxable Value · Tax · Status (Matched · Probable · Missing). "(₹)" is gone; the figures carry it.
  - The first column (status, month, vendor) is pinned (`PIN_LEAD`) and never truncates.
  - Differences use `Diff`: signed, in normal ink, a faint dash for none. Red is kept for ITC at risk and the Missing in 2B chip.
  - Summary and By Month have no sort buttons: six statuses in a fixed order, and months by date. Without them both fit at 1440. By Vendor and Invoices keep sorting.
  - Invoices: no Sr.No; Reco Status at 200px; ITC is the in-cell picker (`CELL_TRIGGER`, faint "No Action"). By Vendor and Invoices page at 25.
- **Sheet:**
  - "New Reconciliation", with a line naming the organisation (the organisation box and the "Compliance" eyebrow are gone).
  - Three sections in the review form's style: GSTIN and Period (side by side), GSTR-2B and Purchase Register. Each section shows its state as a dot-chip in its head ("108 invoices", "Map the columns", "1 file ready").
  - GSTR-2B offers Fetch from GST Portal and Upload GSTR-2B File as two tiles, until one has worked.
  - Delete bins are faint, red only on hover.
  - Footer: what is missing, on the left, while Run is off; Cancel and Run Reconciliation on the right.
- **Empty period:** the shared stage empty state (GSTR-2B invoices → Purchase registers → Reconciled) with Start Reconciliation. Not yet checked in a browser.

## GST Reconciliation as a reconciliation ledger (13 Oct 2026, supersedes the Summary strip and Tables rules above)

User found the polished tables "very pathetic" and chose the ledger direction over an action-card queue or more refinement.
- **Overview on Summary** (`ReconOverview`): "84 of 108 GSTR-2B invoices" with its share, ITC at risk on the right, and every status as one segmented bar with a legend. Segments and legend entries open their invoices.
- **One colour per status** (`STATUS_LOOK`): Fully Matched green, AI Match indigo, Manually Matched teal, AI Probable amber, Missing in PR grey, Missing in 2B red. The bar, legend, chips and mini bars all use it. Every status is a chip with a soft ground (`MatchStatusPill`).
- **Ledger tables** (`breakdown-table.tsx`, Summary / By Month / By Vendor): 2B beside PR under small-caps group names (Invoices, Taxable value, Tax), then one Tax gap column instead of the three Difference columns. Rows are ruled; columns are not, except where a group starts. This deliberately departs from the app-wide column rules (7 Oct) for GST only.
- **Summary** sits in two sections, Matched and Needs attention, each with a subtotal, then Total. Only Missing in 2B's tax gap is red.
- **Whole rupees** on Summary, By Month, By Vendor and the Invoices strip; paise stay on the invoice lines.
- **By Month / By Vendor** end with a Matched column: a small matched / probable / missing bar and "7 of 12". By Month shows Total only with more than one month.
- **Invoices:** no column rules; a dashed hairline inside a 2B/PR pair and a firmer rule between pairs; the pinned ITC column has a left edge. Empty sides are a faint "—".
- **Sheet:** section titles in ink, not brand; file status reads "Extracted".

## Where review happens: one queue, many views (8 Oct 2026)

User: "Inbox has all the document types and there are a separate modules as well. When the user wants to review the document where should it get pointed to?" The user chose Option B over making the Inbox the only review place.
- **Two doors, one review screen.** The Inbox lists every book; each register's Needs Review lists its own (Purchases, Sales, and now Journals). Both open the same screen (`/inbox?id=…`). The firm owner clears the Inbox; a book clerk works their register; neither is sent to the other's list.
- **The Inbox owns document problems, books own voucher review.** Received, Extracting and Failed stay in the Inbox only: a file not yet read belongs to no book. A book's Needs Review is Needs Review + Duplicate (`tabRows`), so it always equals the Inbox's Need review + Duplicate for that book.
- **The list you came from is the queue.** Registers pass the rows on screen (`onOpen(item, ids, tab)`); the store keeps `queue` and `queueFrom` ("inbox:<tab>" or "<route>:<tab>").
  - The counter names it: "Documents 2 of 9 · Sales › Needs Review".
  - Back is "Back to Sales" and returns to that tab (`exitHref`, `?tab=review`). A document opened from a link or a notice isn't in the queue, so its way back is the Inbox.
- **Approve & Next stays in the list and in its book.** At the end of a book's list you land back on it with a toast: "<Book> is clear", how many documents other books still have, and Open Inbox.
- **"Post as" to another book mid-review:** you stay on the document (you just chose to re-type it). The counter reads "Moved to Journal Vouchers", a toast says where it now waits, and Next and Back keep to the original list. This deliberately differs from the proposal, which was to skip ahead.
- **Notices:** "N bills ready for review" opens that book's Needs Review. Notices about unreadable files and duplicates open the document, with the Inbox as the way back.
- Review-tab rows show Status (the Inbox's dot-chip) in place of Sync Status on Sales and Journals.
- Not tested in a browser: the "Moved to" state. The seeded sales invoices can't be approved without completing their fields, so the end of the list was tested on Journals.

## Notification centre (8 Oct 2026)

User: "Work on a full fledged notification centre for this with proper end to end plan." The user chose a popover from the bell (not a side sheet), with a full page too, and left the scope to us: every module, with notices only for moments that really happen in the prototype.
- **Two kinds, and they leave differently.** *Needs action* (unreadable file, duplicate, ready for review, sync failed, voucher out of date in ERP, master not in ERP, statement rejected, GST portal OTP, file import failed, split ready) clears when the work is done (`resolvedAt`), not when it is read. *Updates* (arrivals, statement read, GSTR-2B in, reconciliation ready, sync done, Post as finished) clear when read.
- **Grouping:** "6 bills ready for review" is one notice per book with its item ids as `refs`; approving or deleting one drops it, and the last one closes the notice. Arrivals fold per sender for 15 minutes.
- **Bell** (`components/notifications/bell.tsx`, mounted in the top bar in place of the stub popover): the badge counts unread for the organisation on screen. The panel has Needs action and Updates tabs, mark all read, settings, a line for each other organisation with open work (with Switch), and View all. The tab title carries the count.
- **Rows** (`common/notification-row.tsx`): module glyph in a 32px box, with severity only as a 7px corner dot. The title is the row's stretched link and shows a brand dot while unread. Action notices get one outline button. Read toggles on hover. Resolved actions read "Done".
- **Page** (`/notifications`, `pages/notifications` re-exports the workspace and the view chain checks `router.pathname`): Needs action / Updates / All, search, a Module filter, Unread only, rows by day, the pager.
- **Settings** (bell gear, the Preferences menu, the page): a group × channel matrix (In app, Email, WhatsApp), an email digest and urgent pop-ups. In app only hides updates; action notices always show. Saved to localStorage `aia.notifications.prefs`; email and WhatsApp are stored, not sent.
- **Urgent toasts:** critical notices toast with a View button, unless the module already toasts that moment (sync results, split ready).
- **Store:** `hooks/pages/notifications/use-notifications.ts`, module-level, reseeded on load. Inbox notices are derived from the store by `use-inbox-notifications.ts`; the rest seed from `mock-notifications.ts`, every entry standing on an existing mock state.
- **Deep links added:** `?sync=failures` narrows to the last run's failures; `?module=AP&tab=uploads&split=<id>` opens Bill Uploads and the split review.
- Known gap: a full sync run couldn't be exercised headless because the seed has no approved vouchers to sync.

## Source documents and the field highlighter (7 Oct 2026)

User: "I want the prototype to have some real bills and invoices as the data source… build the text highlighter feature where when the user reviews a field the source of that field in the document gets highlighted and zoomed in."
- **The documents.** No openly licensed, real, filled-in Indian GST invoices exist without real GSTINs, so the user chose to generate documents for the demo cast.
  - `scripts/source-docs/generate.cjs` prints one document per seeded bill, sales invoice and journal from `mock-inbox.ts`. Headless Chrome writes `public/docs/<id>.pdf` and a 2x `<id>.png`, and the boxes of every `[data-src]` value go to `config/pages/inbox/mock-source-documents.ts` (generated; never hand-edit). Re-run it after any mock change.
  - Five templates are modelled on real Indian paper: a boxed TallyPrime tax invoice (most suppliers, and our own sales), a corporate ERP invoice, a BESCOM HT bill, a filling station's bill of supply, and an internal journal note.
  - The incidental detail is deterministic: e-invoice IRN/QR, e-way bill, bank details, PO numbers. Avani's invoice number sits under a RECEIVED stamp, which is why it is flagged.
  - A small footer marks each page as a demo with fictitious identifiers.
  - JV notes carry `referenceNo` and `date` in the mock (`InboxJv`), and the seed uses them.
- **One viewer.** `preview.tsx` now draws the page image when a document exists, and the facsimile only for hand-raised items. On AP it is portalled into the engine's `#doc-preview` (`ApSheet`'s `preview` prop); the engine still shows and hides the pane, and its own bar and body are hidden (`.has-react-preview` in `sheet-bridge.css`).
- **Follow fields** (`ScanText` toggle in the viewer bar, on by default, remembered in localStorage `aia.inbox.followSource`):
  - `useSourceFocus` listens for document `focusin` and `pointerdown`.
  - `sourceTargetOf` maps the control to region keys, best first: engine `[data-bind]` header fields; engine line cells `tr.cr-tr [data-f]`, with the line matched by description, then position; React fields tagged `data-source` / `data-source-line` (the JV).
  - Fields with nothing printed (ledger, voucher no., cost centre) clear the box. Focus outside the forms leaves it.
  - The value gets a brand box with its field name as a tag. The rest of the page dims and a line's row is tinted.
  - The camera zooms to read the value: up to 2× fit width, or it only pans when the zoom is already comfortable. It moves in 260ms and stops on wheel or press. Reduced motion jumps straight there.
  - The tag and border are scaled back with `--zinv`, because `zoom` takes no `calc()`.

## Empty states show where the documents are (8 Oct 2026)

User: "Work on making the empty states more graphical and impressive with useful information." The user chose direction A, "Where your documents are", over a blank ledger page and a big zero.
- **One component:** `components/inbox/v2/empty-state.tsx`. `EmptyBlock` (banking/table-parts) and banking/page-parts `EmptyState` now delegate to it. The workspace's local `EmptyState` remains only for the permission, unavailable and deleted-record screens.
- **The graphic is the information.** `flow` draws the stages a document moves through as boxes joined by the ledger rule, with live counts. The stage on screen is raised in brand tint, and the button acts on the stage that holds documents.
  - Registers: Received → Needs review → Posted (`registerFlow` and `RegisterEmpty` in register.tsx; Purchases uses it too). Every book has its own Needs Review tab, so the button switches to it (`hasReviewTab`); `onOpenInbox` is only a fallback for a register without one.
- **Sales Needs Review (8 Oct 2026, user: "Sales module needs a 'Needs Review' section as well"; Journals got one too, see "Where review happens"):** the tab sits between All Invoices and Uploaded Invoice, as Purchases has it. It lists the sales invoices not yet approved, in the register's columns, with Status (the Inbox's dot-chip) in place of Sync Status, because a document in review has nothing in ERP yet. Rows open the review form. `?module=AR&tab=review` opens on it.
  - Inbox tabs: Received → Needs review → Approved.
  - Bank transactions: Needs review → Accounting ready → Synced to ERP.
- **Other uses:** `icon` gives one glyph tile, for a list with nothing before it (masters, statement logs, uploads, GST). `filters` + `onClear` gives the filtered-to-nothing variant: the active filters as chips and Clear filters.
- Fixed: Purchases/Sales/Journals and Bill Uploads used to say "Nothing posted/uploaded yet" when a search or filter was the cause.
- Stages fade in 70ms apart (tailwindcss-animate, off under reduced motion). Copy is in the accountant's voice and uses real counts.

## Master pages read as the review form (8 Oct 2026)

User: "Rework on the UI of this form and make it look a bit polished and similar to the patterns used in the AP, AR and Journal forms." Applies to New/Edit Ledger and Create/Edit Stock Item. The user chose to fold optional groups and to treat both pages the same.
- **One white panel** (`.form-panel`, 1040px, `FormJourney` in `form-journey.tsx`). The "In this form" rail, the welcome heading and the second required note are gone. The page header (`FormHeader`) runs on the same 1040px column.
- **No page heading** (user: "the headings inside the page are repetitive with the path already mentioned in the topbar"). The top bar trail names the page ("Accounting / Chart of Accounts / New Ledger", `pageCrumbs` in `workspace.tsx`). `FormHeader` is a slim bar: back chevron, then Cancel and Save, with the title as an `sr-only` h1. The module crumb ("Chart of Accounts", "Stock items") is a button back to its list: `Crumb` may be `{label, onClick}`. Group crumbs and the current page stay labels.
- **Thirds, never quarters:** `colsFor` caps at 3 and `FormCard`/`SwitchPanel` default to 3.
- **Quick picks** (Business expense, Supplier, Customer, Bank account) are a segmented control, `StarterPicks`, above Basic Details.
- **More details** (`MoreDetails`): Address, Tax registration and Opening balance fold on every ledger form. A bank ledger keeps Bank Account Details out, and a party ledger folds only Documents. Stock items fold Opening balance, with GST Details moved above it. A failing field inside opens the fold (layout effect on `[data-invalid]`).
- **Settings** switch lists are titled "Additional settings" on every form.
- Currency of Ledger is a white read-only box with a lock, not a grey disabled one. Opening Balance is one box with a Dr/Cr toggle inside it.

## Master form rework and split dialogs (8 Oct 2026)

User: "Master creation dialog box lacks a lot of UX. Rework on the cost centre split and godown split dialog boxes to match the current form patterns as well." The user chose to drop the tabs.
- **Master form** (`renderNmDialog`, both engines; the helpers sit above `nmControl`):
  - One scroll, no section tabs (`dialog-refinement.ts` no longer builds them).
  - **Party profile** (vendor or customer): Vendor/Customer (Name, Under, GSTIN, GST treatment, PAN) → Address → Credit & cost centres → Opening balance.
    - GST treatment is required. The GSTIN is required unless the treatment is Unregistered or Embassy (`req` may now be a function: `isReq`).
    - A party filed on a state shelf keeps the party profile (`profileFor`).
  - **Provenance:** a two-word caption beside the label (`.nmd__src`): "From the document", "From GSTIN", "From PAN" or "From address" (`fromCaption`), with the reason on hover. It shows only for real readings with a value; typing removes it.
  - **Under:** the AI's suggested shelf is a row with the AI mark and a **Use** button (`data-nmuse`). It replaces the old contradicting note.
  - **Duplicate check under Name:** "No vendor with this GSTIN in your books", or the match with **Use existing** (`partyByGstin`, `data-nmexisting`). Use existing sets the party on the bill.
  - **Checks:** the GSTIN check digit (`gstinCheckOk`), the PAN against GSTIN characters 3–12, and the GSTIN state against the address state. `nmReject` puts one red line under each faulty field ("Required" for missing ones), with no band. It opens the folded opening balance if the fault is there.
  - **Treatment ids:** the form lists full names (`TREATMENT_FULL`); a vendor or customer master stores the short id (`shortTreatment`).
  - Drafts read the PIN code out of the printed address.
  - **Layout:**
    - Switches and the fields they open are one bordered list (`.nmd__group--list` / `.nmd__item`).
    - The opening balance is a fold (`data-nmfold`) showing "None" or the amount.
    - Books open on 1 Apr 2026. Titles read Create Item / Ledger / Vendor / Customer, and the save button says the same.
  - AR seeds now pass the printed customer GSTIN, PAN and address (`arDocumentFor`, `printedCustomer.address`).
- **Split dialogs** (`#cc-dialog`, `#gd-dialog`):
  - Header: title, with the line and amount underneath (`.alx__titles`).
  - A meter says what is left and draws it (`.alx__meter`): per category for cost centres, for the whole line on godowns.
  - Plain column labels, 38px fields with % / ₹ / unit affixes, a bin per row, and "Fill remaining".
  - Save is never disabled. A failed save marks the rows under them (`tried`) and turns the footer status red. When complete, the status is green.
  - Styles are at the end of `dialog-workspace.css`.

## Godown split (7 Oct 2026)

User: "There should be an option to split warehouse/godowns as well." The user chose a dialog, to match the cost centre split.
- **Where:** AP and AR stock lines, in the table's Warehouse/Godown cell and in the line sheet. Journals have no godowns.
- **Picker:** "Split godowns" is a footer action with the `i-split` glyph, like "Split cost centres". It is disabled until the line has a quantity. Once split, the cell reads "Split · N godowns", the breakdown is on hover, and the menu offers "Edit split…".
- **Dialog:** "Allocate Godown" (`#gd-dialog`). It reuses the `.ccx` markup and its styles; `dialog-workspace.css` now targets `:is(#cc-dialog, #gd-dialog)`.
  - Rows are godown and quantity. The amount is the row's share of the line's taxable value, so a discount divides too.
  - The badge reads "12 MT of 20 MT". Save stays disabled until the quantities total the line's and every row has its own godown.
  - The line's godown seeds the first row. A one-row split saves as a plain godown.
- **State:** `row.gdSplit = {rows:[{godown, qty}]}`. It is mutually exclusive with `row.godown`: picking a godown in the cell or the bulk bar clears the split.
- **A quantity changed after splitting:**
  - The cell turns amber (`.cr-godown.is-mismatch`), live while typing (`gdPatchCell`). Its title gives the gap ("short by 4 MT").
  - The engine's `validate` adds `__godown` (Item Details), so approving is refused.
  - BillReview lists it in Needs you.
- **Out to the inbox:** `gdOut` in both bridges (`index.html` and `tail.js`) puts `godown` and `godownAllocation [{godown, qty, unit, amount}]` (names) on each stock line of `Form.lines`.
- **Posted record:** a Godown column appears when any line carries one, with "Split · N godowns" and the breakdown on hover.
- **Code:** the engine block starts at `GD_SPLIT` in `public/{ap,ar}/index.html`. Rebuild both sheets after editing it.

## Cost centres (5 Oct 2026)

Modelled on ERP and production (`aiaccountant-app`). ERP only; Zoho reporting tags and banking are out of scope.
- **One master set:** `config/pages/inbox/mock-cost-centres.ts`. It holds flat categories (Department, Project, Region, Sales Channel), a centre tree (`parentId`), and classes that are real percentage splits. The AP and AR engines carry a hand copy in `MASTERS.costCentres` / `costCentreClasses` with the same ids and names. Change both together.
- **Header:** a class OR one cost centre (`Form.costMode`), never both. Setting either clears every line's cost centre and locks the lines. Flipping the switch empties the header.
- **Lines:** a line holds one centre (`costCentre`) or a split (`costAllocation`, per category, each category totalling 100%). "Split cost centres" is a footer action in the picker, like "Create new …": the engines' `cselp__foot` with an `i-split` glyph, and the JV's `ComboBoxPanel` action. It opens "Allocate Cost Centre": `#cc-dialog` in the engines, `journal/cost-allocation-dialog.tsx` in the JV. Narrow cells read "Split · N centres"; the full breakdown is on hover.
- **Gating:** a line offers a cost centre only if its ledger has "Cost centres are applicable". The default is ERP's: Yes for income and expense groups, No for tax, asset, liability and party groups.
  - Engines: `ledgerCcOn` / `ccApplies`. An unresolved line follows the AI's proposed ledger, or that ledger's suggested Under group.
  - JV: `ledgerTakesCostCentre`.
  - The party line asks only when the party's ledger is flagged. Only Tejomaya (AP vendors) is flagged.
- **Form values are names;** the engines map them to and from ids in the bridge (`tail.js` and the copy inside `index.html`).
- **Sales upload:** the invoice's cost centre goes to the header and is never stamped onto lines. It must be a leaf centre.

## Goods are items, services are ledgers (7 Oct 2026)

User: "if the invoice has things which has a physical value for example like 'Deccan Laptop' it should be predicted as an item and the suitable purchase ledger for it should be predicted as well. Incase if it's a service then it should go under description and the ledger should be predicted for it." The same applies to sales.
- **Route per extracted line** (`config/pages/inbox/line-route.ts`, used by `ap-document.ts` and `ar-invoice.ts`):
  - A SAC code (99xxxx) or service wording (freight, support, AMC…) makes it a ledger line, even when the line carries an HSN.
  - Electricity (HSN 2716) is a ledger line.
  - Any other HSN, or a printed qty/rate, makes it an item line with qty, unit and rate.
  - A bare description and amount is a ledger line.
- **No exact match takes the closest existing item** (user's choice over proposing a new one).
  - It is `closestItemHit` in both engines: same HSN heading, then the form the line names (tower = desktop), then words in common, then the nearest rate.
  - It shows as a suggestion with its reason. A new item is proposed only when nothing is close.
- **The purchase ledger is set once per bill.** When most of the goods by value are capital goods, it suggests Purchase — Capital Goods (`suggestCapitalLedger`).
  - Capital goods are a capital HSN heading, not a consumable, and ≥ ₹5,000 a unit.
  - Otherwise local or interstate, by state.
  - A vendor's own past choice wins.
- The AR engine's item list carries the company's own oils, so sales lines have stock to match.

## Every form follows the review form (7 Oct 2026)

User: "Implement all the changes made on these forms to all the forms in the prototype." The AP/AR/JV review forms are the reference; every other form now matches them.
- **Shared pieces** (`components/inbox/v2/ui.tsx`, `styles/form-workspace.css`):
  - `Field` gets `optional` and `error` props. `OptionalTag`, `FieldError` and `RequiredNote` are new.
  - `Req` is a no-op: required fields are not starred anywhere.
  - `FieldCard` is a section rather than a card: a 14/600 brand title, a hairline above, a two-column grid with 16 rows / 20 columns, and an `aside` slot for `RequiredNote`.
  - `PageDialog` has a `footer` prop: a white band with a hairline above, right-aligned Cancel, then a specific primary.
  - `.modern-field` sizes any control inside a field to 38px, 6px radius and 14px text, with a brand edge and halo on focus and a red edge (no fill) when invalid. It matches triggers by `[role=combobox]` or `[aria-haspopup]`, so ComboBox and date pickers are included. Toolbars and filters outside a field keep 36px.
  - `Input`'s `error` is one 12px left-aligned line.
- **Forms brought over:**
  - Chart of accounts ledger page (`SwitchList` / `SwitchPanel`, no summary banner, scroll to the first invalid field).
  - Inventory stock item (GST switches as a list with dependent panels; HSN hidden while its switch is off).
  - Banking upload statement and transaction sheets (inline errors as well as the toast, a footer band, AI mark on the AI's Voucher Type).
  - GST column mapping, remark, link and portal auth.
  - Sales-upload save template, preview and saved-mapping picker.
  - The create vendor/ledger dialog.
  - Organisation create/rename (now a `PageDialog`).
  - Journal cost allocation (stays 32px in its table row).
  - The workspace's dialogs.
  - The engines' RCM/ITC, GST rate details (`#st-dialog` shares the `#nm-dialog` rules), cost centre, Additional Fields, Customise fields, bill allocation and line sheet dialogs.
- **Known leftovers:**
  - The shared `Notice` danger banner is still pink-filled. It appears on the sales mapping page's "map all mandatory fields".
  - Engine `.cr-sub` subheads are restyled only in `#cr-line`.
  - `#af-dialog` has no live entry point: `#btn-add-details` is never created, and `openAdditional` takes the click event as `only`.

## The AI mark (7 Oct 2026)

User: "Implement the usage of AI suggested or predicted icon throughout the prototype wherever it is required. It should be so thoughtful and relevant." The user chose the sparkle glyph and brand indigo.
- **One glyph, one colour.** Lucide's *sparkles* (`Sparkle`; `Sparkles` and `AiMark` alias it in `components/icons`), always `--pi-brand`, drawn duotone: the main star carries a 22% fill under its stroke and sits on a 20px `--pi-brand-tint` tile with a 5px radius. The user found the plain outline "very simple".
  - React draws it with `components/inbox/v2/ai-mark.tsx`, a focusable sparkle whose tooltip gives the reason.
  - The engines draw the same glyph as `#i-ai` via `AI_GLYPH` and `aiMark(reason)`, styled `.ai-mark` at the end of `bill-form.css`.
  - The old violet `--pi-ai-ink` and teal AI colours are gone from use.
- **When something is marked:**
  - Only a value the AI *decided*: a voucher type, ledger, item, predicted HSN, purchase/sales ledger, column mapping, bank categorisation or a bill-split boundary.
  - Values copied off the document are not marked: numbers, dates, amounts, GSTIN, and a journal note's printed ledgers. Values worked out by a fixed rule are not marked either: due date from credit, supply state from GSTIN, GST and TDS lines from the Act.
  - The mark goes once the value is edited or picked by hand, and it is never shown on a posted record.
  - One mark per decision: banking marks the row's Type, not Type and Ledger.
- **Where:**
  - The inbox Voucher type cell, while the route is the AI's and unedited (`aiPickedType`), with the route reason in the tooltip.
  - "Post as": the sparkle beside the reason line.
  - AP/AR line items and ledgers: the sparkle replaces the word "Suggested"; "New" keeps its word with the sparkle in front. A predicted HSN gets a small mark in its cell.
  - The purchase/sales ledger picker, with the reason kept as a kind (`purchaseLedgerAiKind`: habit / capital / supply) so it follows the bill.
  - The master dialog's header tag, banking's Type column, the GST and sales-upload column mapping, and the bill splitter's split boundaries and "AI proposed" pill.
  - The kickstart and loading screens use the sparkle decoratively for "the AI is preparing this".

## Priority form (6 Oct 2026, supersedes the 5 Oct rule below)

The user found the form carried too many fields, then drew the line: the voucher's own fields and the party with all of its details stay on the form, each in its own section. Everything else sits under **More details**. It expands in place, because footer sheets and dialogs were both rejected earlier.
- **Voucher type moved to the review header (7 Oct 2026, supersedes the next point while reviewing).** User: "Add the voucher type inside the post as section because that influences the voucher type as well. Both should be editable individually."
  - **One control, not two** (user: "They should be the same components not two different ones"). It is a grouped select labelled Post as (`#inbox-post-as`), and the trigger reads "Purchase Voucher / Debit Note": the book in grey, the type in ink, and the top bar's breadcrumb slash between them. A `›` there read as a second control beside the caret (user: "the two icons are confusing").
  - The menu holds each book as a group heading in a fixed order (Purchase, Sales, Journal), with hairline separators and that book's form types under it (`FORM_VOUCHER_TYPES` in `store.ts`). Values are `route|type`, because "Debit Note" is in two books.
  - `setVoucherType` changes the type within the book, or moves the document to the other book (`switchRoute`) with that type. A book's first type is what choosing the book alone used to do.
  - A workspace effect pushes the header's type into the AP/AR form's own (now hidden) select and fires its change. It retries, and runs again when a route switch ends. `apDocumentFor` and `arDocumentFor` also seed the type by name. The JV reads it from the store.
  - `.cr-type` is hidden only while `#inbox-post-as` is on the page (`body:has(...)` in `bill-form.css`). Hand-raised vouchers and posted records keep the type in the form.
  - With the title gone, "All fields required unless marked optional" sits on the Voucher heading's line, right-aligned. Its row is collapsed and the note offset 4px onto the heading's text line (same `body:has(#inbox-post-as)` scope).
- **Voucher type heads the form** on all three: it replaces the "Bill/Invoice/Journal details" title, because it is a voucher-level choice, not a field. It reads as one line, a "Voucher type" label beside an 18px title-style picker with no box until hovered, and sits 16px above the first section. The user found the first, stacked 22px version too big.
  - AP/AR: the engine's select lies invisibly over a `.cr-type-value` span that BillReview keeps in sync. A select sizes itself to its options' 14px text, so it can't be the title itself. `.cr-type` carries the engine's `#sec-bill`/`#sec-invoice` anchor id.
  - JV: shadcn's trigger, `.cr-type-trigger`.
- **The main card is a twelve-track grid**: thirds are 4 tracks, halves 6.
- **AP:** the Voucher section is in thirds: voucher date, voucher no., supplier invoice no. / bill date, due date, GST registration. The Vendor section is one row: vendor and billing address 5:7. At 1440 the name and the address both read in full; halves left the address 30px short.
  - **The vendor's details nest under the vendor field** (user: "nest the Vendor details inside vendor field"). GST treatment, GSTIN, source and destination of supply (and the vendor cost centre when it applies) sit in `#cr-party-details`, a tinted panel notched under the vendor box with the four fields in quarters.
  - It opens from a summary on the vendor's label line ("24AAGCA6469H1ZJ · GJ → KA ⌄", `.cr-party-toggle`). It opens on its own while any of its fields is open or wrong, and Needs you opens it.
  - Rejected along the way: the party at two thirds (too wide), the address at a third (truncated), a three-row halves layout and a two-row 5:7 + thirds layout (too much space). More details holds Accounting (cost centre a third, narration the rest; thirds with the purchase ledger) and Additional details.
- **AR:** the same, with Customer PO no., Invoice date and a Customer section.
- **Values off the master** (voucher no., billing address) are the same white field as the rest; the pencil marks the lock. The grey fill read as odd.
- **Cost centre is one picker, not a Class/Centre switch** (user: "a different approach instead of a toggle"). It offers "Set per line", a "Classes · split across centres" group, then the centres by category, so choosing is the whole decision.
  - AP/AR: `.cr-cc-pick` (built in `review-layout.ts`, values `class:<id>`/`centre:<id>`). BillReview flips the engine's hidden `#cc-toggle` when needed and sets `#cc-pick`.
  - JV: the shadcn Select sets `costMode` with the value.
- **JV:** a single Voucher section, with no More details (7 Oct 2026; user: "In journals there is only cost centre in the accounting section so you can just remove it and add cost centre to the main section"). The rows are voucher date · voucher no. · GST registration / reference no. · reference date · header cost centre (a third, 38px) / narration across the card. Every JV field is on the form.
- Section heads are `.cr-subhead--main` and always show. The toggle's collapsed line names the groups it holds ("Accounting · Additional details"). Open or closed carries to the next document, shared across the three forms.
- **A hidden field never hides a problem.** On AP/AR, once the form has loaded, a hidden field that turns open or wrong (the ledger, say) is surfaced above the toggle and stays there for that bill. Surfacing applies only while More details is closed; opened, every field sits in its own section (7 Oct 2026, user objected to Additional details errors showing under Vendor). An optional group with an error shows while the error lasts. Needs you opens More details when it jumps to a field still inside it. Every JV required field is in its Voucher section. Approve still checks every field.
- AP/AR are built as one card (`data-card="main"`) and one grid. CSS `order` places the surfaced fields above the toggle, so no engine node moves.

**Every form looks like the AP form (6 Oct 2026, "the other changes made on the AP form should be done in the rest").**
- `styles/bill-refinement.css` (palette, open sections with brand titles, 38px boxes, blue Items heading, tinted total cell, container queries) now covers AR and JV too. Its selectors are `:is(.ap-sheet, .ar-sheet, .jv-form)`, and `workspace.tsx` puts `.payable-review` on every route's review, not just AP.
- **JV is rebuilt on the bill's markup:** "Journal details", "All fields required unless marked optional", one main card of labelled boxed fields three across, the same More details toggle and Voucher subhead. The bill-form grid and priority rules include `.jv-form`, and the shadcn controls get the 38px box at the end of `bill-form.css`.
- **The JV total/progress header is gone, as on AP.** The totals card shows the total. A failed approve opens Needs you through the `JOURNAL_APPROVE_FAILED` window event from `workspace.tsx`.
- The last totals cell is Difference on the JV: brand while it balances, danger while it doesn't.

Everything else (voucher type and number, GST registration, GST treatment, GSTIN, supply states, billing address, ledger, cost centre, narration, Additional details) sits under **More details**. It expands in place, because footer sheets and dialogs were both rejected earlier. Its collapsed line shows voucher type · number · source → destination (IGST or CGST + SGST) · "+N more". Open or closed carries to the next bill.

**A hidden field never hides a problem.** Once the form has loaded, a hidden field that turns open or wrong (amber or red dot) is surfaced beside the five and stays there for that bill. An optional group with an error shows while the error lasts. Needs you opens More details when it jumps to a field still inside it. Approve still checks every field.

Built as one card (`data-card="main"`) and one grid. CSS `order` places the surfaced fields above the toggle, so no engine node moves.

## Optional fields (5 Oct 2026)

**The rule:** a field that is required, or that decides the posting or the tax, is always visible in its card. Everything optional goes in one Additional details block. This was settled after the user rejected three earlier versions: footer sheets, every field laid out, and everything behind dialogs.

- **Cards:**
  - Voucher, Vendor/Customer and Accounting show their fields in full.
  - The Vendor card holds the GST treatment, GSTIN, supply states and billing address.
  - Cards never fold on their own. A card folded by hand reopens when it has more to resolve.
- **Additional details** is the last card before Items. It holds every enabled optional group as one row, in this order: Order references, Ship to, Receipt & dispatch, Import & customs.
  - Each row shows the group's filled values, or a faint "Not filled", plus "Edit". There is no "+ Add" (27 Oct 2026, user: "Users cannot directly add fields in additional fields section"): what the section holds comes only from Customise fields.
  - Edit opens the Additional Fields dialog on that group alone: `openAdditional(groupId)` adds `.afd--single`, which hides the rail and the group switch and scopes validation to the group.
  - The engines draw the rows (`renderAddl`, `XF_ORDER`) into `[data-xf-slot="additional"]`. With no group on, the block says so.
  - Opening a group never moves the other groups (27 Oct 2026). Its fields open in a bubble under the whole line of groups, notched to the open group, which takes a brand edge. This is the same callout as the GSTIN's details, and both share one look ("the callout" in `bill-form.css`). Two versions were rejected: giving the open group the full line pushed its neighbours down, which read as fields swapping places; and a tab joined to a sheet.
- **Customise fields** (the engine's `#btn-field-config`) sits at the top of the form, on the Voucher heading's line after the required note (`.cr-section-tools`, 27 Oct 2026). Additional details is folded inside More details, so the button was easy to miss there.
- **Ship-to tax note:** when the ship-to state differs from the destination of supply, a note under Destination of supply says so and links to Ship to (`#xf-tax-note`).

## One dialog pattern (27 Oct 2026)

User, on Customise fields: "Simplify and improve the UI of this dialog box. Keep the pattern inside all the dialog boxes inside the prototype similar. Right now there are too much container elements." The dialog itself is the only container.
- **Head:** the title (18/600) and one line of what the dialog is for, on white. No band or rule under them. The close is a bare 32px icon button.
- **Body:** white, with no cards inside it. A section is a heading and its rows, set apart by space. A list is rows split by hairlines, with no box around it. Column labels are sentence case at 12/500, never small caps. A real table keeps its header.
- **Notes** are a line of text, not a tinted box. Errors stay red.
- **Foot:** white with one hairline above. A secondary action (Reset) sits on the left as text, then Cancel and one primary that says what it does.
- **Where:** the engine dialogs (Customise fields, Additional fields, cost centre and godown split, bill allocation, master form, GST rate, RCM/ITC, Create masters, Sync) follow it through the "One dialog pattern" block at the end of `styles/dialog-workspace.css`. That block is scoped by id, so it outranks the per-dialog blocks above it. React dialogs follow it through `PageDialog` (`components/inbox/v2/ui.tsx`).
- **Customise fields** (27 Oct 2026). The user rejected a polished rail as "pathetic" and then "sloppy", and then picked option C of three rendered directions (artifact https://claude.ai/artifact/R6K9PoGtzh9X8dxrRMqg9B). There is one row per group, in the section's order and under its names (Order references, Ship to, Receipt & dispatch, Import & customs). A row shows the name, a line of what it puts on the form ("5 of 5 · Order No(s), …" or "Off · not shown on the form") and its switch; the switch is what puts the group in Additional details. Clicking a row opens its fields as checkboxes in two columns, one group at a time. The list scrolls inside a fixed height, so the dialog never resizes. The buttons read "Reset to default" and "Save changes". Code: `renderFcDialog` in both engines; CSS at the end of `styles/dialog-workspace.css`.
- **Not yet brought over:** the one-off modals (bill splitter, sales processing, sync progress and result, journeys), the Radix sheets, and any cards that individual React dialogs draw inside their own bodies.

## Table interactions: do not change behaviour

The overhaul keeps every table interaction intact. Reskin the markup only.
- `hooks/pages/inbox/use-grid-keyboard.ts`
- `hooks/pages/inbox/use-column-resize.ts`
- `components/inbox/v2/table-sizing.ts` and `TABLE-RESIZING.md`
- the `EditableCell` contract
- the inline grid logic in `workspace.tsx`: column prefs, pin/order, resize, sort, `role="grid"` wiring
- engine-owned tables inside the AP/AR sheets

**DOM contract to keep:**
- `id={gridCellId(r,c)}`, `data-grid-row` and `data-grid-col` on navigable cells
- `data-filter-trigger` on header funnels
- `role="grid"` on the scroller and `role="none"` on `<Table>`
- the resize `role="separator"` span and its handlers
- `table-fixed` with an explicit width
- opaque sticky bookend cells
- copy reads `innerText`

Column `min` widths assume the current header padding, label font and 20px icon buttons. Changing any of these means updating `table-sizing.ts` minimums.

## Design system: Precision Indigo (current, branch `precision-indigo`)

On 3 Oct 2026 the user rejected the first overhaul ("Ledger desk", kept on branch `ledger-desk`). They asked to start over from the original prototype (`22f8270`) and apply the design system of `~/Downloads/ai-accountant-redesign-main`. That system is its `src/index.css` tokens plus the `src/workbench.css` overrides. They also asked for the table to adopt that design system while keeping the same interactions.

The reference app runs with `npx vite --port 5176`. `?screen=coa|inventory|cockpit` deep-links into its screens.

**User decisions:**
- The reference shell is adopted: navy workbench rail and a white 56px top bar.
- The in-house icon set is kept, at a 1.75 stroke.
- Dark mode is kept.

**Tokens** (`styles/globals.css`):
- Production's shadcn names are kept and re-pointed at Precision Indigo values. Alpha hairlines are flattened to opaque equivalents, because these tokens are read through `hsl()`.
- Raw design-system values are available as `--pi-*` and as Tailwind `pi-*` colours: `bg-pi-page`, `text-pi-ink`, `text-pi-body`, `text-pi-faint`, `border-pi-line`, `border-pi-line-2`, `bg-pi-head-bg`, `bg-pi-row-hover`, `bg-pi-brand-tint`, and the semantic `pi-success|warning|danger(-dot|-bg)`. These take no opacity modifiers.
- Radius scale: see "Radius ladder (9 Nov 2026)" below; it supersedes the older 12/16 card and modal values.
- Elevation: `shadow-contact`, `shadow-pi-1`, `shadow-pi-2`, `shadow-table`.
- **Fonts (4 Oct 2026):** Open Sans, the variable `public/fonts/open-sans-latin.woff2` (300–800), is the one UI family for text, headings and the `.fig`/`.type-kpi` figures (tabular numerals). IBM Plex Mono is kept for `.code` IDs. Both are loaded with `next/font/local` in `pages/_app.tsx`. IBM Plex Sans and Space Grotesk are no longer loaded, and the engine sheets follow through `--font` in `sheet-bridge.css`.
- **Type scale:** nine rungs, defined as `--type-*` in `globals.css` under "Typography":
  - 11/16 overline: uppercase labels only.
  - 12/16 caption.
  - 13/20 small: labels and table cells.
  - 14/20 body.
  - 16/24 lead / h4.
  - 18/28 h3.
  - 22/28 h2.
  - 28/36 h1 / KPI.
  - 36/44 display.

  Weights are 400 text, 500 labels, 600 headings and totals, and 700 for display only. Tracking is 0 at 16px and below and no tighter than −0.02em above that (Open Sans needs less than Plex did). The legacy Tailwind sizes (`text-xs/sm/base/lg`, `text-body-*`, `text-h*`) are re-pointed onto these rungs. Roles: `.type-*`, `.workspace-eyebrow`, `.page-title` (the h1).
  - **Typography hierarchy pass (27 Oct 2026).** User: "Implement a proper typographic hierarchy inside the prototype by defining a hygiene. Do it without missing any pages." The nine rungs are now the only Tailwind sizes: `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-lead`, `text-body`, `text-small`, `text-caption`, `text-overline` (theme-level `fontSize`, so Tailwind's own `text-xs…9xl` no longer exist; registered in tailwind-merge). Headings carry their weight. The rules (role by what the text is, one rung at a time, 11px only for caps, 700 only for display) are in the "Typography" comment in `globals.css`. Every `text-[Npx]`, legacy class and CSS `font-size: Npx` was moved to a role, chosen in context: dialog titles h2, sheet/panel and empty-state titles h3, KPI figures h1, card titles lead/600, lower-case 10–11px to caption. `npm run type:check` (`scripts/check-type.cjs`) fails on anything off the scale; `type-exempt` on a line, and the three paper CSS modules, are skipped. The engine sheets in `public/` keep raw px (already on the rungs). Baseline before the pass: commit `107f075`.
- **Spacing:** an 8-point grid with 4 for fine-tuning (4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48; 2 only for hairline nudges). Inside is always tighter than outside: control padding < field gap (`--gap-field` 16) < card padding (`--pad-card` 16/20) < gap between cards (16) < section (24/32) < page inset (`--inset-page` 24/40). Tailwind half-steps (1.5 / 2.5 / 3.5) are not used.
  - **Spacing hierarchy pass (27 Oct 2026).** User: "Implement a proper spacing hierarchy inside the prototype on all the modules", tables and density left out. Role classes read the CSS variables: `gap-inline` 8, `gap-stack` 12, `gap-field` 16, `p-card` 16, `p-card-lg` 20, `p-section` / `space-y-section` 24, `*-section-gap` 32, `px-page` (the gutter). Page head → toolbar or first content is 16, toolbar → content 16, cards in one group share one gap (16), a card's title → body is less than its padding. Off-scale values were snapped everywhere outside tables and the paper files; measured offsets (caret clearance, tree indents, icon nudges, control heights) were kept. Baseline before the pass: commit `679ac0e`.
- **Radius ladder (9 Nov 2026).** User: buttons were too rounded (Mercury had made them 999px pills and icon buttons/inputs 8px); asked for 6px buttons and a scale defined from that across the prototype. One ladder in both themes, defined in `globals.css` ("Spacing & radius hierarchy"):
  - 0: table cells, edge-to-edge tables, docked drawers, the top bar.
  - xs 4: items 24px or less (checkboxes, badges, count pills, kbd hints, the AI mark) and menu/option/cmdk items inside an md menu.
  - sm 6: every button (all variants and sizes, split buttons, dialog close, collapsed-rail items), inputs, selects, filter chips, sidebar items, the segmented track.
  - md 8: menus, popovers, tooltips, toasts, cards, banners, table frames, Neo prompt and knowledge cards.
  - lg 12: dialogs and embedded native dialogs only. `--radius-xl` is an alias of lg.
  - full (999px): avatars, dots, switches, status pills, scrollbar thumbs. 2px only for progress bars.
  - `mercury-theme.css`, `mercury-overlays.css` and `neo-workspace.css` now reference `var(--radius-*)`; Mercury no longer overrides `--aia-radius-large/xlarge`. Pre-change copies of those three files are in the 9 Nov session scratchpad.
- **Applied 4 Oct 2026** by a codemod over every `.tsx` and `.css` file outside `public/`, snapping font sizes, spacing and radii to the scales. The excluded files draw the source document as paper, where small print is content rather than UI: `detail/file-preview.tsx`, `v2/preview.tsx`, `preview.module.css`, `document-loader.module.css` and `upload-animation.module.css`. The engine sheets got the font-size mapping only, inside their `<style>` blocks, because their spacing drives engine geometry. The pre-change tree is backed up in the session scratchpad (`backup-pre-typography`).

- **Primary: Cobalt, solid sidebar (27 Oct 2026).** User asked for other primary options and "a solid fill on the sidebar". Four were rendered on the live screens (Cobalt, Ledger indigo `#3146b0`, Treasury teal `#0b6e69`, Graphite + cobalt); the user chose Cobalt. Light theme (`styles/clay-theme.css`): brand `#0a6bc4` (hover `#095eac`, active `#085195`, tint `#eef5fb`, border `#bad6ee`), replacing Clay's `#007ce0`, which failed AA (4.23:1) under white labels; cobalt is 5.37:1. The sidebar is solid navy `#0c2a4a` with a white mark, light nav ink and a `#7cc0ff` active rail; the active nav icon reads `--nav-active-rail` (`navigation-icons.module.css`). Dark mode is unchanged.

**Components:**
- Buttons:
  - Primary is the "lit edge": `bg-pi-btn-fill` plus a `border-pi-btn-primary-edge`.
  - outline and secondary are neutral (surface, `line-2` border, contact shadow).
  - ghost uses the body ink.
- Statuses are dot-chips (`StatusPill` in `v2/ui.tsx`). Meaning lives in a 7px dot, and the label stays body ink.
- Tooltips are ink on page.
- Dialogs are `rounded-xl`.
- **Master dialogs (item, ledger, vendor, customer) read as the bill form (7 Oct 2026).** Rendered by `renderNmDialog` in both engines; styled at the end of `styles/dialog-workspace.css`; header and tabs from `dialog-refinement.ts`.
  - Header: the title, one "Suggested from this document" tag (the AI mark) when the AI filled fields, and "Required unless marked optional" on the right. No `*` marks; optional fields say "Optional".
  - A field's AI reason is a tooltip on its label. The "↳" reasoning line under every field is gone. Real caveats (`.nmd__note`) stay as faint text.
  - Brand section heads with a hairline above. No tabs (8 Oct 2026, see Master form rework).
  - Fields use the form's metrics: 12px/500 label, 38px box, 6px radius, 14px text. Errors are a red edge with no fill.
  - A run of switches is one bordered list. A switch and the fields it opens are one tinted panel (`.nmd__group--sub`), including a dependent of a plain switch.
  - White footer, Cancel and "Create item / ledger / vendor".

**Shell:** `components/sidebar-layout` (the workbench navy rail with groups, a guide rail and a company card) and `components/top-bar-layout` (breadcrumb `NAV_TRAIL`, the search pill and ⌘K that focus the page search via "/", org chip, sync chip, notifications, and preferences with theme). The review detail renders inside the shell; the breadcrumb names the file.

**Page pattern (8 Oct 2026, supersedes the eyebrow and title):** no visible page heading. User: "I can still see the headings"; the top bar trail already names the page. `PageTopBar`, `MasterHeading` and `PageHead` render the title as an `sr-only` h1 and ignore `eyebrow`. The first row is the page's underline tabs (14px, a 2px brand underline, `CountPill` chips) on the left, passed as `PageTopBar`'s `leading` (or `UnderlineTabs inline`), with its actions on the right. The toolbar comes next, then the content in white cards on the `pi-page` canvas with an `--inset-page` gutter.
  - `MasterHeading` keeps its meta line ("72 ledgers in 28 groups") on the left.
  - A sub-page that the trail does not name (Banking's Statement Logs and Transactions) keeps its title at 18/600, beside a back chevron that replaces the old eyebrow link.
  - The sales upload steps keep their step title and drop only the eyebrow.
  - Sheets and dialogs keep their own heads.
  - **Sync is only in the top bar** (user: "Sync button should be only at the top bar"). Chart of Accounts, Stock items and Banking transactions no longer draw their own Sync. Known gap: the top bar's sync modal lists Ledgers and Stock Items with a fixed count of 0 (`SYNC_MASTER_MODULES`) and has no bank module, so `coaActions.sync`, `inventoryActions.syncItems` and `bankingActions.sync` have no caller until it is wired to them.

**Table pattern** (behaviour unchanged):
- Edge to edge, no card: the page scroller owns both axes and the header sticks at the top of the content area.
- **Pager is sticky at the bottom of the viewport (7 Oct 2026, user: "shouldn't be hidden under the end of the table").** It sits below the page scroller, not inside it, so the scroller (and its horizontal bar) ends above the pager; the user asked for the bar "inside the table, not inside the pager". The floating bulk bar sits `--inbox-footer-h` + 16px above the bottom so the two never overlap.
- Head strip `bg-pi-head-bg`, header text 12px/500 `text-pi-body`.
- Rows `h-14` (56px) with `px-4` cells.
- **Column rules (7 Oct 2026, user asked for dividers between columns):** a hairline `pi-line` on every column's right edge except Actions.
- **Pinned edges shade, they don't rule:** while columns scroll under a pinned bookend, its inner edge casts a 12px `--pin-shade` gradient (`.pin-edge-l/r` in `globals.css`), and the left one drops its hairline. A fixed hairline there doubled up with the rule of the column sliding beneath (user: "fixed columns lines are overlapping"). `usePinEdges` sets `data-pin-l`/`data-pin-r` on the grid only while something is under that edge. The left edge is the last pinned column, else the checkbox.
- **Overlay scrollbars, no native bars (7 Oct 2026, user: "the horizontal scroll should come over the line item instead of occupying a complete block"):** page scrollers take `scrollbar-hide`, and `components/common/overlay-scrollbars.tsx` draws thin thumbs over the rows, shown on hover, while scrolling and while dragged. It sits as the scroller's sibling in a `relative` box the size of the scroller, so it ends above the pager. Pinned-edge shading is `usePinEdges` (`hooks/pages/inbox/use-pin-edges.ts`).
- **White ground beside a scrolled table (7 Oct 2026):** page scrollers carry `.table-scroller` (white), their sticky chrome children keep `--pi-page`, and the header's top rule is a `border-top` on the first header row's cells (`.table-region thead`). The table region itself stays exactly the view's width: column sizing measures the grid wrapper inside it, and a region that grew with the table fed the columns back into their own maximums.
- **Applies to every page-level table** (registers, masters, GST, banking, inventory, sales upload). Dialog tables and the approved-record tables take the column rules only. Form line editors (journal lines, godown split), engine sheets and the document preview keep their own rules.
- **Hierarchy by ink (`COLUMN_INK` in `workspace.tsx`):** file name, vendor and amount are ink at 500; voucher type, GST registration, source, user and received are body ink at 400; the file size is faint 12px. Status keeps its dot.
- **Alignment:** every value starts on the header label's 16px line. Inline pickers (`CELL_TRIGGER`) bleed 8px into the cell padding for their hover wash, and status pills take `-ml-2` so the dot sits on the line. Actions header and kebab are centred.
- **Dropdown carets always show (7 Oct 2026, supersedes "carets are hover-only").** User: "Don't show the dropdowns on just hover, fields with dropdown should be obvious otherwise the user won't know it." Pickers (`CELL_TRIGGER`) rest in faint ink and go body ink on row hover, focus, while open, or under the grid cursor. The status menu caret rests at 60% opacity.
- `group-hover:bg-pi-row-hover`. A selected row gets `bg-pi-brand-tint` plus an inset 2px brand edge on the first cell.
- `table-sizing.ts` minimums include the 16px header padding.

**All three entry forms use the Finops review form (4 Oct 2026).** These are bills (AP), sales invoices (AR) and journals (JV). The user asked for "all the forms in the prototype" after the AP version below. Master forms (ledger, item, vendor dialogs) were left alone, because they have no voucher or line table for the pattern to fit.
- **AR:** the AR engine (`public/ar/index.html`) carries the same LINES block, mode guard, add-button, approve-failure and cost-centre patches as AP. They are ported with AR's field names (`invoiceHsn`/`invoiceRate`/`invoiceUnit`, `salesLedger`).
- **Layout:** `composeBillForm(doc, card, kind)` handles both engines. The rows for AR are Customer PO no., Customer and Sales ledger, and Invoice date sits in the Voucher details sheet.
- **Review layer:** `BillReview` takes `kind`. `review-assistant.tsx` is now only the hook that mounts it; the old `ReviewAssistant` overview is deleted.
- **JV (React):**
  - `journal/index.tsx` composes the header, resolved count, Needs you, totals card (debit · credit · difference) and an Expand sheet.
  - `journal/voucher-details.tsx` holds the label rows and More details (see Priority form). The Voucher details sheet is gone.
  - `journal/ledger-lines.tsx` has the Finops items head and a grid bar.
  - `journal/sheet.tsx` is a **Radix** dialog carrying `jv-form cr-sheet`. A native modal dialog makes the Radix portals (Select, ComboBox, date Popover) inert.
  - The imbalance banner, the separate narration block and `voucher-totals.tsx` are gone.
- **Styles:** `styles/bill-form.css` is scoped `html :is(.ap-sheet, .ar-sheet, .jv-form)`.
- **Engine menus in sheets:** in both engines, `sheetPortal()` returns a fixed, zero-size layer inside the open `dialog.cr-sheet`. The engine's menus and the why-tip would otherwise render on the inert `<body>`.

**Review form refinements (4 Oct 2026, from user feedback: "icons too confusing and overused", "symmetry missing", "AI colour random").**
- **Status dots:** a voucher card row carries one mark in a fixed 7px trailing column: an amber dot when open, a red dot when wrong, nothing when done. The green checks and alert icons are gone.
- **Compact grid (5 Oct 2026, AP/AR):** the user found the row-per-field cards too long, then called the first grid "pathetic". The form is one bordered block (`.cr-cards`) of sections: Voucher, Vendor/Customer, Accounting and Additional details. The CSS is the "compact grid" block at the end of `bill-form.css`, scoped to `.cr-cards`, so the journal is untouched. The journal still has its single footer link.
  - **Sections:** each has an 11px overline with an "N open" pill, then a three-column grid with labels above values (label to field 4px, field to field 16px).
  - **Fields:** every value is a 36px bordered field box. Selects show their caret at rest. Fields filled from the master (`input[readonly]`) get the head-bg fill. A proposed new party keeps the dashed teal box.
  - **Required vs optional:** required is the norm and is not marked; optional fields show a faint "Optional". The `*` `<i>` stays in the DOM because BillReview reads it. The header reads "All fields required unless marked optional".
  - **Status dot** sits right after its label.
  - **Identifiers** (voucher no., supplier invoice/PO no., GSTIN) are set in IBM Plex Mono; their placeholders stay in Open Sans.
  - **Spans:** GST registration and billing address take the full width; the party takes two columns; cost centre takes one column with narration in the other two.
  - **Additional details** groups are grid cells: a label over a field box holding the summary and "Edit", or a dashed box with "+ Add". Ship to spans two columns. Customise fields is a quiet ghost button in the section head.
  - **Symmetry rule (the user asked for a symmetric form):** every grid row is filled edge to edge, and every field sits on the same three column lines at 36px.
    - The cost centre switch ("Class / Centre") sits on the label line, so the picker is level with a single-line narration (it grows when focused).
    - With a stock line, the ledger, cost centre and narration are three equal columns.
    - Additional details lay out by count: four groups make a 2×2, two make halves, otherwise thirds. Ship to no longer spans two columns.
- **Hover-only controls:** calendars, pencils, the table's line arrow, bin and allocation pill show only on row hover or focus. Dropdown carets do not: since 7 Oct 2026 every field that opens a list shows its caret at rest. That covers select background carets, the item picker's `.cellcaret`, the purchase/sales ledger picker and JV ledger cells (end of `bill-form.css`).
- **AI suggestions** use the AI mark (see "The AI mark" below). The earlier teal rule (4 Oct) is superseded.
- **Header:** one line, "Bill total · Read from the source".
- **`FormJourney` stepper:** it now follows scrolling (scroll-spy on the nearest scroll container; the last step at the end). It used to change only on click.
- **Posted-record page:** the column takes `lg:pl-1` only when a document preview sits beside it. A record with no document (`item.created`) gets the full `p-6` gutter.

**Bill form (AP): the Finops review form, 4 Oct 2026.** The user asked for the review UI of the Finops prototype (`~/Documents/folio-workspace`, `components/coding-review.tsx`) on this sheet, replacing an interim "voucher sheet" pass. The Item Mode / Accounting Mode switch stays gone.
- **Header** (`bill-review.tsx`, mounted into `.cr-head`): "Read from the source…", the bill total, "Draft · not in books", "N of M resolved" with a green bar, and "N to review ›" (opens Needs you) or "Ready to approve". The total comes from the engine's `totals` postMessage.
- **Voucher details card** (`composeBillForm` in `review-layout.ts`): rows for voucher type, voucher date, voucher no., supplier invoice no., party A/c name and purchase ledger. Purchase ledger shows only while a stock item exists.
  - Each row is label | the engine's own field | a status mark (`data-tone` ok/warn/err, set by BillReview) | a › with a pending count that opens a sheet.
- **Sheets** are native `<dialog class="cr-sheet">` built from the engine's own nodes:
  - **Voucher details:** bill and due date, branch, cost centres, narration, additional details, configure fields.
  - **Party details:** GST treatment, GSTIN, supply states, billing address, vendor cost centre.
  - **Tax & deductions:** the engine's `#breakdown`.
  - **Needs you:** rendered by BillReview.
  - **Invoice items:** the Expand dialog. BillReview moves `.cr-grid-wrap` into it and back on close.
- **Items:** one `<table class="cr-table">`, rendered by the engine's LINES block into `#items-table`; `#ledgers-table` stays empty.
  - **Columns (4 Oct 2026, user asked for separate Item, Ledger and Cost centre columns):** `#` (the checkbox shows on hover or when ticked), Description, Item, Qty, Rate, Ledger, Cost centre, Amount, and ⋯.
    - The table's `min-width` is 1060, so the form card (about 672px at 1440) scrolls sideways.
    - `#` is pinned left; Amount and ⋯ are pinned right. `crEdges()` sets `data-l`/`data-r` on `#items-table`, which draws shadows on the pinned edges. The scrollbar stays drawn.
    - The Expand dialog is `min(1160px, …)` wide and fits every column.
  - **Item column:** an item line has its own picker (`data-f="item"`). A ledger line gets an empty combo (`data-cr-item`, placeholder "Add item"). Picking a master there runs `moveLedgerToItem` and then `applyItemMaster`, keeping the stated amount.
  - The item datalist ends with `NM_NEW_ITEM` ("+ Create new item…"), which opens the item master form (`openNmDialog(draftItem(row))`). `cselFromCombo` never filters out `__nm-` options.
  - **Description** is a plain `input.cr-in--text` (`data-f="description"`); it no longer opens the line sheet. The sheet opens from ⋯ → "Line details".
  - **HSN/SAC** sits under the Item picker in the same cell (`td.cr-stack`, `.cell.cr-hsn`). It is an editable combo over the `hsn-list` datalist, which `ensureHsnList()` builds from `MASTERS.hsnSac`. A typed code sets `hsnFrom='user'`, and `change` re-renders.
  - **Pickers (`cselDrop`):**
    - The whole `.cell` opens its list: the caret, the padding and select cells all work. Before this, the caret called native `showPicker` and did nothing.
    - `__nm-*` options ("Create new item / ledger / vendor…") render in a fixed `.cselp__foot` under the scrolling list, with a plus icon and brand ink, and are never filtered out by search.
  - **One focus ring per field (`sheet-bridge.css`, end of file):**
    - In the engine sheets, an input, select or textarea inside a wrapper that draws focus (`.control`, `.cell`, `.cselp__find`, `.bulkbar__fld`, `.hsn`, `.split__value`, `.nmd__ctl`) draws no outline or shadow of its own. The engine's square 2px outline was doubling the wrapper ring.
    - The picker's search row has no box at all.
    - A new wrapper class goes into that list.
  - **Field padding:** every bordered field keeps 12px inside its edge. That covers voucher rows, JV rows and table cells; voucher rows sit at a -12px offset so their text stays on the column. Table text starts 16px into each column (4px cell plus 12px field), and headers and the amount cell match. Qty is 72px wide, Rate 104px, and the table's `min-width` is 1092px.
    - **App-wide (`globals.css`, after the `:focus-visible` double ring):** text inputs, textareas and selects never get the double ring. A bordered field shows focus with its border (the Input component's brand edge plus soft halo, or `input:focus`). A bare field in a search row (Columns popover, combo-box, cmdk) is shown by its caret and row. The ring had drawn a square blue box around those bare inputs. Buttons and other controls keep the double ring.
  - **Ledger column:** a ledger line has its ledger select plus the plus button. An item line shows the voucher's purchase or sales ledger as read-only `.cr-book` text.
  - **Footer:** only "Add line" (`#btn-add-ledger`). `#btn-add-item` stays in the DOM, hidden, because the engine binds it by id.
  - **⋯ (`.cr-more`, `data-act="menu"`):** opens the engine's existing `openRowMenu` (Duplicate, convert, Clear, Delete). It shows on hover or focus.
  - Placeholders: "Untitled item" is faint (`.is-untitled`). Qty and rate render empty with a faint "0". An unresolved item or ledger picker is amber; empty cost centre and "Add item" are faint.
  - `.predbtn` / `.fieldplus` are a borderless 16px plus that gets a tint on hover. There are no vertical rules.
  - Ledger lines show "—" for qty and rate; the "Ledger line" meta label is gone.
  - The description opens `#cr-line`, the line sheet, which the engine renders (`renderLineSheet`). It holds coding, type, godown, description, HSN, qty, rate, discount, amount, the consent bar, tax, convert and remove.
  - Rows still carry `.trow` for the engine's handlers, so `bill-form.css` forces `display: table-row`.
  - Sheet rebuilds wait while a pointer is down in the sheet (`sheetHeld`); otherwise a blur-triggered re-render swaps the button out from under the click.
- **Totals card:** taxable value · GST (less TDS) · bill total. It opens Tax & deductions.
- **Checks** (BillReview `collect`): every required field (a `*` label) on the card or in a sheet, Additional details when it is invalid, tax lines when they are invalid, and the lines (present and coded). A failed approve opens Needs you.
- **Hidden:** `#sug-bar` and `#err-banner` (`.bill-hidden`). `.closing` and `.modebar` are removed.
- **AI suggestions:** a matched master shows the AI mark alone; a proposed master shows the mark plus "New". A "New" item or ledger is created from its own table cell (7 Oct 2026, user: "just like for vendors"): a package-plus or book-plus button after the name opens the item or ledger master form filled in from the line. The Item and Ledger columns are 216px to fit it, and the code under a cell reads SAC for 99xxxx and HSN otherwise.
- **Styles:** `styles/bill-form.css`. The document pane defaults to `--doc-w: 36%`. AR still uses the old path and still has modes.
- **Document pane height (7 Oct 2026):** the engines size `.doc-pane` from the window (100dvh minus their own 51px top bar) and stick it 51px down, which ran it past the bottom of the screen inside the app shell. `useSheetHeight` publishes the sheet scroller's height as `--sheet-h`, and the end of `sheet-bridge.css` re-derives `--pane-h` from it (engine caps kept) and sticks the pane one gutter from the top. Covers AP and AR.
- **Sync risk:** engine edits would be overwritten by `scripts/sync-ap-sheet.cjs`, whose upstream is absent here. Rebuild with `node scripts/build-ap-sheet.cjs`.

**Review:** the `.source-stage` scope (`globals.css`) puts the document on the workbench navy radial and re-points the tokens inside it. The paper stays white.

## Design system (pre-overhaul state, for reference)


- Tokens are in `styles/globals.css` (Bloocks palette, as hex and HSL) and `tailwind.config.ts` (named type scale: `title-*`, `h1-6`, `label-1..3`, `body-1..4`, `caption-*`).
- Dark mode is not functional.
- Local primitives are in `components/inbox/v2/ui.tsx`: `T` type map, `Pill`, `StatusPill`, `Notice`, `Field`, `FieldCard`, `PageDialog`, `PageButton` and others.
- The CSS modules (`kickstart`, `upload-*`, `preview`, `bill-splitter/split-dialogs`) hardcode hex values and run their own token layers.
- Icons are lucide-react, about 114 distinct, with duplicate aliases.
- Module screens duplicate Tabs, Pager, SearchBox, sync icon, DropZone and form helpers.

## Inbox production-readiness pass (27 Oct 2026)

From the audit artifact https://claude.ai/artifact/PwGdn1JyyWTn3LrRszTnZL; the user said "implement your suggestions". A snapshot of the tree before this work is at `refs/checkpoints/pre-inbox-readiness`.
- **Needs you column** (`reviewReasons(item)` in store.ts, `ReasonPill` in ui.tsx, `ReviewCell` in workspace.tsx). It shows why a document waits, most serious first: Already posted, Possible duplicate, missing fields, Voucher type unclear, New vendor/customer, Check <field> (the reading's `flagged` fields), May be a sales invoice, Held from auto-approve, else Ready to approve. The dot carries the tone: danger, warning, neutral, or the hollow ok ring. A tooltip lists every reason with its detail. It filters by first reason; sorting it orders by severity (`reviewRank`).
- **Column model:** keys are unchanged, but `COLUMN_LABEL` renames the headers: File → Document, Vendor → Party. The default order is Document, Party, Amount, Needs you, Status, Voucher type, Received, GST Registration, Source, User. The storage keys were bumped (`inbox.columns.v6`, `inbox.order.v5`) so the new default applies. `TAB_HIDDEN` drops Status on Needs review and Duplicate, where the tab already says it, and drops Needs you on Approved. Approve is also on the row ⋯ menu, because Status (and its approve menu) is hidden on Needs review.
- **Document cell** leads with the invoice no. (file name and size under it), so same-vendor rows can be told apart. It is a real `<a href="/inbox?id=…">` with `tabIndex -1`; the grid still owns the keyboard.
- The tab is now "Needs review" (was "Need review"), matching the status word. Stored sessions with the old name map across.
- **Accessibility:**
  - Focus rings on the top-bar search pill, Sync and the checkbox (it had none).
  - Checkbox and header sort/filter buttons keep their 16/20px glyphs but get 24px hit areas through `::before`, so the `table-sizing.ts` minimums hold.
  - One `<main id="main-content">` (the workspace's inner one is a div), plus a "Skip to content" link in the shell.
- **⌘K command palette** (`components/top-bar-layout/command-palette.tsx`). It offers Documents (invoice no., party, file or voucher no.; open work first), Go to (the rail's pages, through `onNavSelect`) and Search this page (the old "/" behaviour). The pill reads "Go to or find…".
- **States:**
  - `WorkspaceSkeleton` (rail, bar, toolbar and rows) replaces "Loading Inbox…"; it is in the server HTML.
  - `components/common/error-boundary.tsx` wraps every page in `_app`, with Try again and Go to Inbox, and resets on route change.
- **Finish:**
  - Paise are the same size as the rupees, in faint ink (0.8em had made them 10.4px).
  - The AP/AR engines' `fmtDate` and the shared date field print "27 Oct 2026" (both sheets were rebuilt).
  - The bulk bar shows all four fields without ‹ ›, and the scroller gets `pb-20` while it floats.
  - The Neo tag on the review screen comes with "Prepared by Neo. Check it, then approve."
  - The "Ask Neo" edge tab gets a 40px gutter (NeoShell).
  - The bell badge sits off the glyph.
  - `public/favicon.png` is linked in `_document`.
- **Checked and left alone:** the Inbox NEW tag (PRD §4.1); title-case button labels (an app-wide convention); Delete on the review header (it has a confirmation dialog). Tab counts were correct: All includes Received/Extracting, so a document finishing extraction adds to Needs review only.
- **Not done:** a stacked row layout below about 1024px (needs a decision on the minimum width); one filter model (header funnels, chips and panel all still write `filters.cols`); splitting `workspace.tsx`; moving the AP/AR engines to React; and the inbox-v2/ar-predictions tests, which have failed since the baseline. Dark mode rows look taller than light; this predates the pass and was not investigated.
- Verified headless at 1440 and 1280, light and dark, on the dev server: every tab, the tooltip, severity sort, palette search and navigation, bulk bar, review screen dates, skip link and focus order. Typecheck, `type:check`, and the table-sizing, button, badge and recon tests pass.

## Ink blue primary and the button hierarchy (27 Oct 2026, later)

The user shared a reference screen: a deep royal blue used only on actions, three button tiers and a white sidebar. They asked for "something like this but not the same exact colours". Three accents were rendered on the live screens (artifact https://claude.ai/artifact/TKpG5DAsv8oG94c3TcP9qL). The user chose **Ink blue `#29398f`** (10.1:1 under white), kept a solid dark sidebar, and asked for the button hierarchy to be built. He then flagged that the navy (`#0c2a4a`, hue 211) did not match the accent (hue 231); the sidebar is now `#161e46`, Ink blue's hue at 18% lightness.
- **Tokens** (`styles/clay-theme.css`): `--pi-brand` `#29398f`, hover `#223079`, active `#1c2865`, tint `#eef0f8`, border `#c4c9e6`, and the matching HSL for `--primary`, `--ring`, `--accent`, `--badge-information` and the sidebar. On the navy rail, the active rail and tags use the light tint `#a9b4f2`. Dark mode is unchanged. A computed-colour scan of Inbox, Purchases, review and Banking found no old cobalt left.
- **Buttons** (`components/ui/button.tsx`):
  - `primary`: solid brand.
  - `secondary`: white, brand outline and brand label. It used to be the same neutral button as `outline`.
  - `tertiary` (new): brand label with no box.
  - `outline`: stays neutral, for Cancel, Back and view tools.
  - `ghost` and `link` are unchanged.
- **Call sites re-tiered:**
  - Moved to `outline`: Back to Chart of Accounts, GST Clear, the "Didn't reach ERP" filter chip, Statement Logs, the sales-upload Go to… and Edit Mapping buttons, and the bulk bar's Select all.
  - Moved to `tertiary`: the conversion Add line and Add party.
  - Promoted to `secondary`: the page top bar's create action (Create Purchase Voucher, Create Invoice, New Journal Voucher), Upload more, Retry collection, Run checks, Retry task, and the top-bar Sync (`sync-chrome-button.tsx`).
  - Kept `secondary`: Edit entry, Retry all, intake CTAs, Create rule, Use selected, Save changes, Attach file, Save template, Review split, Retry, and journey Start.
- **Not done:** reducing where else the blue appears (section headings, tab counts, sparkles), which the "fewer blues" study proposed. Engine-drawn buttons in the AP/AR sheets keep their own styles.
- **Superseded the same evening:** the user shared the Karbon AP frame (Figma `9sL5Vrc6a3NzoLve2o9zgr`, node 8574:4650) and then said "Go with lapis". The primary is now **Lapis `#2b4fb5`**: hover `#24449c`, active `#1e3a85`, tint `#eef2fb`, border `#c3cfee`, 7.3:1 under white. The sidebar is `#162346` (Lapis's hue, 18% lightness), and the rail and tags on it are `#a6baf2` / `#c9d5f7`. Only `styles/clay-theme.css` changed. The Karbon file's own values (`#3146b0`, `#f6f7ff`, `#efefef`, `#707070`) were read but deliberately not copied.
- **Sidebar, final (27 Oct 2026):** the user rejected the dark navies (`#0c2a4a`, `#161e46` and `#162346`), a solid Lapis, an off-white and a charcoal. They chose the **pale Lapis wash**:
  - Background `#f4f6fd`, with a `#e4e8f6` right border and hairlines.
  - Ink `#1e1e1e`, body `#3c4048`, faint `#6b7079`.
  - Hover `#eaeefb`; the active row is `#dfe6fa` with `#1e3a85` text, a `#2b4fb5` rail and active icon.
  - Tags are `#dfe6fa` / `#2b4fb5`.

  The logo is no longer inverted to white: the `brightness-0 invert` class was removed in `sidebar-layout/index.tsx`, along with the CSS filter. The values live in the `.workbench-sidebar` block of `styles/clay-theme.css`. Verified expanded and collapsed.

## Foundations hygiene only (30 Oct 2026)

The full Foundations passes (28 Oct v1.0, 30 Oct E8G3 pilot) were reverted on request; they are in `git stash list`. The user then asked for the hygiene of the AIA - Foundations file (Figma `E8G3fWwW25eEDdnqCsgqRI`) without its colours and without changing components. Only variable values and theme CSS changed; no component markup.
- **Typeface:** Open Sans only (`pages/_app.tsx`), for text, headings and IDs; `--font-family-mono` points at it too. IBM Plex Sans and Plex Mono are no longer loaded (the user chose this over keeping Plex).
- **Type:** even sizes only. display 32/40, h1 24/32, h2 20/28, h3 16/24, lead 16/24, body 14/20, small 14/20 (was 13), caption 12/16, overline 12/16. Tracking 0 everywhere (theme CSS negatives zeroed), no 700. The roles and `type:check` are unchanged.
- **Sizes:** table rows 44 (`--clay-row-height`, touch too), headers 40 (`--clay-head-height`), controls 32 with a 20px line.
- **Spacing:** one page inset, 24 (the 40px wide-screen inset is gone). Radius was already on the foundations' 4/6/8/12 roles and is unchanged.
- **Not changed:** colours, shadows, shell, components. The sidebar logo keeps its `tracking-[-0.03em]` class (component markup).

## Banking on the voucher base, phase 1 (4 Nov 2026)

User asked for banking to be standardised with Purchases and Sales: one base for every voucher type, modified per module, covering the Tally payment-voucher cases. Decisions: status word **Approved** everywhere; bank review is the **full review screen** (statement on the left, like Purchases); TDS on a payment = Journal + Payment (phase 2); cash vouchers from both the Cash ledger and the Inbox (phase 2). Pre-change copy of the tree: the session scratchpad `backup-pre-bank-voucher` (this folder has no git).
- **The base:** `types/pages/inbox/voucher.ts` (VoucherLine, BillReference, PendingReference, VoucherCheck), `config/pages/inbox/voucher-profiles.ts` (one profile per type: account at top, line side, lines title, ledger groups, references on/off and types), `utils/pages/inbox/voucher.ts` (pure rules: party/cost-centre by ledger group, `bankLinesOf`, `seedReferences`, `referenceFaults`, `pendingBefore`, `bankVoucherChecks`). Purchase/Sales rows in the profiles document the contract the AP/AR engines follow; they don't drive the engines.
- **Shared components** (`components/inbox/v2/voucher/`): `voucher-form.tsx` (Voucher → Account → Particulars → totals card → Needs you, on the journal's `jv-form`/`cr-*` markup), `voucher-lines.tsx` (the journal's ledger lines with one amount column and a References column for Sundry Creditors/Debtors lines), `references-dialog.tsx` (a React port of the AP engine's `#br-dialog`: same columns, seeding, four types and refusals; differences: leftover becomes an Advance named `ADV/ddmm/INI`, "Net voucher amount", read-only mode for approved vouchers).
- **Bank review** (`banking/bank-review.tsx`, `banking/statement-pane.tsx`): opening a row opens a full-screen review (Radix dialog layer) with the Purchases toolbar (Post as "Banking / Payment", queue counter frozen from the list it came from, Delete, Approve & Next; Edit entry / Done editing on approved, nothing on synced) and the statement page on the left with the line boxed. Edits save as made. Approve runs the same checks Needs you lists. The docked `transaction-details.tsx` and the single-ledger `transaction-voucher.tsx` are deleted.
- **Store:** `BankTransaction.lines` and `.narration` (prototype fields); `ledgersNameList` kept in step. `bankingActions.setAccountingReady` notifies `onReadyChange` listeners; `use-bank-matches` listens and moves open-item outstandings by the voucher's Against References (approve −, revert +); `bankMatchActions.reapply` for Edit entry on an approved voucher. Lines with no voucher lines (table-coded, AI-matched) are left alone, as before.
- **Table:** a split line reads "Split · N ledgers" in Ledger (edit on the form); an inline ledger edit resets `lines`; an inline type edit clears ledgers the new type can't take. "Accounting Ready" is "Approved" in tabs, bulk actions, row actions and toasts.
- **Mock:** Anvaya Foods open bills for the cases: Vasudha VPP/26-27/0418 + 0431 (one RTGS settles both), Om Sai OSL/0812 ₹38,000 paid ₹41,300 (₹3,300 Advance), Bluedawn BD/SEP/2291 ₹15,340 paid ₹11,682 (part payment).
- Verified headless at 1440 on :3001: Vasudha review + seeded two-bill allocation; Om Sai allocate → Approve & Next → reopen shows OSL/0812 + Advance read-only; Bluedawn approve blocked with Needs you; Amazon Pay typed as Payment, split ₹10,000 + ₹2,499 across two ledgers, approved (Approved 13 → 14, table "Split · 2 ledgers"); Contra picker offers only bank/cash, no References. Typecheck, `type:check` and `tests/recon.test.cjs` pass. `shots/shared-voucher-header/check.cjs` targets the old docked bank panel and is now stale.
- Phase 2 built the same day; see the next section.

## Banking on the voucher base, phase 2 (4 Nov 2026)

User: "Yeah go ahead". The Tally guide's bank use cases, on the base from phase 1.
- **Bank allocation** (Payment/Receipt/Contra on a bank, not cash): Transaction type, Instrument no./UTR, Instrument date, Favouring name as rows under Account. `readAllocation` reads them off the narration (NEFT/RTGS/IMPS → e-Fund Transfer + UTR/bank ref, UPI → 12-digit RRN, CHQ → 6-digit cheque no., NACH/ACH → ECS, POS → Card, ATM). Copied values carry the caption "Read from the narration", never the AI mark. Saved on edit (`txn.bankAllocation`) and stamped on Approve.
- **TDS = Journal + Payment** (user's choice): `voucher/tax-deductions.tsx`, a Tax & deductions section listing supplier lines on a payment (customer lines on a receipt; never a reopening line). Section list `TDS_SECTIONS`; base = the agst bills' taxable value, else the gross (net ÷ (1 − rate)); amount editable. `VoucherLine.tds`. On approve (review or bulk), `use-bank-drafts.ts` drafts the Journal (Dr party · Cr TDS Payable, or Dr TDS Receivable · Cr party) in Journals › Needs Review via `personCreate`, listed on the line as `txn.drafts`; revert discards it while untouched (`discardCreated` in store.ts). `settlementsOf` adds the TDS to what the bill is settled by (gross).
- **GST on an expense:** a payment line to a Direct/Indirect expense not in `NO_GST_LEDGERS` gets "Bill has GST?" with "Start the bill in Purchases" (`createBlank("AP")`, listed in `txn.drafts`). The blank bill isn't prefilled, and its approval doesn't feed Banking's open items (separate mock).
- **Transfers:** `transferPair` finds the other account's line (opposite side, same amount, ±3 days). The Contra's note names it; approving marks it `pairedBy` (contra, read-only, "Recorded by the Contra on …", no Approve/Edit) and the Contra `pairedWith`. Reverting the Contra frees the pair (in `setAccountingReady`).
- **Returned cheque:** `returnedCheque` (credit, RTN/RETURN/BOUNCE…, same 6-digit no. and amount as an earlier debit). The note shows even before a type is picked; "Post as the return" makes a Receipt from the payee with `reopens` Against References to the bills the cheque paid, which put them back to owing on approve. The dialog and the References cell say "Reopens".
- **Cash vouchers, both doors (user's choice):** the Cash ledger opens as a cash book (bank list row/menu "Open Cash Book"; header "New Cash Voucher" → payment/receipt via `bankingActions.addManual`, `txn.manual`, editable date and amount). From the Inbox, Post as › Banking › Cash Payment on a Purchases document (`postAsCash` in workspace.tsx) raises the cash voucher with `source`, takes the document out of the queue (`moveToBanking`: status Deleted + `movedTo`; its page reads "Posted as a cash payment" with a link) and opens the voucher with the receipt in the left pane (`Preview`, status shown as the voucher's). Hand-entered vouchers show `CashSourcePane`.
- **Checks:** cash book running balance (`cashBalance`, `CASH_OPENING`) with a blocking "Cash would stand at −₹…" and a Cash book note; bank ledger under the wrong group; date before `BOOKS_FROM`; TDS with no amount; cash voucher with no amount. "Worth a look" (`VoucherCheck.level: "check"`, doesn't block Approve): possible duplicate payment (same ledger and amount within 7 days), 40A(3) cash payment over ₹10,000, 269ST cash receipt ≥ ₹2 lakh.
- **Mock (Anvaya Foods):** Rajesh Iyer & Co (creditor) + RIC/2026/044 ₹29,500, paid ₹27,000 on 19 Sep; SGP/26-27/0388 ₹9,440 for cheque 000214 and its 22 Sep return; HDFC → ICICI ₹2,00,000 on 23 Sep (both lines); Cash book: opening ₹2,000 on 1 Sep, courier ₹1,200 on 5 Sep (approved), petty cash ₹4,250 on 12 Sep (before the 13 Sep ATM withdrawal: −₹3,450).
- Verified headless at 1440 on :3001: TDS (₹2,500 on ₹25,000, journal in Journals › Needs Review), allocation read-off, cheque payment → return Receipt reopening SGP, HDFC→ICICI pairing with ICICI read-only, cash negative check, GST prompt → Purchase draft, Inbox Cash Payment → cash voucher with the receipt and 40A(3) note; phase 1 Om Sai flow re-checked. Typecheck, `type:check`, `tests/recon.test.cjs` pass.
- **Not built:** Edit entry on an approved voucher doesn't re-draft a changed TDS journal or re-pair a transfer; post-dated cheques (statement lines have cleared); edit/delete after sync, books-vs-bank (phase 3); AP/AR engines and the JV form on the base (phase 4).

## Roomier tables, joined split button, floating Ask Neo (4 Nov 2026)

- **Table rows 56, headers 44 in every module** (user: "as spacious as" the AIA 2.0 prototype on :3000). `--clay-row-height` / `--clay-head-height` in `styles/clay-theme.css`; supersedes the 44/40 in Foundations hygiene. The touch override no longer shrinks rows. Group-heading rows drawn `h-11` (GST, Chart of Accounts) stay 44.
- **Buttons own their corners.** The theme no longer sets `border-radius` on `.ui-button`, and the module-wide bordered-button rule skips `.ui-button`, so `rounded-r-none` / `rounded-l-none` and the link variants' `rounded-none` apply, and bordered buttons in modules show their focus ring again. The Upload Purchases split button (`bill-register.tsx`) is one control: no gap, square inner corners, the halves overlapping by 1px so their shared border is the divider.
- **Ask Neo floats** (`components/neo/common/floater.tsx`). Where there is no top-bar launcher (the full-screen review) a pill replaces the right-edge tab, and NeoShell no longer keeps its 40px gutter. It starts 24px from the bottom-right corner, drags anywhere (a press that moves under 4px is a click), stays 8px inside the viewport on resize, and remembers its spot per viewer (localStorage `aia.neo.floaterPos`).

## Neo: one door to Skills, one-screen agent setup, no browser dropdowns (4 Nov 2026)

User: two ways into Skills was one too many; agent setup "still looks a bit tedious"; dropdown chevrons "clashing with the borders". The user chose one screen with a live preview over setup in chat or a trimmed wizard.
- **Skills** opens only from its row in the Neo column (expanded and folded). The column header's "Customise Neo" gear and the home's "Explore skills" link are gone; the trail reads "Neo / Skills". `/` in the prompt box still runs a skill.
- **Agent setup is one screen** inside the agent's panel, with no box of its own and no step bar (`.agent-setup` in `styles/neo-workspace.css`). Document collection (`components/agents/collection-setup.tsx`): sources are switches with the Gmail label or Drive folder beside them (Gmail starts on), What to collect as four dropdowns, and "What would happen now" re-running `dryRunCollection` on every change; Cancel / Turn on (Save changes once set up). Save draft is gone. The other agents (`plan-setup.tsx`): Check, Exceptions go to (you), Escalate after N days, "Leave something out" folding the notes, What it uses; Cancel / Turn on. The list's "Set up agent" adds `&setup=1`, which opens the agent straight on its setup.
- **States on the agents list** are real: Not set up, On, or the collection's own status, as a dot + label (4px corners), not the "Workflow plan" / "Review workflow" pills. Plans are still saved per viewer (localStorage `aia.agent-plan.v1.<company>.<agent>`); "Turned on" says the prototype doesn't run them on its own.
- **No browser `<select>` in Neo.** `components/neo/common/neo-select.tsx` wraps the app's Select (caret 12px inside the border); used by the setup screens, the collection card and the batch settings card.
- **Kickers removed** above Skills, Agents, an agent's title and Company knowledge; the trail already names the page.

## Jump to vs. page filter (9 Nov 2026)

User asked whether having a search in the top bar and another on every page was right. Verdict: the two jobs are right (one leaves the page, one narrows the table), but they looked and read like the same control: two grey "Search…" fields, each with a key hint, and a third style (`MasterSearch`, bordered with a glass icon) on COA and Inventory. "/" was drawn on every page but only worked on the Inbox.
- **Top bar = Jump to.** `components/top-bar-layout/index.tsx` draws a bordered button ("Jump to…" + ⌘K), styled like the switcher and Sync, not like a field. Below 1024px it becomes a search icon button (before, it was hidden). The palette (`command-palette.tsx`) is titled "Jump to"; its groups are Documents, Pages and "Filter this page" (`/`).
- **Page = Filter.** There is one page filter component: `SearchBox` in `banking/table-parts.tsx` (quiet grey, no icon, "/" hint, `data-page-filter`). `MasterSearch` now renders it at 280px. The Inbox, Purchases and sales-preview inputs carry `data-page-filter` directly. Placeholders read "Filter <rows>…" and aria-labels name the fields matched; "Search" is never the verb on a page filter.
- **"/" everywhere.** The top bar listens for "/" (outside fields and open dialogs) and focuses the first visible `[data-page-filter]`; the workspace grid hook falls back to the same when the Inbox box is not rendered.
- Search fields inside pickers, menus and dialogs (columns menu, filter panel, org switcher, HSN lookup) are not page filters and keep "Search".

## Visual foundations (9 Nov 2026)

User asked for foundations for typography, spacing, colour, shape and radius, lines and borders, elevation, iconography, imagery, data visualisation and motion: analyse the values in use, then standardise them into a hierarchy "so that the prototype looks like a production grade one". Earlier full Foundations passes (28 and 30 Oct) were reverted, so this pass keeps the Ink Navy colours and component behaviour and works through roles, codemods and a guard. A tarball of the tree before this work is in the 9 Nov session scratchpad (`aia-final-pre-foundations.tgz`).
- **One roles file: `styles/system.css`**, imported last in `_app.tsx`. Sections: type details (weights, tracking normal / tight / caps), colour roles palette.css lacked (`--scrim`, `--on-fill`, `--on-fill-muted`, `--on-fill-tint`), lines (`--border-hairline/strong/indicator`, `--line-subtle/default/emphasis`), elevation (`--elevation-0…3`, rings `--ring-focus/danger/warning/success`, `--edge-selected`), layers (`--layer-base…top`, incl. spotlight 80 and top 1000), motion (`--duration-fast 100 · base 150 · moderate 200 · slow 250 · slower 400 · loop 1600`, `--ease-standard/enter/exit`), icons (`--icon-xs…lg`, stroke 1.75, 2 at 12px), opacity (`--opacity-disabled 0.4`), imagery (`--image-canvas`, glyph tile, avatar sizes), data viz (below). Every legacy shadow name (`--shadow-contact/1/2`, `--surface-shadow`, `--overlay-shadow`, `--e1…3`, `--control-focus`) aliases a level.
- **Tailwind** maps onto the roles: `shadow-e0…e3`, `shadow-focus`, `shadow-ring-*`, `shadow-edge-selected/active` (and `shadow`, `sm`…`2xl`, `contact`, `pi-1/2`, `toast`, `popover-shadow` all resolve to a level); `duration-fast/base/moderate/slow/slower` (the numeric names map too); `ease-enter/exit/standard`; `z-base/sticky/nav/floating/panel/modal/popover/toast/spotlight/tooltip/top`; `opacity-disabled`; `size-icon-*`; `tracking-tight/caps`; colours `viz-1…5`, `viz-neutral`, `scrim`, `on-fill`, `on-fill-muted`, `on-fill-tint`, `canvas`. **Changing `tailwind.config.ts` needs a dev-server restart.**
- **Codemods applied:** 163 CSS durations and 24 easings to roles (overshoot curves removed); 24 letter-spacings to `--tracking-*`; CSS drop shadows to levels, focus rings to `--ring-focus`; z-index numbers to layers; disabled opacity (40/50/60, 0.42) to one 0.4; `text-white`/`bg-black/80`/`bg-white` to roles; 35 files of arbitrary `z-[…]`, `shadow-[…]`, `ease-[…]`, `duration-[…]`; 12px icon strokes 2.5/3 to 2; half-step spacing (1.5/2.5) and odd CSS spacing (3/5/6/7/9/10/14/18/22px) to the grid; off-baseline line heights (14/18/22/26px) to 16/20/24. Loops over 700ms (shimmer, breathe, onboarding story) keep their own times.
- **Data viz** (validated with the dataviz skill's checker): series `--viz-1…5` blue (brand) · teal · violet · orange · magenta, fixed order, light and dark steps (adjacent CVD ΔE ≥ 18.6 light / 15.4 dark; ≥ 3:1). `--viz-neutral` only for comparison / estimates / Other; status colours never a series; scatter-type charts capped at two series. Sequential = blue ramp, diverging = blue ↔ orange. `lib/viz.ts` holds `VIZ`, `X_AXIS`, `Y_AXIS`, `GRID`, `BAR` (4px data end), `BAR_GROUP` (2px gap), `LINE` (2px), `LEGEND`, `TOOLTIP`, `compactRupees` (K/L/Cr; fixed the "0L 0L 0L" axis). The dashboard uses it; the overdue chart shows a sentence when nothing is overdue. The shadcn `--chart-N` tokens are unused.
- **Applied element rules** (end of system.css): native `<select>` looks like the system's select (dashboard period, check type, playbooks, provisions); one disabled opacity; dialog scrim; floating surfaces at level 2, dialogs/sheets at level 3; recessive chart grid and axes.
- **Defects fixed on the way:** FeaturePage tabs read "Open18" (the tab button lacked `inline-flex`); the auto-approve table ran past the gutter (now inset and framed); Activity log and the GST overview were 24px further in than every table (`.table-scroller .px-page` / `.mx-page` now zeroed, not only sticky headers); Chart of accounts' hero summary card dropped its navy gradient for brand tint; KPI tiles got hover/focus states and the `type-kpi` role; legacy sidebar gradients removed.
- **Guard:** `npm run foundations:check` (`scripts/check-foundations.cjs`) fails on raw palette classes, hex outside token definitions, half steps, arbitrary radius/shadow/motion/z/tracking, CSS raw durations ≤ 700ms, raw easings, raw z-index, raw tracking, raw drop shadows and off-ladder radii. `foundations-exempt` on a line skips it; paper files, token files, `pages/dev` and `components/icons` are skipped. Run it with `type:check` and `tsc`.
- **Reference page:** `/dev/foundations` renders every role live (type rungs, spacing, colour, radius, lines, elevation, icons, imagery, charts, motion with playable tracks, the button tiers).
- Verified headless at 1440 on the dev server (restarted for the config): Inbox, Dashboard, Checks, Rules, Activity, GST, Chart of accounts, an open filter menu (level 2, 8px), Dashboard in dark. Typecheck, `type:check` and `foundations:check` pass. Not checked: the AP/AR engine sheets (their own CSS was codemodded for motion/tracking only), Neo pages, phones.

## Expanded type scale and IBM Plex Sans (9 Nov 2026, supersedes the type notes above)

User: the weights were "very less for the kind of product", asked to expand the scale and weights for a clear hierarchy. Finding: the UI was rendering in **Arial** (a wrapper `div` and `--font-family-*` in `pages/_app.tsx`, from the 5 Nov Mercury restyle), which has only 400 and 700, so every 500/600 fell back. The user chose **IBM Plex Sans** (over Open Sans and keeping Arial).
- **Faces:** Plex Sans variable 100–700 (`public/fonts/ibm-plex-sans-latin-wght-{normal,italic}.woff2`) via `next/font/local` as `--font-family-primary` (display follows it; engine sheets follow through `--font`); Plex Mono 400/500/600 as `--font-family-mono` (`.code`); Source Serif 4 stays Neo's reading face.
- **Sizes:** 12 · 14 · 16 · 18 · 20 · 24 · 28 · 32 (adds 18 and 28). **Weights:** 300 figures ≥ 28px · 400 text · 500 labels/controls · 600 titles/totals · 700 display only.
- **Roles** (Tailwind `text-*`, each carries size, leading, weight, tracking; defined in `styles/system.css` "Typography", registered in `tailwind.config.ts` and tailwind-merge in `lib/utils`): display 32/40/700 tight · h1 24/32/600 tight · h2 20/28/600 · h3 18/24/600 · **title** 16/24/600 (new; card and section titles) · lead 16/24/400 · body 14/20/400 · **label** 14/20/500 (new) · small 14/20/400 · caption 12/16/400 · overline 12/16/600 caps · **figure** 28/36/300 tight (new; KPI and summary numbers, with `.fig`).
- **Applied:** `text-lead font-semibold` → `text-title` (25); `fig text-h1` → `fig text-figure` (empty-state stage counts, banking and CoA summary cards, GST overview and strip, progress counts); dashboard KPI tiles use `figure` with `label` labels and `title` section heads; `T.section` → title, `T.head` → label. The legacy `.type-*` helpers and `.page-title` follow the live scale (their 36/44px line heights are gone).
- `type:check` now names twelve roles; `pages/dev/foundations.tsx` shows the weight ladder and every role.
- **Needs a dev-server restart** to compile the new Tailwind roles (`title`, `label`, `figure`, the role weights). Until then those classes render as plain text at 14px.

## Sizing foundation and spacing hygiene, enforced (9 Nov 2026, later)

User asked to apply spacing, shape, radius and the other non-type fundamentals with defined values and a hygiene. Most roles already existed (see "Visual foundations"); this pass measured the rendered pages (runtime audit of 10 modules: off-grid spacing, control heights, border widths, shadows) and closed the gaps.
- **Sizing (new, `system.css` "Sizing"):** control ladder `--control-xs 20 · --control-compact 24 · --control-sm 28 · --control-md 32 (default) · --control-nav 36 · --control-field 38 (form fields, engine parity) · --control-lg 40`, as Tailwind `h-/min-h-/w-/size-control-xs|compact|sm|(none)|nav|field|lg`. Layout (`--layout-topbar 56`, sidebar 216/64, Neo panel 384–560, reading 720). Dialogs `max-w-dialog-sm 480 · md 640 · lg 960 · xl 1180`, sheets `max-w-sheet 440`. Breakpoints stay Tailwind's (lg 1024 = operator minimum; design at 1440).
- **Fixed:** `size-control` wasn't a utility, so the Inbox keyboard-shortcuts button rendered 14px tall (now 32). Dialog widths 448/460/520/600/640/650/896/1000 snapped to the ladder across 18 dialogs (the base `DialogContent` and `PageDialog` included; kickstart → xl). Off-grid spacing: chart tooltip padding 8/12, table-scroller bottom margin 24, Neo home and card paddings to 24/32/64, form footer 32, the CoA field clearance `pr-24`, input-group kbd/button nudges `-ml-2/-mr-2`, `doc.tsx` gap 2, the shadcn code chip `px-1 py-0.5`; the CoA summary icon 17 → 16.
- **Exempt and labelled** (`foundations-exempt` with the reason): engine tree indents (12 + 16n), caret and close-button clearances, the hidden splitter's -44, the Neo step rule under its icon's centre.
- **Guard:** `foundations:check` now also fails on arbitrary `p-/m-/gap-[…]` off the grid (1–3px nudges allowed, `var()` allowed), half steps behind a variant prefix (`has-[…]:-ml-1.5`), dialog `max-w-[Npx]`, `[&_svg]:size-[…]` off 12/16/20/24, and CSS padding/margin/gap in off-grid px.
- **Runtime audit result after the pass:** spacing on the grid except measured clearances; controls at 16 (checkbox) · 20 · 28 · 32 · 36 · 40 (+ the 30px buttons inside 32px filter chips, 10px scroll thumbs); shadows only the four levels and rings. `/dev/foundations` has a Sizing section.
- The dev server was restarted (user approved) so the type roles and sizing utilities compile.

## Foundations reference sheet (9 Nov 2026)

`docs/foundations-reference.html` is the standalone reference for future variations of this prototype: a local HTML file (user: local file, not a published artifact; open it in a browser). It renders every foundation value live in both themes, lists the hygiene rules and carries a copyable `tokens.css`. Update it whenever `styles/system.css`, `palette.css` or the type scale changes.

## De-slop pass (9 Nov 2026)

User asked what still made the prototype read as AI-generated, then "fix all the issues that you have mentioned". The audit's root cause: composition by default (every surface built from the same tinted-icon card, pill, "→" link, solid primary and explainer sentence). Per the 31 Oct feedback, cards stay but carry real content; nothing was flattened into plain lists.
- **Skills** (`components/neo/page/skills.tsx`): no icon tiles, no mono slash ornament, no lede. Card = title + workspace, what it does, the example request as a clickable quoted chip that starts the chat (`useStartChat`), "or type /x", and "How it works" (the sheet, whose footer sends the example). Hover lift.
- **Agents** (`components/agents/catalogue.tsx`): a distinct glyph per agent (no tint tiles), the state said once above the grid ("None of the 6 is on yet…"), each card shows "Acts when" and the first two steps, a "Set up"/"Manage" button (no arrow). The bottom paragraph is gone.
- **Neo home** (`components/neo/page/chat.tsx`): no greeting/sparkle hero or "Let's get your books in order". It leads with "Today at {company}" and `todayFor()` rows (each sends its request), then three starter requests and Company knowledge. The "Neo prepares drafts…" line under the composer and the panel's "Neo prepares, you approve" slogan are gone; each sign-off already states its risk.
- **Dashboard:** no single "Overview" tab or context line; KPI tiles show the change vs August in words and sign; "What moved" leads, the revenue chart sits beside it; the flat cash-flow chart is gone; the overdue chart and customer list only appear when something is overdue; links lost their arrows; notes cut to the formula and the forecast's two definitions.
- **Scaffolding:** `FeaturePage` draws no tab bar for a single tab (Dashboard, WhatsApp); Notifications uses the app's underline tabs with counts and a sr-only title, like every module; library pages (Skills, Agents, Knowledge) keep their h1 for assistive tech only; trails for Activity, Rules, Policy and WhatsApp say "Neo" (Automation has no sidebar group).
- **Routines:** the four "Run" buttons are outline (no primary on a list of equals); "View steps" in body ink.
- **Notifications:** arrivals fold into one row per day ("30 documents arrived from 10 senders"; reading it reads all), arrival copy names the sender, not "AI Accountant is reading them now"; the glyph is a bare icon, not a boxed tile.
- **Empty states** (`empty-state.tsx` flow): the stages keep their live counts on one line joined by a hairline; no boxes, icon tiles or arrows (applies to every register/inbox/banking flow empty state). Revisits the 8 Oct "direction A" visuals; the information is unchanged.
- **Brand blue only for actions and location:** form section headings (Voucher, Customer, Items) and the FieldCard title are ink; the Items count chip is neutral. Sidebar is one flat surface (palette.css gradient overridden in system.css). Status dots no longer pulse (Extracting, Syncing, sales upload, sync button, banking live dot).
- **Upload dialog:** the "Tips for smooth upload" accordion became one line. The file-stack art stays: it is the drop animation.
- **Accounting signature:** `tr.ledger-total` (system.css) draws the ledger convention, a rule above and a double rule below a total (GST summary Total row); the review forms' grand total figure carries a double underline.
- Not changed: the scanner's gradient-text hits in `record-panel.module.css` (they hide placeholders in read-only records) and Neo's shimmer (the working state). The Ask Neo floater still covers the review form's invoice total.

## Skills and Agents, made lively (9 Nov 2026, later; amends the de-slop pass)

User: both pages looked "lifeless without a bit of graphics and colors… like plain readable cards". Colour and graphics came back, each carrying meaning.
- **Family colour** (`--hue`, viz palette): Skills are Enter (blue) · Reconcile (teal) · Chase (orange) · Analyse (violet) (`SKILL_FAMILY` / `FAMILY` in `components/neo/page/skill-vignettes.tsx`); each agent has its own (`HUE` in `components/agents/catalogue.tsx`). Cards derive `--tint` / `--tint-line` with `color-mix` (styles at the end of `styles/neo-workspace.css`).
- **Skill previews** (`SkillVignette`, 152px stage on the tint): a miniature of each skill's output with demo figures: draft register (bills), POS / Report / Bank match with a ₹10 short (recon), a WhatsApp request (chase), balanced Dr/Cr with a ledger double rule (journal), days-overdue bars (reminders), an aging bar (receivables), ledger A → B (reclassify), a freight sparkline (expenses), matched/probable/missing 2B dots (tax credit). Bars draw in once on hover.
- **Family filter** above the Skills grid (All · Enter · Reconcile · Chase · Analyse with counts); the card tag reads "Enter · Inbox".
- **Agent pipelines** (`Flow`): trigger node in the agent's colour → two step nodes → "You approve" in success green, with four captions (`FLOW`); on hover a dot runs the line (reduced motion: off).
- All values are tokens; foundations and type checks pass. Verified light and dark at 1440.
- **Toned down the same day** (user: "too colorful… don't keep it cheap and colorful"): per-family and per-agent hues are gone. Every card uses one accent, the brand blue (`--hue`), for the single element that matters (the most overdue bar, the 90+ slice, the sparkline, the run dot); other marks are neutral (`--mark` = line-strong) and ink; green/amber/red only for status (reconciled, ₹10 short, at risk, You approve). Stages are a neutral ledger sheet: `pi-sunken` with faint 20px rulings. Family is a word ("Enter · Inbox"); the filter is neutral with the selected family in ink. Agent pipelines: ink start node, hollow neutral steps.

## Skills and Agents rebuilt as a workbench (9 Nov 2026, supersedes the card versions above)

User: the card pages (plain, then colourful, then restrained) looked "cheap… sloppy with no defined purpose"; asked to rethink them. Purpose first: Skills answers "what can Neo do, how does it work, what could it do right now here"; Agents answers "which ongoing jobs to switch on, what each would handle today, what it may do". Both are pick-one-and-understand-it, so both are a **master–detail workbench** (`components/neo/page/workbench.tsx`, styles "Workbench" at the end of `styles/neo-workspace.css`).
- **Index (left, 288px, sticky):** grouped quiet rows (Skills: Enter · Reconcile · Chase · Analyse; Agents: Intake · Money owed · Close, with "0 of 6 on"). Each row: name + a live line from this company's books (`utils/pages/neo/now.ts`: `skillNow` / `agentNow`, from `todayFor` and the store: "22 bills in Needs review", "₹7.6L of Q2 ITC at risk", "20 Oct GSTR-3B due date"), else the slash command or the trigger; a tone pip, or On/Off for agents. Selected row: panel surface, elevation 1, brand edge.
- **Detail (one surface):** meta line, h1 name, what it does, actions (`/slash` chip + "Run in Neo" for skills; "Set up"/"Manage" for agents, which goes to the existing agent page). Then the **now band** (rule above in ink, "AT ANVAYA FOODS NOW", the figure in the light figure role), then two columns: the procedure as a vertical **stepper** (agents add "Starts when" and "You approve" nodes) and "What you get" (the neutral `SkillVignette` preview) or Works from / Allowed to / Stops when; then What Neo needs / You sign off, "Try asking" (sends the example), and "Policy and exceptions" folded. Agents end with the prototype-readiness note.
- Selection is in the URL: `?skill=` (Skills), `?pick=` (Agents; `?agent=` still opens an agent's own page). The skill detail sheet is gone; its content is the detail.
- Ink plus the brand accent only; status colours for status. Typecheck, type and foundations checks pass; checked at 1440.

## Workbench fixes and document collection setup, rethought (9 Nov 2026)

User: the UI of the new workbench was off and some experiences buggy; asked to rethink document-collection setup, "too restrictive and constrained", for an accountant or CA.
- **Bugs fixed:** agent pages had lost their titles (the de-slop "one page anatomy" rule hid every `.neo-library-header h1`; now scoped to exclude `.agent-detail-header`); the agent page repeated its prototype note (now on Overview only); "All agents" returned to the first agent (now `&pick=<agent>`); Document collection's header used the AI sparkle (now the inbox glyph); index live lines were cut off (two lines now); the skill preview had empty ruled space in the detail (auto height); Three-way reconciliation could be "run" at Anvaya (now `availability`: "Needs POS and settlement reports · set up for Sannidhi Hospitality", Run disabled).
- **Setup, rethought** (`components/agents/collection-setup.tsx`, styles "Document collection setup" in `neo-workspace.css`). Two panes and a sticky footer:
  - **Works before you touch anything:** the forwarding address (`forwardingAddress(slug)`) is switched on as a channel when setup opens, shown with Copy and "Working now"; the old "start with Gmail on" default is gone (`agents/index.tsx`).
  - **Channels as tiles:** Gmail, Google Drive, WhatsApp with Connect/Disconnect; labels and folders as radio chips (`SOURCE_SCOPES`).
  - **Rules as one sentence** with tappable choices (dropdown menus): "Collect *supplier bills only* from *suppliers in my masters and staff*, starting from *start of this return period*, and check *every 15 minutes*. Tell me *only in Inbox*."
  - **Always collect from / Never collect from:** type any email or domain, Enter adds a chip (`allowed` / `blocked`).
  - **"Anything else Neo should know?"** free text, stored as `CollectionSetup.note` (new optional field; not yet used by the classifier).
  - **What would happen now:** live `dryRunCollection` with a ledger tally (To Inbox · Held for you · In books · Skipped) and every document with its reason; correct by example: "Always collect" when an unknown sender held it, "Never from them" on ready rows, "Include again" on blocked ones.
- Verified headless: 8 demo documents via forwarding with nothing connected; Gmail connect + folder chip; "anyone" changes the tally; a typed sender becomes a chip; Start collecting turns the agent on ("Every 15 minutes · Watching", Forwarding + Gmail). Typecheck, type and foundations checks pass.
- Not changed: the agent pages' own overview/setup tabs (other agents) keep their existing layout; the note is saved but the rules engine doesn't read it.

## Workbench selection cleaned up; collection setup as a real flow (9 Nov 2026, later)

User: the workbench rows and selection looked "buggy"; the one-screen setup "looks like a very mocked up experience… doesn't show how it works or how the setup is being made in real time".
- **Workbench:** the index is one tinted panel (`pi-sunken`, hairline, radius md); the selected row is a white card on it (elevation 1, semibold name). The inset brand edge is gone (it curved round the row's radius and read as a glitch). The detail sits open on the page, not boxed. Tax-credit preview dots now read.
- **Setup flow** (`components/agents/collection-setup.tsx`, styles "Collection setup flow"): a four-step flow with a stepper (Connect sources → Scan → Rules → Turn on; done steps are clickable until it is on).
  1. **Connect:** forwarding address on and copyable; Gmail / Drive / WhatsApp open a consent dialog (what it will be able to do; it never sends, deletes or replies), then show "Connecting to accounts@anvayafoods.example" and "Finding your labels" before listing labels/folders as chips with how many documents each holds (dry run of that scope). The start date is chosen here.
  2. **Scan:** a paced dry run: a log on the left (sources, since date, N found, done) with a progress meter; documents land one by one on the right into To Inbox · Held for you · In books · Skipped with their reasons and senders. Nothing is added.
  3. **Rules:** the rule sentence, suggestions from the scan (unknown senders → "Always collect from them"), Always/Never lists, the note, and the tally under the current rules.
  4. **Turn on:** commits the setup and runs the first collection for real (`collectSources` with its report and per-document receipts streamed into the log and board), then "Document collection is on · N bills are in Inbox as drafts", Open Inbox / Done.
- The component keeps the last draft (`useRef`) because committing clears it; the live step reads that.
- Verified headless end to end: consent → connecting → labels with counts → scan (12 documents with Gmail, 8 forwarding only) → rules → turn on → 2 to Inbox, 2 held, 4 skipped, notifications 21 → 25. Typecheck, type and foundations checks pass.

## Skills and Agents back to plain cards (9 Nov 2026, latest; supersedes the workbench)

User called the workbench "pathetic" and asked for "a normal card style setup for both". Both pages are a plain card grid again (styles "Library cards" in `neo-workspace.css`, `lib-*`): white card, hairline, radius md, hover lift; equal heights per row with footers aligned.
- **Skills** (`components/neo/page/skills.tsx`): family filter (All · Enter · Reconcile · Chase · Analyse with counts); card = name + family tag, what it does, a live line from the books (`skillNow`: "22 bills in Needs review", "₹7.6L of Q2 ITC at risk") or "Works in Inbox · /slash", then How it works / Run in Neo. "How it works" opens a side sheet (now line, stepper, output preview, sign-off, Run in Neo). Recon at a non-POS client shows its reason and Run is disabled.
- **Agents** (`components/agents/catalogue.tsx`): "0 of 6 on" summary; card = name + On/Off state, description, "Acts when …", live line (`agentNow`) or "Nothing for it to handle at {company} today", then Details / Set up (Manage when on), both to the existing agent page.
- `components/neo/page/workbench.tsx` remains only for the sheet's NowStrip / Section / Stepper. The four-step document-collection setup flow is unchanged.
- **How it works drawer, reworked (9 Nov 2026):** header band on `pi-sunken` (family tag, "Works in …", h1 name, what it does, "Type /slash in Neo"); a stat card "At {company} now" with the figure in the display size, light (quiet sunken card when nothing waits or the skill is unavailable); a stepper whose steps carry a **Neo / You** tag (steps that ask or need the person are "You", with a hollow brand node); "What you get" as the output preview on a white paper card (elevation 2) over a sunken sheet; "Neo needs" and "You sign off" as two cards with icons; "Try asking" as a chat-style request with a Send affordance; footer Close / Run in Neo. Styles: "Skill drawer" (`dr-*`) in `neo-workspace.css`. The sheet overlay no longer blurs the page (`components/ui/sheet.tsx` uses `bg-scrim`).

## Supabase-style buttons and a dark-mode pass (9 Nov 2026)

User: buttons should follow Supabase's design system (a highlight, and a glow on hover), then optimise dark mode.
- **Buttons** ("Buttons: raised surfaces" in `styles/system.css`), after Supabase's `control-surface-shadows` / `raised-control-surface` (packages/config/css/utilities.css): a soft drop, a 1px inset top highlight and an inset hairline ring; filled buttons get a faint top-to-bottom sheen. Hover: filled (primary/default) gets a 3px halo (`--btn-halo`) and a soft glow in the brand colour (`--btn-glow`; danger has its own); outline gets a neutral halo and a stronger border; secondary (brand outline) a brand halo. Ghost, tertiary and links stay flat. Press scales to 0.97 (not menu triggers; off under reduced motion). Transitions 200ms with the enter curve. Dark mode swaps the edges to white, which is the visible highlight there, and the glow is stronger. Applies to `.ui-button` (by `data-variant`) and the page buttons `.lib-btn` / `.wb-btn`. Selectors are `html body …` to outrank the Mercury layer that zeroed button shadows.
- **Dark mode:** a contrast scan of every visible text over its real background on 14 screens found and fixed: white on the light dark-mode brand (`.lib-btn--primary`, `.wb-btn--primary`, the bell badge, the drawer's Send) now use `--pi-btn-fill`; `text-primary` (the fill tone #4260c4, 3.4:1 as text) reads `--pi-brand` in dark; the review toolbar's reason uses `text-pi-brand`. The document viewer no longer paints a large white panel: in dark `.source-stage` is `pi-sunken` and its toolbar re-takes the dark tokens (`--dk-*` captured on `:root.dark`), while the paper stays white. After the pass the scan reports no failures on Inbox, Dashboard, Skills, Agents, Neo home, GST, Banking, Purchases, Sales, Chart of accounts, Compliance checks, Notifications, the review form and collection setup.
- **Buttons corrected the same day** (user: the halo made "an entire button area glow, like an overlay effect, which is wrong"). Re-derived from Supabase's *computed* styles in a headless browser, not from source: no border; the edge is drawn inside with inset rings (black-tinted in light: top 0.024, rings 0.036 + 0.06, bottom shade on neutral; white-tinted in dark: top 0.04, rings 0.06 + 0.1), a 1px drop (0.04 light / 0.2 dark), and a near-invisible sheen on filled buttons. Hover only lifts the fill a step (`color-mix(fill, white 10–12%)`; neutral to `pi-fill` / `pi-fill-2`); there is no outer halo or glow. Tokens `--btn-raised` (filled) and `--btn-default` (neutral) in `system.css`; `outline` is the Supabase "default" raised surface; secondary keeps its brand border with drop + top highlight only.
- **Buttons, third pass (user shared Supabase "Sign in" screenshots: rest and hover):** the effect is a real 1px border plus a fill change, not inset rings or a glow. Tokens in `system.css` ("Buttons: Supabase primary"), on the blue ramp: light rest fill blue-700 + border blue-800, hover fill blue-600; dark rest fill blue-800 + border blue-400 at 40% (the lighter translucent edge), hover fill blue-700 + border blue-400 at 65%. Destructive the same on the red ramp. Neutral (`outline`, `.lib-btn`, `.wb-btn`) is a bordered surface whose border strengthens on hover. No box-shadows besides the focus ring; press 0.97.

## Fewer blues (9 Nov 2026)

User asked whether there was too much primary colour and whether other hues should be used. Judgement: blue was doing too many jobs; the fix is to take it away from places where it means nothing, not to add hues. Measured brand-blue uses per screen before: Skills 28, GST 24, Inbox/Dashboard 16, review 10. After: Inbox 6, Skills 6, review 7.
1. **Top bar calmed:** Sync is a neutral bordered button (state stays in its dot, `sync-chrome-button.tsx`); the company chip's initials are ink on white with a hairline (`organization-switcher.tsx`, open state neutral); the bell badge is ink (`bell.tsx`). Neo's tile is the only blue in the bar.
2. **One primary per screen:** Skills' "Run in Neo" and Agents' "Set up" are neutral in the grids; the drawer and each setup step keep one primary.
3. **In-form links in ink, blue on hover:** "Add line", "Edit GST", "Edit TDS & adjustments" (`.cr-add`, `.cr-totals-action-open`, `system.css`).
4. **Neutral greys:** `scripts/palette/ink-navy.mjs` neutral ramp chroma 0.02 → 0.008; sidebar surface, hover, border and ink from the neutral ramp (only the active row stays blue); dark surfaces chroma 0.028 → 0.018. Regenerated `styles/palette.css` (sidebar `#f1f7ff` → `#f8fafd`, fill `#eff4fc` → `#f2f3f7`, line `#e2e6ee` → `#e4e6e9`). Pre-change copies of both files are in the 9 Nov session scratchpad.
5. **Other hues for meaning only:** status and chart colours unchanged; no module or category colours.
- Not done (offered): a separate Neo/AI accent (violet) distinct from the action blue.

## Owner dashboard with AI insights (10 Nov 2026, supersedes the dashboard notes above)

User: the dashboard looked "blatant and lifeless"; asked for an AI-assisted dashboard that helps owners daily and monthly, with interactive, stunning charts (free hand). `?module=DASH`.
- **Data:** `config/pages/inbox/mock-owner.ts` — FY 26–27 month-ends Apr–Sep per company (revenue, cost of goods, overheads by payroll/freight/power/rent/other, cash in/out, bank, debtors, creditors) plus receivable ageing. Aug/Sep equal the MIS postings in `mock-dashboard.ts`; Anvaya Foods freight ₹42L → ₹68L matches the freight story elsewhere.
- **Insights:** `hooks/pages/inbox/use-owner-insights.ts` (`useOwnerDashboard(company, monthIndex)`) computes, never hand-writes: margin move and its biggest cost driver, fastest-growing overhead (>15%), ITC at risk with days to GSTR-3B, overdue receivables and the largest debtor, cash low point from `cashForecast` with weeks of cover. Each has evidence, a Neo question and an Open link; ranked by rupee impact. Also exports `compact` (₹ L/Cr), `grossOf`, `netOf`, `marginOf`, `opexTotal`.
- **Layout** (`components/inbox/v2/dashboard/index.tsx`, styles "Owner dashboard" `od-*` in `neo-workspace.css`): month switcher (Apr–Sep) + Export MIS; **Neo's brief** (one sentence on the month, top three insights with "Ask Neo why"); **pulse** of five KPIs with sparklines and deltas vs last month — clicking one switches the main chart; **main chart** (revenue bars with gross-profit line, or the selected measure as an area) — clicking a month selects it; **where the money went** waterfall for that month (revenue → gross on revenue scale, gross → net rescaled so overheads show) with Explain and source ledgers; **cash runway** (10-week estimate area, scheduled dashed, amber line at two weeks of outgoings, lowest week marked; click a week for its records; forecast notes kept); **overheads** this month vs last (faint bar), >15% rises in amber; **who owes you** (ageing bar, top debtors, or average collection days); **due to the government** (compliance calendar, ≤7 days highlighted, review count, ITC at risk); **ask about your numbers** box with suggested questions. All Neo actions use `useStartChat`.
- Ink and neutral marks with the brand blue for the series in focus; status colours for status. Verified headless at 1440 light and dark (contrast scan clean), KPI and month interactions. Typecheck, type and foundations checks pass.
- **Chart styles, contemporary (10 Nov 2026; user: "doesn't look good… come up with impressive, stylish chart styles"):** slim pill bars (`PillBar`, ≤28px, fully rounded); context months hatched (SVG pattern), the selected month a solid brand gradient with a dark value pill; a rounded full-height hover column (`HoverColumn`); natural curves with fades-to-nothing gradient fills; end points as a halo + dot + dark value pill (`EndPoint`, right-aligned near the edge); dotted horizontal grid, no axis lines (`AXIS_X/Y`, `DOT_GRID`); cash runway with a red "below safe" zone (`ReferenceArea`), a labelled Safe pill, a Today marker and a dotted scheduled line; dark ink tooltip; sparklines with an end dot. CSS charts: waterfall as floating pills on dashed connectors (deductions hatched), overheads as slim bars with last month as a ghost outline (hover dims the others), ageing as rounded segments with gaps (90+ hatched red, hover isolates). Recharts ignores custom components as children, so gradient/pattern `<defs>` are produced by a function (`defs(id)`) called inline.

## Owner dashboard, third pass: problem audit and open charts (10 Nov 2026; supersedes the two dashboard notes above)

User asked whether the dashboard solves a real problem, whether its AI is useful, and found the charts "boxy". Audit findings, all fixed:
- **The headline missed the story.** It led with "revenue ₹100 Cr (+0.0%)"; the month's news was net profit down 34.5% (₹8.4 → ₹5.5 Cr) on flat sales. The brief now opens with profit and names the two biggest movers from the bridge ("Cost of goods took ₹2.4 Cr of the ₹2.9 Cr drop, freight ₹26L").
- **Ranking was broken.** The cash insight's "impact" was a month of outgoings minus the low balance (₹62 Cr), so a false alarm ranked first ("1.5 weeks of cover" for a business taking in ₹92 Cr a month), and the "safe" line sat above today's balance, painting the whole runway red. Replaced by a real cash insight: cash out > cash in (₹2 Cr in Sep, a first this year) with receivables up ₹4 Cr and collection days 14 → 16. `Insight.rank` = rupees, ×40 for a deadline inside 7 days (ITC before GSTR-3B now ranks first).
- **Contradiction:** "No approved invoice is past its due date" printed beside an ageing bar with ₹14 Cr past due. The sentence now reads from the ageing (`pastDue`, `over60` from the hook).
- **AI actions re-explained instead of doing.** Every item had "Ask Neo why" (repeating the evidence), plus "Explain" and an ask box. Each insight now carries `act` (a request an existing Neo task runs): List the invoices at risk (ITC task), Top suppliers this month (ask-books), See who owes you (ask-books), Break down by transporter (freight insight), Draft reminders (collections). Explain and the ask box are gone; the top-bar Neo remains.
- **Charts:** six equal revenue bars on a 0–105 Cr scale said nothing; hatching, dotted grids and dashed connectors broke the dataviz rules; the waterfall changed scale mid-chart.
Layout (`dashboard/index.tsx`, styles "Owner dashboard, third pass" in `neo-workspace.css`): the view is one white surface, sections split by space and hairlines, no cards. Neo's read (display headline, Needs you rows) → metric tabs (Net profit default) that scrub with the hovered month → hero: revenue and cost lines with the profit band between (range Area), or the measure as a gradient area → **Why profit moved** (floating-bar bridge from last month's profit, `bridge` in the hook; decreases `--viz-div-neg`, totals neutral/blue; moves under 1% fold into "Smaller moves") beside **Where overheads go** (donut, fixed opex order on `--viz-1…5`, hover links slice and legend, centre shows the slice) → **Cash, next 10 weeks** (stats row, area + dashed scheduled line, low point; notes kept) beside **Who owes you** (days to collect + trend, ageing on the sequential ramp) → **Due to the government** as a stepper. Ink tooltips; animations off under reduced motion.
- Verified headless at 1440 light and dark on :3006, hero scrub and donut hover. Typecheck, `type:check`, `foundations:check` pass. Not checked: Arkaya Manufacturing, 390px. Pre-change copies of the three files are in the session scratchpad (`backup-pre-dash`).

## Owner dashboard, fourth pass: bento (10 Nov 2026; supersedes the third pass's layout, keeps its audit fixes)

User found the open, card-less third pass "pathetic"; asked for a clean, impressive rethink. Causes: no containers made it read like a document; a 32px sentence led instead of numbers; four hues (blue, orange, teal, magenta) fought; 300-weight figures looked thin; uneven widths and dead space. References from Mobbin (Mercury, Copilot, Square, Revolut).
- **Layout** (`dashboard/index.tsx`, styles "Owner dashboard, bento" in `neo-workspace.css`): page head (month · company, one-line summary, month switcher with ink selected state, Export MIS) → four KPI cards (net profit, revenue, gross margin, cash) with sparkline + delta, the selected one drives the big chart → big chart card (8/12: figure that scrubs with hover, revenue/costs/margin facts, revenue vs costs with the profit band, or the measure as an area) beside **Needs you** (4/12: Neo's ranked items, each row runs its `act` request) → **Why profit moved** (bridge) beside **Where overheads go** (ledger rows with rounded bars) → **Cash, next 10 weeks** (8/12) beside **Who owes you** (days to collect, ageing bar, bucket rows) → **Due to the government** strip (five cells split by hairlines, date tiles; ≤7 days in warning).
- **One hue:** every chart uses `--viz-1` and its sequential steps plus `--viz-neutral`; status colours only on deltas, Neo's dots and deadlines. Cards: white, hairline, `--elevation-1`, radius md, 20px padding, 16px gaps.
- **Canvas:** white (`--pi-page`), like every other page; the user asked for white over the grey `--pi-sunken` canvas. Cards separate by hairline + level-1 shadow. FeaturePage's empty top bar has its padding removed on this view.
- Verified headless at 1440 light and dark; typecheck, `type:check`, `foundations:check` pass. Pass-3 copies in the session scratchpad (`backup-pass3`).

## Ink Navy kept; four colour-role fixes (10 Nov 2026)

User asked whether the ink (brand) colour suits the prototype. Audit (Inbox, Dashboard, Purchases, GST, Neo, CoA at 1440): keep `#324ca8` (7.7:1 on white, 4–10 brand uses per screen, one ramp with near-neutral greys; four past palette swaps were reverted). The problem was role overload, fixed in place (roles in system.css "Colour roles, 10 Nov 2026"):
1. **AI mark** (`ai-mark.tsx` → `.ai-mark-ui`; engines' `.ai-mark` / `.predtag--ai` in bill-form.css): `--ai-mark` (blue 500 light, blue 400 dark), no tile at rest, `--ai-mark-tint` on hover or row hover. The "New" chip is unchanged.
2. **Info is neutral:** `Pill` tone info → `bg-pi-fill text-pi-body`; `Notice` info → `pi-line-2` border on `pi-head-bg`; Badge `default` and `information` → neutral; Badge `primary` → brand tint explicitly.
3. **GST Manually matched** → teal `--viz-2` (`.status-manual-dot/-chip`, ink `#0b6b5c` on `#e6f5f1`, 5.7:1). Sky beside AI Match failed the dataviz validator (ΔE 7.8 normal vision); the four status hues now pass (worst 12.6 protan, 19.7 normal).
4. **Links:** text links in `main` underline on hover; links inside running text (`p/li/td > a`) always underline; Neo prose already did. Dashboard Neo actions underline on row hover.
`--pi-teal` (secondary series) is unchanged elsewhere. Pre-change copies in the session scratchpad (`backup-colour-fixes`). Verified headless: GST, Inbox, AP review; typecheck and `foundations:check` pass.

## Organisation switcher redesigned (10 Nov 2026)

User found the switch-organisation sheet "off-putting". Causes: a blue-tinted "Current organisation" card (blue caps overline, blue border, blue initials) against the brand-blue role rule; three avatar treatments; three-line rows; cmdk's auto-selected first row looked hovered (mercury-overlays paints `[cmdk-item][data-selected]`); a blue text link footer and a large empty area.
- `components/top-bar-layout/organization-switcher.tsx` + "Organisation switcher" in `styles/system.css`: 400px sheet; head (title, one line, close) → 32px search → **Current** (brand-filled avatar and a check, the one blue element; meta "GSTIN · state · ERP"; rename pencil) → **Other organisations · N** (36px neutral avatars, name + "GSTIN · state", "Switch →" on hover) → outline "Create organisation" button. No boxes inside the sheet.
- cmdk's selected row shows only after typing or arrow keys (`data-keyed` on the Command root); `html .org-sheet .org-row[cmdk-item]` outranks mercury-overlays. The sheet opens with focus in the search (it used to land on the close button, so typing did nothing); search by name or GSTIN and Enter switch.
- Verified headless at 1440 light and dark; search "27AAB" → Enter switched to Arkaya. Typecheck, `type:check`, `foundations:check` pass. Pre-change copy in the session scratchpad (`organization-switcher.pre.tsx`).
- **Drawer stays open behind Rename / Create (10 Nov 2026, user: the drawer "automatically vanishing" was not intuitive).** `launchEditor` no longer closes the sheet; while the dialog is up the sheet ignores outside clicks and Escape (`onInteractOutside` / `onEscapeKeyDown`), and closing the dialog refocuses the drawer's search. After a rename the Current row shows the new name; after a create the new organisation is Current and the old one moves to Others. Verified headless: rename → saved in place, Escape closes only the dialog, create "Nova Traders" → Current.

## Figures carry the read (10 Nov 2026; supersedes "300 figures ≥ 28px")

User: numbers weren't highlighted enough. Audit of every numeric text node on Inbox, Dashboard, Purchases, Sales, Banking, GST, CoA, Stock items, Checks and the review form found three causes, all fixed:
1. **Summary figures were weight 300** (`figure` role, `.type-kpi`, `.wb-now-figure`, `.cs-tally dd`, `.dr-stat-figure`): the ₹ and digits washed out next to 600 headings. Now semibold (600). `tailwind.config.ts` changed; `html .text-figure` in system.css ("Figures") restates the weight until the dev server restarts.
2. **Register amounts were forced to 400** (`[&_.fig]:font-normal` in workspace.tsx `COLUMN_INK.Amount`, register.tsx, bill-register.tsx), the same weight as every other cell. Removed, so `AmountText` shows medium ink rupees with faint paise; totals stay 600.
3. **Two rupee formats:** the AP/AR engines (`money()`, the invoice total; sheets rebuilt), `bill-review.tsx` and the journal printed "₹ 20,00,000.00". All now "₹20,00,000.00", like the rest. The paper facsimiles in `preview.tsx` keep the space (they draw documents).
Hierarchy now: figure 28/600 · KPI 24/600 · hero 32/600 · table amount 14/500 (paise faint 400) · total 14/600. Verified by re-running the audit; typecheck, `type:check`, `foundations:check` pass. Backups in the session scratchpad (`backup-numbers`).

## Software-company dataset (10 Nov 2026, supersedes the "Fictional enterprise dataset" pass the same day)

User: the first fictional names and `.example` domains "don't look professional enough"; asked for "proper software-based product companies" as the dataset. Decisions (AskUserQuestion): full SaaS re-theme of all three clients; brand-style tech names for parties. Rule followed everywhere: keep every id, date, voucher number, amount and count; change names, items, ledgers, HSN/SAC, narrations and copy; where a GST rate had to move (5% goods sales → 18% software/hardware) the grand total was kept and sub-total/tax/lines re-derived, so payments and bank matches still tie. Real infrastructure kept: banks/IFSC, GST portal, BESCOM/MSEDCL/BSNL, Tally/Zoho, Amazon Pay, Google Play and the App Store.
- **Clients** (ids unchanged): `shakun` → **Tillwave Technologies Ltd** (cloud POS and retail-operations SaaS that also ships its own POS hardware; Bengaluru HQ, Hoskote fulfilment centre replaces the Harihar plant, HRH-* ids kept; CIN U62011KA2004PLC034871, PAN AAWCT8421F, GSTIN 29AAWCT8421F1ZQ; branches Karnataka HQ, Maharashtra Branch, Gujarat Office, Chennai Engineering Centre, Hyderabad Office). `acme` → **Northlark Software Ltd** (observability and incident-response SaaS, Pune; CIN U62012MH2012PLC115822, PAN AABCN5582A, GSTIN 27AABCN5582A1ZN; branches Pune HQ, Hinjewadi Engineering Centre, Pune Shared Services, Ahmedabad Support Centre, Chennai R&D Centre, Bengaluru Sales Office). `nandhini` → **Vernacle Technologies Pvt Ltd** (consumer language-learning app; CIN U62011KA2011PTC058342, PAN AADCV5532H, GSTIN 29AADCV5532H1Z5; branches Bengaluru HQ, Content Studio, Hyderabad Office, Chennai Office). Name checks (web, 10 Nov 2026): no companies found named Tillwave, Northlark or Vernacle ("Lingopath" was rejected: an app by that name exists).
- **Parties:** the full old→new map and the client briefs are in `docs/dataset/saas-bible.md`; ledger, cost-centre, stock and GSTIN maps in `docs/dataset/*.json`. Main ones: Rivermart Retail, Shelfwise Retail, Harbourleaf Hospitality, Velvetbean Cafés, Arclight Distribution (Tillwave customers); Torqline Motors, Meridian Mobility, Terravista Projects, Boltline Systems (Northlark customers); Devonix Infotech (laptops; "Devonix WorkPro"), Aerolith Web Services (cloud), Arcwire Electronics (mainboard EMS), Halcyon Display Technologies, Aerowave Components, Tessellate Datacentres, Vellum / Stackbox Packaging, Brightwire Networks, Bluestride Express, Movewell Logistics, Orbitlane Logistics, Emberstack Software, Echowave Media, Amberleaf Facilities, Bayleaf Facility Services. Domains are brand + .com/.in/.io.
- **Content:** chart of accounts re-ledgered (e.g. Sales - SaaS Subscriptions 18%, Purchase - Device Components, Power & Fuel - Fulfilment Centre, Data Centre & Colocation); inventory is POS hardware, components, packaging, refurbished units (Tillwave) and employee kit (Northlark), internal keys such as `CATEGORY.edible` and item ids kept; `mock-enterprise-parties.ts` rewritten (32 Tillwave, 22 Northlark); sales invoices INB-2044/2045/2031/CONV-004 and PO-RELIANCE-1042 moved to 18% with totals kept (the PO is 200 POS Pro T2 kits + Cloud POS); AP/AR engines' sample masters re-themed and sheets rebuilt; Neo copy, recon (see the note at the top of the recon section) and banking narrations re-themed. The batch sample's "Hoskote" cost centre is deliberately absent from masters.
- **Checks:** `tsc` clean, `foundations:check` clean, recon 27/27, enterprise-data (75 documents reconcile; PO qty now 200), neo-conversation and the UI tests pass; ai-calculations, neo-skills, inbox-v2, inbox-sources, ar-predictions fail exactly as on the pre-change backup. 87 source documents regenerated. Backup before this change: scratchpad `aia-final-pre-saas.tgz`.
- **Known gaps:** the owner dashboard's figures were kept, so Tillwave shows an 11.8% gross margin (a hardware-heavy story, low for SaaS); Northlark has no export (LUT) customers because the enterprise-party structure requires an Indian GSTIN.

## Owner dashboard, symmetric grid (10 Nov 2026, fifth pass, supersedes the bento layout)

User: the dashboard "looks so bloated and lacks aesthetic appeal"; asked for "proper and symmetrical layouts". Now one two-column grid (`.od-row`, 1fr/1fr from 1100px, stacked below) under a single four-cell measure strip (`.od-kpis`, hairline dividers, 2px brand rule on the picked cell, no sparklines), so card edges align top to bottom. Rows: trend · Needs you; why profit moved · where overheads go; cash 10 weeks · who owes you; deadline strip. Paired cards share `--od-body` (240px). Removed: the hero's repeated figures (hover is a tooltip now), the 8/4 rows, card shadows, the inline assumption form (now "Add assumption" → `PageDialog`), Neo items' separate action line (one-line evidence + chevron; the label is the button title), the reminders button (now a brand link beside DSO). Backups: session scratchpad `dashboard-pre-sym.tsx`, `neo-workspace-pre-sym.css`. Checked at 1440, 1280 and 1024.

## Owner dashboard, one story per measure (10 Nov 2026, sixth pass, supersedes the symmetric grid)

User: the chart followed the KPI cards but "the rest looks irrelevant around it… very random"; fewer stats allowed, each clearly defined. Now three bands on a 2 : 1 grid (`.od-row`, `.od-story`). (1+2) one card `.od-focus`: three measures (Revenue · Net profit · Cash in bank, each with a one-line definition) over the picked measure's story: six month-end bars (open month dark, click opens it) under the first two measures, and its drivers under the third, always in one form (kicker, headline, context line, `Drivers` bar list, one action): Revenue → still to collect by age (+ reminders / who owes us); Net profit → drivers against last month with gross margin in the context (+ ledgers dialog); Cash → in / out / owed both ways with the 10-week low as headline (+ assumption dialog). (3) Needs you (2 parts) · Due to the government as a vertical list (1 part). Dropped: gross margin as a KPI, the separate bridge chart, overheads card, cash-forecast chart and its week dialog, receivables card. Backups: scratchpad `dashboard-sym.tsx`, `neo-workspace-sym.css` (previous pass).

## Owner dashboard, polish pass (10 Nov 2026, seventh pass, builds on "one story per measure")

User: the dashboard felt "misplaced… bleak… off-putting"; asked for UI distinction, aesthetics and definitions. Kept the structure; changed: overline band headings ("How September went", "What needs you"); measures as separate lifted tiles (radius-lg, elevation-1; picked = brand tint + brand border; label + one-line definition above a display-size figure; change as a tinted pill); story card lifted, drivers panel on `--pi-head-bg` with a verdict pill (`.od-pill` good/warn/bad: "Watch collections", "Down on Aug", "Spending ran ahead"…), larger headline, 8px soft status bars (`--pi-*-line`); bars carry value labels (open month bold) and a per-measure subtitle; Neo items lead with "Act now / Watch / Good news" pills instead of dots; deadlines end in an "In N days" pill (amber within 7). Columns: `--od-third` = (100% − 2 gaps) / 3 drives `.od-row` and `.od-story`, so the story split and the bottom row sit exactly under the third tile. Backups: scratchpad `dashboard-story.tsx`, `neo-workspace-story.css`.

## Dashboard header, panel and chart colour roles (10 Nov 2026, eighth pass)

User flagged the page head as random and "Still to collect" as odd ("the colour seems off"); asked to check chart colours against foundations (dataviz skill). Findings: driver/ageing bars used status tints (`--pi-*-line`) as chart fills (foundations forbid status as series colours); ageing (ordered) needed a one-hue ordinal ramp; profit drivers (polarity) needed the defined diverging pair; driver figures were status-coloured (text must be ink); the panel sat on `--pi-head-bg`, a different surface from every other card; bars used 6/2 radii instead of `--viz-bar-radius` (4px data end, square baseline); viz tokens were pasted hex, not the palette ramp.
- **Foundations (system.css §11):** blue viz tokens now reference `--color-blue-*`; new roles `--viz-highlight`, `--viz-context` (light seq-3, dark seq-2 so the highlight leads), `--viz-ord-1…5` (light blue-400→800, dark blue-700→300; ordinal checks pass: light end 2.61:1 / 2.36:1), `--viz-favourable` / `--viz-adverse` (= diverging pair; ΔE 32 normal, 25.8 CVD, ≥3:1 both modes), `--viz-track`. Computed values unchanged. Documented in `docs/foundations-reference.html` (#viz, Roles table).
- **Dashboard:** page head = meta line (company · Monthly review · FY) + h1 month, controls centred on the title row (segmented months, Export MIS with icon), summary sentence below with figures in bold, hairline under the head. Drivers panel is white like the cards, its head matches the chart's (h3 title + caption), then the figure with its label and the verdict pill on one row; bars use roles (ageing ordinal, profit and cash favourable/adverse), figures in ink and signed. Chart bars use highlight/context and 4/0 radii. Backups: scratchpad `dashboard-story.tsx`, `system-pre-viz.css`.

## Dashboard visual forms audited (10 Nov 2026, ninth pass)

User asked whether each visual is the theoretically correct form. Cross-checked with the dataviz skill (choosing-a-form, marks-and-anatomy, anti-patterns). Kept: stat tiles with change pills, emphasis columns for monthly flows, the Neo and deadline lists. Corrected:
- **Columns:** 24px max (was 56) and only the open month labelled (was a number on every bar).
- **Cash in bank** is a balance (a level), so it is a straight 2px line through month ends with dots, the open month labelled; no area fill because its axis is cut to ₹5 Cr steps around the data (bars and areas must start at zero).
- **Still to collect** is part-to-whole over ordered buckets: thin segmented bar (8px, 2px gaps, ordinal ramp) over swatch · bucket · share · amount rows. The old tracked bars read as meters ("Not yet due" looked 100% full).
- **Profit drivers** are signed contributions: diverging bars from a centre zero line (left = hurt, `--viz-adverse`; right = helped, `--viz-favourable`), sign printed, "← Hurt profit · Helped profit →" legend.
- **Cash in and out** mixed flows and balances on one tracked scale: now two paired comparisons, each on its own scale with its net (Cash in September: came in vs went out; Owed at month end: customers vs suppliers).
- Standalone figure uses proportional digits (`.od-story-num`), not `.fig`.
Component types `Split`, `Diverging`, `Pairs` replace `Drivers`. Backups: scratchpad `dashboard-v8.tsx`, `neo-workspace-v8.css`.

## Bill / invoice totals strip, one anatomy (10 Nov 2026)

User flagged the totals strip (Taxable value · GST · Bill total) as asymmetric: Taxable had only a figure, GST carried the "Less TDS" note under its figure, Bill total was right-aligned with its link at another height. Now every cell is a four-row grid (label · figure · note · action; note row flexible, action pinned to the bottom), all left-aligned, so figures share a baseline and both edit links share one bottom line. Notes: "Before tax and deductions" (taxable), "On the taxable value" (GST), and the total's note is `data-total="deduction"`: "After TDS of ₹…" when anything is withheld, else "Payable to the supplier" / "Receivable from the customer" (set in `bill-review.tsx` onMessage). Markup in `review-layout.ts`; styles at the end of `styles/bill-form.css`. The double rule under the total figure was later removed (see below).

## No double rules (10 Nov 2026)

User: remove the double line under totals "from wherever you have used it… it looks ugly". Removed from `tr.ledger-total` (GST breakdown Total row), `.ledger-total-block`, the review forms' grand total figure (`.cr-totals-cell:last-child b`) and Neo's `.sv-totals`. A total line keeps one ink hairline above it and semibold weight. Do not reintroduce double rules or double underlines anywhere (this supersedes the "Accounting signature" note above).

## Overlap fixes: list overlays and the Ask Neo pill (10 Nov 2026)

User reported a hairline box cutting across the edit-bill view. Cause: `OverlayScrollbars` (components/common/overlay-scrollbars.tsx, used by 12 lists) drew its viewport frame (a bordered absolute box) and thumbs on a raw `z-30` layer with no stacking context, so it painted above the record panel (`--layer-nav`, 20). Fix: the layer is `z-[var(--layer-sticky)]` and its parent gets `isolation: isolate` (`:has(> [data-slot="overlay-scrollbars"])` in system.css), so list layers stay inside their list. Audit (scratchpad `overlap.cjs`): with pointer events forced on, hit-tests a 19×19 grid inside every open record panel, sheet and dialog across Inbox (read, edit + document, review), Purchases, Sales, Journals, Banking, COA, Stock, org switcher and the dashboard dialog; zero foreign hits after the fix. Also found: the floating Ask Neo pill covered "Items total" and the totals strip at the end of the full-screen review; the pill now carries `data-slot="neo-floater"` and, while it is on the page, review scrollers end with 80px clearance (pill 40 + offset 24 + air 16), so the last block always scrolls clear. The pill still floats and drags (4 Nov decision).

## UI audit reference (10 Nov 2026)

Full UI audit of the prototype, as a Word document and a local HTML reference: `docs/ui-audit/AIA-2.0-UI-Audit-2026-11-10.docx` and `docs/ui-audit/index.html` (screenshots in `docs/ui-audit/img`). Both are generated from one source, `docs/ui-audit/source/content.cjs`, by `build-docx.cjs` (needs the `docx` npm package; it was installed in the session scratchpad, not the project) and `build-html.cjs`; `measure.json` holds the per-screen measurements (font sizes, contrast, sub-24 px targets). Headline findings: 7 high (one page anatomy across modules; tint means selected only; counts that disagree, e.g. Banking badge 72 vs 71 on the page; sub-24 px table controls; phone width; extraction toast over the review form; dark-mode clipped Actions header), 9 medium, 4 low, plus a "retain at all costs" list (document-beside-form review, evidence-first AI, Plex type system, token foundations and the check, restrained colour, docked Neo, one table language, compliance checks, GST summary, the dataset).

## UI audit fixes, phase 1 (10 Nov 2026, later)

User asked for a strategy from `docs/ui-audit/index.html` and for the changes to be made. Strategy: fix the definitions and the measurable defects first (they cannot be a matter of taste), then the consistency rules, and leave the structural redesigns (one page anatomy, phone layouts) for a decision. Everything in the audit's "Retain at all costs" list was left alone. A tarball of the tree before this work is in the session scratchpad (`aia-final-pre-audit-fixes.tgz`). Done, by audit ID:
- **H3 counts, one definition each.** Banking's Unreconciled card now sums every ledger, cash included, so it equals the sidebar badge and the column (72 = 72; it was 71, bank and card accounts only). A book's Needs review tab holds Needs Review + Duplicate while the Inbox badge and the "ready for review" notice count Needs Review only, so the tab's count says what it covers on hover (`reviewHint` in register.tsx; `hint` on `UnderlineTabs`).
- **H6 toasts** sit top-right, 8px under the top bar, for 5s: Sonner (`_app.tsx`) and the engines' own stack (CSS in system.css; the 5s is in `public/{ap,ar}/index.html`). Nothing floats over the items table or totals.
- **H7** the pinned Actions cells take 8px side padding in both themes (system.css). The rule was light-only in mercury-theme.css, so dark clipped "Actions" to "ction".
- **H4** 24px hit areas through `::before` on sort, filter, tree expanders and row menus in every table (system.css). The Inbox and the checkbox already had them; the audit's count measured boxes, not hit areas. Glyph boxes and column minimums are unchanged. Column resize handles (10px drag separators) are not counted.
- **M3 number formats.** Rate in the AP/AR items table and line sheet is grouped (`grpNum`, both engines, sheets rebuilt; `num` strips the commas on read). The Compliance headline is compact (`compact`, full figure on hover). Rules: tables and forms full Indian grouping with faint paise; headlines compact; never ungrouped.
- **M1 sentence case** for tabs, columns, buttons, placeholders and form labels across modules (about 270 strings; scratchpad `case.py`). Proper nouns, acronyms and place names keep their capitals (Inbox, Neo, GST, ERP). Keys and stored statuses were not touched: `"Needs Review"`, `"GST Registration"`, `"Voucher Type"` stay as keys and are relabelled on screen (`COLUMN_LABEL`, `StatusPill`). Capitals remain only in the overline style. Not swept: data names (ledgers, parties), `config/pages/inbox/sales-upload.ts` and the GST column-mapping field names (they may be matched against file headers), and the engine sheets' own labels.
- **M2 verbs.** Upload for files, Add for a master (Add ledger, Add stock item), Create for a voucher (Create journal voucher, was New), Run for a job (Run reconciliation, was New / Start; Run checks is now the page's primary).
- **M4** Voucher no. never truncates in the registers (`table-sizing.ts`: Purchases 232/248, Sales and Journals 200/216).
- **M5** "Not synced" is a neutral dot with no ground; only "Sync failed" earns a tint. The AI mark on the Inbox voucher type was left: every route there is the AI's decision, which is the mark's rule.
- **M6** "Last edited by" is off by default in Purchases, Sales and Journals (Columns menu has it). The Inbox's GST registration column already hides for single-registration companies; left as is.
- **M7 review header.** The AI routing note is body ink with the AI mark, and Delete moved into a "More actions" menu, so Approve & Next is the only strong element.
- **M8** only critical notices wear the corner dot on their glyph; unread is the dot after the title.
- **M9** the GST overview bar has three groups (Matched · Needs a look · Missing) with counts; the six statuses stay in the table. The bar is a picture and the legend entries are the buttons. GST tabs and status names are sentence case.
- **H2** the masters' summary cards are one white surface; "Not synced to ERP" shows a warning dot after its label when something waits (`attention` on `SummaryCard`). Brand tint means selected only.
- **H5 (part)** the dashboard's measure tiles stack under 700px.
- **L2** Banking's Sr no. is off by default. **L3** one empty-value mark: "—" in faint ink (the hyphen outliers were changed; the audit proposed an en dash, but "—" is also a stored sentinel in the store). **L4** the page overflow button has a tooltip.
- **Phase 2 (same day; user: "Go ahead and do what's right").**
  - **H1 page anatomy:** trail, header row (summary line + one primary), tabs, toolbar, summary strip, content. Banking, Chart of accounts and Stock items now draw their KPI cards under the toolbar, as GST draws its overview (the block was moved in `bank-list.tsx`, `ledger-tree.tsx`, `items-list.tsx`). The template and the rules that go with it are in `docs/foundations-reference.html` (#anatomy).
  - **H5:** 1024px is the declared minimum. Below it the shell shows a dismissible line (`SmallScreenNotice` in `components/sidebar-layout/index.tsx`, sessionStorage `aia.smallScreenNotice`); nothing is blocked, because Neo and the dashboard have phone layouts. The rail and tables were not rebuilt for phones.
  - **M8:** Notifications stays a reading column (800px) but starts on the page gutter instead of centred.
  - **L1:** `record-details.tsx` fields are caption label over medium-ink value with 16px rows. The AP/AR engine's read mode in the record panel was left: it keeps the edit form's geometry on purpose, so switching modes does not move fields (`record-panel.module.css`).
- **Phase 3 (same day; user: "Finish the rest").**
  - **H1:** Banking's header row has its summary line ("5 ledgers · 72 transactions to reconcile", `PageHead` `sub`). GST, Compliance and the Dashboard already follow the order.
  - **H3:** a book's Needs review tab says what its count holds, in view: "Needs review 21 · incl. 3 duplicates" (`reviewNote` in register.tsx, `note` on `UnderlineTabs`). 21 − 3 = the notice's 18.
  - **H7 / H4 guard:** `tests/table-headers-browser.cjs` walks seven table pages in light and dark and fails on a cut header label or a control under 24px. Run with `PLAYWRIGHT=<path to node_modules/playwright>` and the dev server up; it uses system Chrome. Its first run found "Voucher date" cut on Sales and Journals in dark (dark headers are weight 500, light 400), fixed by a 168px floor.
  - **M1:** the AP/AR engines' own labels, placeholders and dialog titles are sentence case (85 strings, sheets rebuilt), and the sales-upload and GST field labels too (they are mapped by key; the uploaded file's own headers stay as the file has them). Engine `name:` values are data and were not touched.
  - **M3:** Rate groups as you type in both engines (one capture-phase `input` listener, caret kept), and `components/common/rupee-input.tsx` (journal Dr/Cr) does the same. Quantity and percentage fields are not money and stay plain.
  - **M4:** Inbox Party floor 228 and User (sender address) off by default, so six columns fit 1440 with every party in full. Purchases floors raised (dates, party, amount, payment); Voucher no. takes spare width first (preferred 248) instead of a higher floor, which had squeezed the review tab.
  - **M5:** on the Inbox, the AI mark rests in view only where the AI chose a book other than Purchases; on a purchase row it shows on hover or focus.
  - **M6:** GST registration is off by default while every document of the company carries one registration (`oneRegistration` in workspace.tsx); it returns when a second appears.
  - **M9:** inside each group of the GST bar, the statuses are steps of the group's hue (100 · 70 · 45%); Missing leads with Missing in 2B.
  - **L1:** the record panel's read mode has 24px value rows in medium ink (end of `record-panel.module.css`); edit mode keeps 38px and the height animates.
  - **L4:** the keyboard-shortcuts buttons and the page overflow button use the Radix tooltip (`Tip`), so the label shows on keyboard focus as well as hover.
  - **Skip link:** padding restated on focus (`not-sr-only` reset it); the shown link is 36px tall.
  - **Left by judgement:** the AI routing note stays beside Post as (it explains the route, not the vendor; M7 asked for it beside the vendor); "—" stays the empty mark (L3); shortcuts were not moved into ⌘K; the dashboard's 11.8% gross margin is the dataset's hardware-heavy story and was not changed; Compliance cards print paise only when there are any.
- **Phase 4 (same day; user: "Close all of them"). Supersedes "Left by judgement" above.**
  - **M7:** the AI's routing reason is placed on the Vendor / Customer heading's line of the AP and AR forms (`formNote` and its effect in workspace.tsx; `.cr-ai-note` at the end of `bill-form.css`). The engine draws that heading, so a MutationObserver puts the note back after a redraw. Journals have no party section and keep the reason beside Post as.
  - **L3:** the empty-value mark on screen is an en dash "–" (React fallbacks and the engines' `cr-na` / `t-cell` marks). The stored sentinel is still "—" (`store.ts`, `conversion-spec.ts`, `use-recon.ts`) and comparisons against it are unchanged; the paper facsimiles keep their own marks.
  - **L4:** "Keyboard shortcuts" is in the ⌘K palette's "This page" group (window event `aia:shortcuts`, heard in workspace.tsx). The toolbar buttons stay.
  - **H5 phone:** under 700px the rail is a drawer (`phone` / `drawerOpen` in `components/sidebar-layout/index.tsx`; menu button passed as the top bar's `leadingContent`; scrim, Escape and choosing a page close it). Inbox, Purchases, Sales and Journals draw `PhoneRows` (`components/inbox/v2/ui.tsx`) instead of the grid when they have rows; an empty state stays in view. Banking, masters and GST tables still scroll sideways.
  - **Dashboard margin:** Tillwave's gross margin is 61.8% in September (64.2% in August). ₹50 Cr a month moved from cost of goods to payroll in `mock-owner.ts` and from cogs to opex in `mock-dashboard.ts`, the same every month, so revenue, net profit, cash and every month-on-month move are unchanged. `tests/ai-calculations.test.cjs` expects the new margins.
  - **Compliance cards** show `AmountText` (full grouping, faint paise) on every card.
  - **Purchases party** floor is 300px, so the longest vendor name shows in full.
  - **Audit files** regenerated with a "Fixed" status under each finding (`status` in `docs/ui-audit/source/content.cjs`; the Word build needs `docx`, installed in the session scratchpad and passed through `NODE_PATH`). Scorecard and screenshots still show the prototype as audited.
  - **Tests, compared with the pre-change tree** (the backup tarball served on :3016): the five unit tests that fail (ai-calculations, ar-predictions, inbox-sources, inbox-v2, neo-skills) fail with the same errors on both. The browser suites are written for port 3001 and hard-coded Playwright paths; run against :3006 through a resolver shim, neo-knowledge passes and the other nine fail at the same step on both trees (stale selectors such as "Set up agent" and "What moved"). `tests/neo-layout-browser.cjs` was updated for the note's new place and still stops at its later, older Neo-panel step.
- **Checks:** `tsc`, `type:check` and `foundations:check` pass; recon, enterprise-data, neo-conversation, neo-knowledge, neo-skill-composition, table-sizing, button and badge tests pass; ai-calculations, neo-skills, inbox-v2, inbox-sources and ar-predictions fail as before this work (see the dataset note). Verified headless (system Chrome through Playwright) at 1440 light and dark and 390: review, Inbox, Purchases, Banking, Chart of accounts, GST, Notifications, Dashboard.

## Table top border restored (10 Nov 2026, latest)

User: "Top border for the tables are missing." Cause: the 10 Nov overlap fix moved the `OverlayScrollbars` layer (which draws the table's frame, `[data-slot="table-viewport-frame"]`) down to `--layer-sticky` (10). The sticky table header is opaque at sticky + 5 (15), so it covered the frame's top edge on every page-level table. The layer is now `calc(var(--layer-sticky) + 6)`: above the header, below `--layer-nav` (page toolbar, record panel), and still isolated inside its list, so the earlier overlap bug does not return. Do not lower it under the header or raise it to the nav layer. `tests/table-headers-browser.cjs` now also fails when the frame's top edge is covered. Verified light, dark, scrolled, and with a record panel docked.

## Uploaded invoices table, row height, "Sep", AI mark (10 Nov 2026, latest)

User: the Uploaded invoices table "does not look the same like other tables", and asked why only a few Inbox rows showed the AI icon.
- **Row height:** the light theme floors table cells at 40px (`mercury-theme.css`); a row reached 56px only where a cell held a tall control. Sales and Journals registers and the uploaded-invoices table were 40px beside 56px everywhere else. `system.css` now gives `td.h-row` inside `.table-scroller` the row token (56px) in light too. Chart of accounts (44px tree rows) and the GST ledger (40px) do not use `h-row` and keep their own heights.
- **Uploaded invoices** (`sales-upload/uploaded-invoices-table.tsx`) uses the shared `TABLE_CLASS` / `HEADER_CLASS` and 16px cell padding; tab reads "Uploaded invoices"; mode labels are "Item mode" / "Accounting mode".
- **"Sep", not "Sept":** newer browsers print "Sept" for en-IN / en-GB short months, so Sales read "4 Sept 2026" beside Purchases' "13 Sep 2026". `lib/short-months.ts` (imported first in `_app.tsx`) wraps `toLocaleDateString` / `toLocaleString` to print "Sep". About forty call sites rely on it; do not remove it without moving them to date-fns.
- **AI mark on the Inbox:** restored on every row whose voucher type is still the AI's decision. The phase 3 change (M5) had hidden it on purchase rows until hover, which read as a bug. The rule is the 7 Oct one again; do not hide it by route.

## Map fields table inset and framed (10 Nov 2026, latest)

User: the table "colliding with corner" in the sales upload's Map fields step. It ran edge to edge, so the theme's rounded header corners met the sidebar and the window edge. `sales-upload/mapping-page.tsx`: the table sits in a `mx-page` frame (hairline, radius md, `overflow-clip` so the sticky header still sticks); header cells drop their own top rule and radius, first and last cells their side rules, so the frame is the only perimeter. Headers are sentence case ("Excel header fields", "AIA fields", "Data preview"). Not changed: in dark the header sticks at 56px, under the page's own sticky head (it sticks at 153px in light); the preview step's status names ("Missing Data") and "Voucher/Invoice Number" are still Title Case.

## Neo home as the morning brief (10 Nov 2026, latest; supersedes the 9 Nov "Neo home" de-slop layout)

User: the Neo home "looks very unimpressive and it lacks a visual strikeness"; asked for it to be impressive and appealing. The 9 Nov page (a 20px "Today at {company}" line, the prompt box, a three-row list) was correct but flat. The rethink keeps its content and the de-slop rules (no greeting, no sparkle hero, nothing decorative) and gets its strike from three things already in the system. Markup in the empty branch of `components/neo/page/chat.tsx`; styles "Neo home, the morning brief" (`nh-*`) at the end of `styles/neo-workspace.css`.
- **Headline from the books, in Neo's reading face** (Source Serif 4 at the display role): "Three things need you at Tillwave today." and a second line naming what comes first with its deadline ("₹7.6L of Q2 ITC at risk comes first. GSTR-3B is due in 7 days."). With nothing waiting it says so. Above it: the demo date as an overline and the overnight line (`useCompanyBrief().overnight`).
- **Prompt box** next, lifted (elevation 2), with the three starter requests as chips under it.
- **Needs you:** up to three cards from `todayFor(company)`. Each card: a status word with its dot (Act now / Worth a look / When you can), the leading figure of the item pulled out at display size (`splitFigure`: "₹7.6L", "3", "1"), the rest of the sentence, the evidence line, and "Ask Neo". The first card, the one that comes first, is on ink (`--pi-ink` ground, `--pi-page` text; it flips to a light card in dark mode). The whole card sends the item's request.
- **Due next:** `COMPLIANCE_CALENDAR` as a rule with a node per return: day figure, month, name, "in N days"; a return within 7 days is in warning.
- Company knowledge stays as the last block. Width 1008px, left-aligned; brand tint wash from the top left.
- Blue is still only on actions; red and amber only on status dots and the near deadline.
- Checked at 1440 light and dark, 1280 scrolled, 390. Typecheck, type and foundations checks pass. Not checked: a company with nothing waiting, or with four items (only three cards are drawn; the headline counts all). The old `neo-home-*` styles are still in the file, unused by the home. Pre-change copies in the session scratchpad: `chat-pre-home.tsx`, `neo-workspace-pre-home.css`.

## Neo home, second pass: between plain and fancy (10 Nov 2026, latest; supersedes "Neo home as the morning brief")

User on the morning-brief version: "Looks too fancy… not very simple, at the same time not too very fancy… Not something like this", and to keep it relevant to the use case. Removed: the Source Serif display headline, the ink (dark) lead card, the brand-tint wash, the timeline rule with nodes, card lift on hover. Kept: the structure and the figures.
- **Head:** date and overnight line (caption), h1 "Today at {company}" in the UI face (24/600), then one lead-size sentence: "**3 things need you.** ₹7.6L of Q2 ITC at risk comes first; GSTR-3B is due in 7 days."
- **Prompt box**, then the three starter chips.
- **Needs you:** three white cards (hairline, elevation 1): status word with dot, the figure at the figure role (28/600), the rest of the sentence, evidence, "Ask Neo". All three look the same; urgency is the dot and the word.
- **Due next:** one framed strip, five cells split by hairlines (day figure 20/600, return, "in N days"; within 7 days in warning), like the dashboard's deadline strip.
- Company knowledge last. Width 960px, white page.
- Do not bring back a serif or display-size headline, a dark card or gradient wash on this page; do not strip it back to a plain list either. Scratchpad copies: `chat-pre-home.tsx` / `neo-workspace-pre-home.css` (the 9 Nov version).

## Skills and Agents cards in layers; Neo artifacts redesigned (11 Nov 2026; supersedes "back to plain cards" for the card anatomy and the canvas notes for records)

User: the Skills and Agents cards were "off-putting because of how the cards are structured" and asked to rethink the layers; and the artifact panels in Neo's chat looked "very sloppy and AI generated", for every artifact, not one screen. Worked with the ui-designer and kill-ai-slop skills (existing system, tokens only). Pre-change copies: session scratchpad `pre-artifacts/`.
- **Card anatomy, three layers** (`lc-*`, end of `styles/neo-workspace.css`): identity (name 16/600 and one sentence), facts (agents only: "Acts when" as a labelled row under a hairline), and a **footer band** on `--pi-head-bg` with what is waiting in this company's books (dot, bold figure, text; else the slash command in mono, or "Nothing to handle today") and the **one action** as a brand text button with an arrow ("Run", "Set up" / "Manage"). The whole card opens its detail (the title's `::after` covers the card; the footer action sits above it), so a card has one button, not two. Hover is a stronger border and elevation 1, no lift.
- **Skills** (`components/neo/page/skills.tsx`): under "All" the cards are grouped under family headings (Enter · Reconcile · Chase · Analyse, with counts); the per-card family tag is gone. A filtered family shows no heading. **Agents** (`components/agents/catalogue.tsx`): On / Off is a dot and a word beside the name, not a chip.
- **Artifact panel shell** (`components/neo/common/canvas.tsx`): 64px header with a bare glyph (no boxed tile), the name in the title role, state as a status dot ("Waiting for you" in ink, not action blue) and the reference. A record sits on the same white page at a 720px measure (`neo-canvas--record`), in one hairline frame; card heads inside it are text over a hairline, not filled bars; rows step up from caption to small with 16/12 padding (generic rules, so they cover voucher, list, change set, diff, dry run and collection cards). The thread's document tile also lost its boxed icon.
- **Batch settings** (`batch-card.tsx`, `neo-set-*`): one row per setting, label left, value in medium ink; the row is the control (hover wash and a pencil), so no dotted underlines. A line above says where the values came from ("6 from your instruction, 1 chosen by Neo"); only the exception carries the AI mark; if Neo chose every row the line says so and no row is marked. Opened as a document, the card's head shows the count instead of repeating the panel title.
- **Source tags** (`source-tag.tsx`) are quiet words, not tinted chips; Neo's own choice keeps the AI mark.
- Checked on screen at 1440 light: Skills, Agents, and the batch flow's three artifacts (settings, register, drafts). Typecheck, type and foundations checks pass. Not checked: voucher, change-set, diff, dry-run and collection artifacts (they take the generic rules only), the docked-panel canvas, phone widths. The old `lib-card*` styles remain for the drawer buttons.

## Top bar grouping; no Inbox overflow menu (11 Nov 2026)

User asked to remove the ⋯ beside Upload documents and whether the top bar lacked hierarchy. Measured: three heights in one row (32 Jump/switcher/Neo/avatar, 36 Sync/bell) and the divider split the organisation switcher from Sync, although Sync is company-scoped (`companyAction`).
- Inbox `PageTopBar` has no `overflowActions`; "How Inbox works" (the welcome dialog's only door) is gone with it. `welcomeOpen` state stays, unused.
- Top bar order: breadcrumb · Jump to · [organisation + Sync] | Neo · bell · profile. `companyAction` now renders right after the switcher, the rule after it.
- Every top-bar control is `h-control` (32): Sync dropped from h-9 (its status dot moved to `top-[5px]`), `iconButton` no longer grows to 36 at sm.
- Organisation switcher is bordered chrome like Jump to and Sync (`border-pi-line-2`, white, `shadow-contact`, hover `pi-fill`), not a grey `pi-fill` block: the grey quiet field is the page filter's look, and as the widest control it was the heaviest thing in the bar. Its initials tile is `pi-fill-2` (echoes the avatar) inset 4px (`pl-1`).

## Tab transitions after Mercury (11 Nov 2026; supersedes the 5 Nov sliding underline and crossfade)

User asked for the tab transitions of Mercury's demo (Books › Manual Journal Entries). Measured there: the tab underline is an inset 2px box-shadow that swaps instantly (no slide, no fade); hovering an inactive tab previews a 2px grey rule; a tab change shows pulsing skeleton rows while data loads, fades them out (700ms linear), then each new row runs `fadeInFromBottom` (250ms ease-out, 16px, delay index × 15ms + 200ms, fill both), none under reduced motion.
- **Underline:** first made to jump like Mercury's, then given its glide back when the user asked for seamless. All underline tabs (`[role=tab].border-b-2`) drop their colour transition; an inactive one shows a `--pi-line-strong` rule on hover. Applies app-wide.
- **Rows:** the Inbox `<TableBody>` is keyed by `tab` with `.tab-rows-enter`; each row carries `--row-i` (capped at 20). CSS "Tab transitions" at the end of `globals.css`: 250ms ease-out, 16px, 15ms stagger, fill **backwards** (no lingering transform on rows with pinned cells), off under reduced motion.
- **Skeleton, then smoothed (same day, user: "jittery and abrupt… keep it very seamless"):** no separate skeleton body any more. The real rows mount at once in a body keyed by `tab` with `.tab-rows.is-loading` (`tabLoading`, 320ms, skipped under reduced motion): each cell's content is hidden and a `td::after` bar pulses in its place (checkbox cell a 16px square, `data-col="Amount"` right-aligned, Actions none). When the class comes off each cell crossfades in place: bar out over 200ms, content in over 360ms and up 4px (480ms), ease-out-expo, 18ms per row capped at row 12. Same rows throughout, so no height jump, blank frame or pager move. The underline glides again (`tab-indicator` transition restored).
- The Inbox tab switch no longer calls `swapView` (the crossfade would run over the rise). `register.tsx` and `bill-register.tsx` still use it; those modules are outside this prototype.

## Organisation switcher hierarchy and descriptions (11 Nov 2026)

User: the switcher had "no visual distinction and proper hierarchy", and creating an organisation couldn't take the description every organisation shows.
- **Sheet** (`organization-switcher.tsx`, CSS "Switcher hierarchy" in `system.css`): title "Organisations" + close (the scope sentence is `sr-only`); the current organisation is the one card (`.org-current`: 40px brand avatar, "✓ You're in", name 14/600, description in full or "Add a description", edit pencil, then GST / ERP facts under a rule); then the search; then "Switch to" with a count and ruled rows of name / description / GSTIN · ERP (three lines, nothing truncated mid-number). Create organisation stays an outline button in the foot.
- **Description:** `Company.description` (store.ts) wins over `profile.industry` in `toUserCompany`. The create/edit dialog (now "Edit organisation", "Save changes") has an optional Description field (≤120, schema + hook + `OrganisationModalCompany.industry`); `createCompany(name, description)` and `renameCompany(id, name, description)` take it, threaded through the top bar, sidebar layout and workspace.

## Upload dialog, livelier (11 Nov 2026)

User: remove the "Clear, straight scans…" line and make the dialog less monotonous.
- The scans / 12-pages line is gone (its 12-page limit is no longer stated anywhere in the dialog).
- `FileDropZone` takes `prominent`: Browse files becomes the solid primary with an upload glyph. Only the Inbox upload passes it; the other drop zones keep the outlined Browse because their dialogs carry a footer primary.
- "Or send in" is an "or send them in" rule over one flat `pi-head-bg` panel (`.channelList`, a `<dl>`): two rows split by a hairline, each a faint icon + caption label over the address or number in mono ink, with the action on the right ("Copy" with the copy/tick swap, or "Set up"; WhatsApp shows "● Connected" as plain text when registered). No borders, hover or icon tiles: the user said the earlier bordered hover cards looked clickable when they aren't. Label sits above value because a label column cut the address short at 480px.

## Customise fields with a left rail (11 Nov 2026; supersedes the 27 Oct "rows that open")

A chip-palette version (2×2 group cards, every field a toggle chip) was built the same day and rejected as "too experimental and not intuitive"; the user asked for a left bar with the sections as nav items.
- `renderFcDialog` in both engines (`public/{ap,ar}/index.html`, sheets rebuilt): body = a 208px rail (`.fcd__rail`, `role=tablist`, ↑↓ Home End move) + pane. Rail item (`.fcn`): group name, count beneath ("5 of 5" / "Hidden"); selected = white with a 2px brand edge, hidden = body ink. Pane: title + "N of M fields shown in Additional details" (or "Hidden from the form…"), a labelled "Show on form" switch, one column of ticks split by hairlines with the rule note under its field, then Select all / Clear (`data-fc-all`). Hidden group: ticks disabled at 50%.
- Foot: Reset to default, live "20 of 28 fields on the form" (`#fc-total`), Cancel, Save (disabled until the draft differs; blocked by `fcConflicts`).
- CSS "Customise fields with a left rail" in `styles/dialog-workspace.css`: 760px, body 504px fixed (every 8-field group fits), rail goes horizontal under 640px. Selectors carry `.refined-native-dialog` where they must outrank the older width/padding rules. `fcSummary` stays in the engines, unused.

## Neo Skills / Agents / collection sources polish (11 Nov 2026)

User called the Skills page "pathetic" and the collection-setup source tiles asymmetric ("too much information in one card, the rest empty"). Changes:
- **Skills** (`components/neo/page/skills.tsx`, CSS "Skills page" block at the end of `styles/neo-workspace.css`, classes `sk-*`): real page header (title, lede, "N of 9 have work waiting"), underline family tabs, one even grid (3 x 3 under All, sorted by family) instead of per-family groups with dead third columns. Card previews (`SkillVignette`) were tried and removed the same day (user: too fancy); the vignette stays only in the detail sheet.
- **Agents** (`components/agents/catalogue.tsx`): same header and `sk-*` card rhythm; description held at 3 lines, "Acts when" at 2–3, footers aligned.
- **Collection setup, step 1** (`components/agents/collection-setup.tsx`, CSS "Collection sources as one list"): forwarding card + three tiles replaced by one list of equal rows (icon, name, one detail line, state/action right). A connected Gmail/Drive adds one indented "Read from label/folder" line under its own row. Old `.cs-forward` / `.cs-tile*` rules are now unused.

### Second pass (11 Nov 2026)
- **One card anatomy for Skills and Agents** (`sk-card`): name + meta (`/command` or On/Off), sentence held at 2 lines (3 on Agents via `sk-grid--long`), a fact under a hairline ("Use when" from `skill.when` / "Acts when"), footer band held at 2 lines. Agents header gets a rule (`sk-head--ruled`) to match the Skills tab line.
- **Setup flow** (`collection-setup.tsx`): scan and turn-on panels are a fixed 420px pair; the board's tally is a fixed strip and only its list scrolls, with an empty state before the first row (fixes the board growing as documents land). Scan and live rows share `DocRow` (file · amount, reason, sender · source); live rows look up the dry-run row so Gmail "attachment X.pdf" names and missing amounts match the scan. Turn-on no longer logs a "Reading …" line per document; it has the same meter as scan. Footer navigation is Cancel / Back / primary on every step (Rules had "Scan again" and no Back); Back during a scan stops it. Disconnect is an outline button like Connect. Tally lost its stray ink top rule.
- **Overview** (`agent-overview.tsx`): sources and "How this agent works" stacked full width (facts as a 4-up strip, View activity in its header) instead of a short card beside a tall one; last run reads "11 Nov, 9:43 pm · finished, some documents held for you" instead of a raw timestamp and "partial"; Open Inbox is an outline button like its neighbours.

### Artifact row hover (11 Nov 2026)
User found the batch-settings hover (a rounded tint inside the value cell only) "odd and sloppy". Rule for every ruled list in a Neo chat artifact: the row is the control, so hover is the whole row, a flat wash border to border between hairlines, no radius; label lifts to ink; pencil fades in at the row end; focus ring is inset on the row. Implemented on `.neo-set-row` (`components/neo/common/batch-card.tsx`, CSS block "Rows in chat artifacts" in `styles/neo-workspace.css`): the value button's `::after` covers the row, the row styles via `:has(button:hover)`, the AI mark sits above the overlay so its tooltip still works. Rounded hovers stay for standalone buttons only.

### Neo home simplified (11 Nov 2026)
User: the home "looks very bloated". `components/neo/page/chat.tsx` (empty state) + CSS block "Neo home, simplified" in `styles/neo-workspace.css`. One 760px column (the chat width): date, "Today at <company>", one sentence ("3 things need you before GSTR-3B on 20 Oct."), the prompt box (raised), three starters, "Needs you" as one white strip of three figure cells split by hairlines (cell washes flat on hover, a brand arrow appears top-right; tone is the dot plus sr-only text; the detail line moved to the cell's title tooltip), and "Due next" as four quiet columns under a 2px rule, the next one in ink. Removed: overnight meta line, tone kickers, per-card detail and "Ask Neo" links, the fifth deadline, and the Company knowledge banner (`KnowledgeSummary` is no longer rendered on home; the page is in Neo's nav).


## FinDesk brand (11 Nov 2026)

User picked **FinDesk + Dex** from naming rounds (Desi names and story names rejected; asked for something "in the lines of FinOps"), then asked for proper branding, not a find-and-replace.
- **Idea:** both marks are a letter standing over the same desk rule. F = FinDesk (the desk), D = Dex (the colleague at it). Straight strokes and one arc on the 24 grid, round caps, so they hold at 16px. Glyphs: `FinDeskGlyph`, `DexGlyph` (+ `FINDESK_PATH`, `DEX_PATH`, `DESK_RULE`) in `components/icons/index.tsx`; `NeoStar` now aliases `DexGlyph`, so every old Neo icon slot draws the D. The AI provenance spark (`AiMark`) is unchanged and stays separate from Dex's mark.
- **Components** (`components/brand/index.tsx`): `FinDeskLogo` (brand-navy `bg-primary` tile + white F, then the `.brand-wordmark` in the UI face, semibold, `--tracking-tight`; `collapsed` shows the tile only) used in the sidebar header; `DexMark` (same tile with the D, optional live ring), which `components/neo/common/neo-mark.tsx` re-exports as `NeoMark`, so the top-bar button, panel, floater, offers and presence all show Dex.
- **Copy:** `\bNeo\b` → Dex (~490), "AI Accountant" → FinDesk (36), email domains `aiaccountant.app|in|com` → `findesk.app` (forwarding/routing addresses, profile email). Repo refs like `aiaccountant-app` and the id `org-aiaccountant` kept. "Thanks. This goes to the FinDesk team." The AP/AR engines' "existed in FinDesk" string; both sheets rebuilt.
- **Page:** tab title "FinDesk" (`pages/_app.tsx` Head), favicon `public/favicon.svg` (navy tile, white F). The old `public/images/ai-accountant-mark.png` and `favicon.png` are unused.
- **Guide:** `docs/brand/findesk-brand.html` (marks on light/dark, lockup, clear space, sizes, colour roles from existing tokens, type, name do/don'ts, Dex's voice, product line "Dex prepares. You sign off.").
- Backup of the tree before the rebrand: `inbox-pre-findesk.tgz` in the 11 Nov session scratchpad.

### FinDesk brand, second pass: the T-account (11 Nov 2026, supersedes the marks above)
User found the letter-over-desk-rule marks on a navy tile "very generic" and asked for something thoughtful, monochrome. Three directions were rendered (`docs/brand/findesk-directions.html`: T-account, ledger page, tickmark); the user chose **the T-account**.
- **Idea:** the T-account (debits left, credits right) is how every accountant learns double entry, and a desk in profile is the same T. FinDesk = the T with one credit entry (reads as an F); Dex = the same T with the balancing debit entry. Side by side they balance, Dr = Cr.
- **Glyphs** (`components/icons/index.tsx`): `FINDESK_PATH` "M3 5.5h18M10 5.5V20M10 12h6.5", `DEX_PATH` "M3 5.5h18M14 5.5V20M7.5 12H14", square caps and miter joins (ruled lines, not icon strokes); `DESK_RULE` is gone. `NeoStar` still aliases `DexGlyph`.
- **Monochrome:** marks take currentColor only. `FinDeskLogo` is bare (no tile) beside the wordmark; `DexMark` is the D-glyph on an ink tile (`bg-pi-ink text-background`, so it inverts in dark mode). Dex's mark in chat turns is ink (`NeoGlyph` in thread.tsx), not brand blue. Favicon: paper F on an ink tile. Interface blues stay in the interface, never in the marks.
- Guide rewritten for it: `docs/brand/findesk-brand.html`.

### FinDesk brand, third pass: the FD monogram (11 Nov 2026, supersedes the T-account)
User: "Just come up with a monogram logo. Those don't have a separate logo altogether." Read as one monogram for both names. **FD**: the F's stem and middle arm, its top arm running into the D's bowl, bowl open at the foot (a closed bowl read as "Đ"; three variants rendered, this one kept). `FD_PATH` "M4.75 20V4h6.5a8 8 0 0 1 0 16M4.75 12h5" in `components/icons/index.tsx`; `FinDeskGlyph`, `DexGlyph` and `NeoStar` are the same mark. Still monochrome: bare beside the "FinDesk" wordmark in the sidebar, on an ink tile for Dex's presence (`DexMark`), ink in chat turns, paper-on-ink favicon. Guide updated; `docs/brand/findesk-directions.html` keeps the earlier explorations.

## Document collection screen rebuilt as one page (11 Nov 2026)
User on the Setup tab: "pathetic … connector and disconnect … nothing is properly structured". Diagnosis was structural: three tabs repeating each other (sources on Overview, twice on Setup; rules twice), actions scattered (Run now on two tabs, Overview's own row, a floating "Edit sources and rules"), status in a 12px pill, raw `toLocaleString()` timestamps, Disconnect as plain text beside a plain-text status, coloured provider icons, cards nested in a card.
- `components/agents/index.tsx` is now one page (no Overview/Setup/Activity tabs; `?tab=` is ignored): back link; header with title, a status line (dot · Watching/Paused/Needs attention/Running · cadence · last check) and Edit setup / Pause–Resume / Run now (Stop while busy); **Last run** as the four-bucket tally (same buckets as the setup's scan and first collection) with Open Inbox; **Sources** as the setup's `.cs-src` rows (neutral icons, copyable forwarding address, last check, Connected/Disconnected state, Disconnect/Reconnect button in fixed columns); **Rules** as a four-up definition strip (+ allow/block/note strip when set); **History** as a table (when, started by, outcome counts with pips, document links, status, Retry on failed/stopped); one footer line. Not set up: header + Set up, and Connect / Scan / Turn on as three quiet steps; a saved draft shows its setup card. Editing renders the four-step `CollectionSetup` in its framed panel.
- Editing starts from the real source state: a source disconnected on the page starts the setup as not connected (`setDraftChannel` … "skipped").
- `agent-overview.tsx` deleted. CSS block "Document collection screen, one page" (`ag-*`) at the end of `styles/neo-workspace.css`.
- Not changed: the Dex chat's collection setup card (`collection-card.tsx`) and the agents list card.

## Removed: run strip and Company knowledge; Dex's working mark (12 Nov 2026)
- **Run strip removed** (the "Entering a batch of bills · Pause · View chat" bar at the foot of every screen): `components/neo/presence.tsx` deleted and its mount in `sidebar-layout` removed. Pause/stop stay in the chat composer and the docked panel.
- **Company knowledge removed:** the page (`components/neo/page/knowledge.tsx`), its store (`hooks/pages/neo/use-knowledge.ts`), the Dex nav item, the `knowledge` NeoPageId and the workspace route/crumb are gone. `?page=knowledge` now falls back like any unknown page.
- **Dex at work** (`NeoGlyph` in `components/neo/common/thread.tsx`, CSS "Dex at work" in `neo-workspace.css`): user didn't want the FD logo as the thinking animation. Three ledger lines (100% / 62% / 84%) write left to right in turn (scaleX, 160ms apart, 1.8s loop, then fade and the next entry begins), in ink; still at rest in the action row and under reduced motion. The FD monogram stays the brand mark only.
- Backups of the deleted files are in the 11 Nov session scratchpad `backup/`.

### FinDesk brand, fourth pass: tight grotesk FD (12 Nov 2026, supersedes the stroked FD monogram)
User asked for "better branding and better logo" and was offered a rename (Finward / Fintray / Finclose); kept **FinDesk + Dex**. Three drawn marks (D with an F counter, slab F + half-disc, lowercase fd ligature) were rejected as "fancy": "simple monogram logo options that look aesthetically impressive". Four plain-letter options were rendered (`docs/brand/findesk-directions-2.html`: tight grotesk, serif, bold + light, roundel); the user chose **Tight grotesk**.
- **Mark:** F and D in Schibsted Grotesk ExtraBold at -0.06em, outlined to one filled path on the 24 grid (`FD_PATH` in `components/icons/index.tsx`; `FinDeskGlyph` = `DexGlyph` = `NeoStar`, fill currentColor, no stroke). No font is loaded; the paths came from fontTools + uharfbuzz on the Google Fonts variable TTF.
- **Wordmark:** "FinDesk" in Schibsted Grotesk Bold at -0.03em, outlined (`FinDeskWordmark` in `components/brand/index.tsx`, viewBox `0 0 466.04 100`); `.brand-wordmark` in `styles/neo-workspace.css` now only sets its 14px height.
- **Lockup:** `FinDeskLogo` = 32px monogram box + 14px wordmark, gap 8; the collapsed rail keeps the monogram. `DexMark` and the favicon are unchanged in structure (monogram on the ink tile; paper on ink).
- Still monochrome; Schibsted Grotesk is for the logo only, the UI stays in its own face. Guide rewritten: `docs/brand/findesk-brand.html`.
- Not checked: trademark or domain availability for FinDesk; dark mode render of the lockup.

### Dex's own icon (12 Nov 2026)
User: "Come up with a different icon for Dex. Don't reuse the logo there." `DexGlyph` (= `NeoStar`) is now three ledger lines, the last one stopping at a cursor dot (`DEX_PATH` + a dot, stroked like the icon set). It is the still frame of the `.dex-think` working animation. `DexMark` draws it on the ink tile (stroke 2.4). The FD monogram is the product's mark only (`FinDeskGlyph`, sidebar, favicon). Brand guide updated.

## Sync: gate, named rejections, fixes (12 Nov 2026)

User shared their case study "Turning 'Sync Failed' into 'Sorted'" (sandeepbalaji.in/#case/tally-sync) and asked for the same sync features here. Its three layers, mapped onto the existing ERP sync flow (the prototype says "ERP", not "Tally"):
- **Root causes** (`config/pages/inbox/sync-issues.ts`, types at the end of `types/pages/inbox/sync.ts`): `ledger`, `party`, `gstin`, `period` are found at the gate; `voucherNo` and `gstHead` only ERP can find. Each has a title in ERP's words, a one-sentence cause with the voucher's own ledger / party / number, and one fix: `auto` (one click here: create the master with the run, use the next number) or `open` (edit the voucher).
- **Verdicts are mocked** (`utils/pages/inbox/sync-checks.ts`): `gateIssue` / `erpRejection` are fixed functions of the item id (`bucket`, tuned so Tillwave's 17 approved bills give 4 holds under 3 reasons and 2 ERP rejections). DEV notes mark where the validation endpoint and job reasons go. `SYNC_OUTCOME_CYCLE` is no longer used.
- **Hook** (`hooks/pages/inbox/use-tally-sync.ts`): `rejected` (id → code, until a later run carries it), `fixedIds`, `issueOf(item)`, `gate` (total / ready / held / failedEarlier / groups, over the ticked modules), `fixIssues(ids)`, `start({ includeHeld })`, `fixNow`, `status` (clear / review / failed / running), `waitingCount`, `lastSynced`. `failedSyncIds` is derived from `rejected`. `openConfirm` always opens.
- **Layer 1, the gate** (`sync/sync-confirm-modal.tsx`, rewritten): "N vouchers to sync · X ready · Y held back (Z rejected earlier)", module tick-chips (only when more than one module has work), holds grouped by reason with per-voucher cause and fix, a group fix for `auto` reasons, "N documents still in review →" (Inbox › Needs review), last-synced stamp. Buttons: "Sync X ready", and "Sync all N anyway" (the gate is optional, as the case study learned). Nothing waiting: "Books match ERP".
- **Layer 2, what ERP rejected** (`sync/sync-result-modal.tsx`): the result card lists rejections by reason with voucher numbers; "Fix now" returns to the gate, "Show in the list" narrows the list. Rejected vouchers wait in the gate under ERP's reason.
- **On the voucher:** `SyncCloud` has `failed` and `held` states with the reason (`cloudOf` in workspace.tsx; Inbox rows, review header, record panel). `RecordPanel` takes `syncIssue` and draws one line above the record with the fix ("Create ledger", or "Edit voucher"). Saving an edit on a held voucher clears its hold (`afterPostedEdit`).
- **Sync button** (`sync/sync-chrome-button.tsx`): the dot is the connector's three states (green clear, amber held, red rejected) and a count of vouchers waiting.
- **Layer 3** is the existing review queue (Needs you reasons and the review form); the gate links to it.
- Not built: the desktop connector widget (a separate desktop app in the case study), the Sync management page, register "Sync failed" pills carrying the reason (registers are closed in this copy). Known: holds are per voucher, so one Movewell bill can say "party not found" while other Movewell bills sync.
- Verified headless at 1440 (scratch Playwright, system Chrome): gate → group fix → run → partial result with 2 named rejections → Fix now → gate with "rejected earlier"; record-page fix line clears. `tsc` and `npm run type:check` pass. Pre-change copies: session scratchpad `backup-sync/`.

### Sync gate dialog, redesigned (12 Nov 2026, supersedes the gate's first layout)
User on the first gate: "pathetic … no proper visual hierarchy, no proper definitions, no proper distinctions". `sync/sync-confirm-modal.tsx` is now 640px (`!max-w-dialog-md`; the base Dialog's `max-w-dialog-sm` comes later in the stylesheet, so md needs `!`) with three defined zones:
- **Tally band** (ruled, `bg-pi-head-bg`): Ready to sync at display size with "of N vouchers · ₹value", then Held back and Rejected at h2, each with its state dot; one segmented bar (green / amber / red) draws the split; module tick-chips sit under it when more than one module has work.
- **Needs a fix**: heading with count and rupee value, then one framed list. A reason row has its own glyph on a tinted tile (amber held, red rejected; `ISSUE_ICON`), count · value, chevron and the whole-reason fix (secondary). Opened, vouchers sit on the sunken ground: number in mono, party, cause, amount, fix button in a fixed column.
- **Review queue**: one dashed row, "N documents still in review · Open queue".
- Footer: "Sync all N anyway" (ghost, whenever anything is held), Cancel, "Sync N vouchers"; with nothing ready the primary is disabled ("Nothing ready to sync").
- Holds carry `amount`; the gate carries `readyAmount` / `heldAmount`. This dialog deliberately departs from "One dialog pattern" (no containers): status dialogs get a summary band and one framed list. First version kept in the session scratchpad (`backup-sync/sync-confirm-modal.v1.tsx`).

### Sync gate dialog at scale (12 Nov 2026)
User: "What if there are more items? … The dialog box should not grow vertically … Don't just come up with the happy flow things." Rules now built into `sync/sync-confirm-modal.tsx`:
- **One fixed size:** 640 × 720 (capped at `100dvh - 48px`) in every gate state. Header, tally, review row and footer are pinned; only the reasons list scrolls, inside its frame. The all-clear keeps its natural height. Below 720px of viewport height the fixed zones tighten (`[@media(max-height:720px)]`) so the list keeps room.
- **One reason open at a time**; its header sticks to the top of the frame while its vouchers scroll, so the reason and its bulk fix stay in reach.
- **Five vouchers per reason, largest first**, then "Show N more". Any reason with more than five, and any reason whose fix is on the voucher, offers "Work these in the Inbox" / "Open in list": the dialog closes and the Inbox (Approved tab) narrows to those vouchers under a chip named after the reason (`sync.reviewHolds(ids, label)`, `reviewIds`, `reviewLabel` in the hook; the chip clears it).
- **Search** (voucher no. or party) appears from 9 holds; it opens every reason with a match, shows "6 of 13 vouchers", and scopes the bulk fix to the matches.
- **Edges with their own words:** nothing ticked, nothing ready (primary disabled, "Sync all N anyway" still offered), search with no match, every hold cleared ("Nothing held back" in the same frame, so the dialog does not jump), ERP not connected (note in the tally, "Queue N vouchers").
- **Fixed-width text:** counts use Indian grouping; rupees shorten to "₹1.24 Cr" from one crore; bar segments keep an 8px minimum; voucher no., party, cause and reason truncate with the full text on hover.
- **Testing long lists:** `?syncStress=1` on the URL puts nearly every approved voucher under a reason (prototype-only branch in `bucket`, `utils/pages/inbox/sync-checks.ts`).
- Verified headless (system Chrome, 1440×900 and 1280×640): normal, stress, show more + scroll (sticky header), search, no match, short screen, all fixed. Not exercised: offline state (connection is a constant), more than 17 vouchers, crore-sized totals.

## Inbox case study (12 Nov 2026)

`case-study-inbox/index.html` is a standalone page (own `fonts/` and `img/`, no build step; open the file directly). Structure: three acts over Problems, Solutions, Outcomes and Outputs. Figures are real counts queried on 12 Nov 2026 from the company Supabase mirror (demo calls, upload events, daily bill file status, Jira mirror, sync events); the "Sources and method" table at the end lists each source and its limits. Customer names are removed; ticket titles are quoted as written. Screens are 2x captures of this prototype at 1440x900 (Playwright, system Chrome); re-capture after UI changes. Callout pins on the review screenshot are positioned in percent and need rechecking if that image is replaced. The post-launch delete-share comparison (19.1% to 13.7%) is flagged on the page as an early signal, not a result.

## Experience audit fixes (26 Nov 2026)

Backup before this pass: `../findesk-inbox-backup-2026-11-26.tgz` (no git here).

- **One clock.** `utils/demo-clock.ts` owns `DEMO_TODAY` (13 Oct 2026; `ai-calculations` re-exports it) and `demoNow()` = the demo day at the real time of day, never before noon. Inbox arrivals, uploads, "3h ago", new voucher dates (store `todayIso` fallback) and the AP/AR sheets' `today()` (via `window.AIA_DEMO_TODAY`, set in `_app.tsx`) all read it. Before, the Inbox said 26 Nov / "44d ago" beside Dex's 13 Oct.
- **Rows say why they wait.** The Document cell's second line is the first review reason (`rowReasons` in workspace = open compliance checks merged into `reviewReasons`, most serious first, `+N` for more, details in the tooltip). Rows with no reason keep the file name. Unsorted, waiting work sorts by reason weight (`TONE_RANK`).
- **Triage strip** on Needs review: four groups by weight (`TRIAGE_LABEL`: Ready to approve, Can't approve yet, Needs a decision, Worth a check) that filter the table (`reasonFilter`, cleared by tab change and Reset filters). Ready to approve offers "Select all N" for the bulk bar.
- **"N to resolve"** beside Approve & Next in the review header: a popover, "Before you approve", listing the open reasons. Approve stays enabled.
- **Collisions.** AP/AR sheet toasts sit bottom-left over the document (`system.css`), above the Ask Dex pill, which now starts bottom-left too (`floater.tsx`, storage key `aia.neo.floaterPos.v2`, left-anchored). The table always drops low-priority columns (`fitColumns` + `DOCKED_PRIORITY`) unless the user dragged widths, so the pinned Actions column never covers Received/Status. With Dex docked the top bar folds Jump to to its icon and the trail to the current page, and "N hidden" / "By what they need" are hidden (`neo-workspace.css`).
- **Quieter rows.** Cell carets hidden at rest (CELL_TRIGGER, editable-cell). The ✧ on Voucher type only below `AI_MARK_BELOW` (0.8) confidence. Columns button is neutral with "N hidden". Pager hidden when everything fits on one page. Waiting work 2+ days old reads "Waiting 2d" in warning ink.
- **Small things.** Bell badge 16px brand, "9+". Dex panel empty state in the UI face ("Ask about this screen"). Source pane title = invoice no. in sentence case. Form section titles on the title rung (16/600, `bill-refinement.css`). Upload cap 25 MB. AP toast "Bill read. 1 line coded · 2 new masters to add before approving". Dex suggestion singular fixed.
- **Motion.** Tab-row stagger on tokens (`--stagger` 40ms, capped at 6 rows, `--ease-enter`). Row ⇄ review morph: the invoice no. travels between row and source header (`utils/morph-view.ts` `morphNavigate`, `data-morph="<id>"` on both ends, `.vt-morph`). Approve & Next slides old left / new right (`advanceNavigate`, `.vt-advance`). `pin-shade-in` renamed `pi-fade-in`, the one global fade primitive.
- **Not done:** linking a compliance issue to its line on the document and in the items table; the AP items table's Ledger truncation; making the 72% fit-width preview readable (needs a wider default split); a page title (the tabs name the page by design); dark-mode audit; module-scoped duplicate keyframes (CSS modules scope them).

## Dex Agents as desk cards, Skills as step cards (26 Nov 2026; supersedes the corner cards and the tape / time-card pass of the same day)

User shared Kognitos' AI-employees grid (role card + an ID badge hanging off its top edge on a lanyard) and asked for something as striking, original and suited to FinDesk, with sharp copy. A first pass (adding-machine tape for skills, punch-clock time card for agents) was rejected as "pathetic … very funky … outdated": boxed chips, bordered cards, mono paper props. Second pass keeps the reference's concept and makes it professional. Components `components/neo/page/desk-card.tsx` (`DeskCard`, `Badge`, `useSwing`), copy `config/pages/neo/desk-copy.ts`, styles "Desk cards, second pass" (`dk-*`, `bd-*`) at the end of `neo-workspace.css`.
- **Card (revised same day):** two per row (one below 1100px), white (`pi-surface-panel`) on the card rung: hairline `pi-line` + `shadow-contact`, lifting to `line-strong` + elevation 1 on hover; `overflow: hidden`, min-height 288. User: the credential must sit inside its card, not break out of it. Type steps h1 page title → h3 card title → body line → small status → caption meta; overline faint. Overline (family / group) with a tone dot, title on the h2 rung (balanced wrap, stretched: opens the How it works sheet or the agent page), one sharp line (`SKILL_COPY` / `AGENT_COPY`, written for CAs and finance teams), a status line (figure + what waits, or quiet "Nothing waiting at {company}" / the reason it can't run), then plain meta separated by · (`/slash · 4 steps · You approve`; `Off · Overdue · Asks first`) and the action ("Run on these" / "Run", "Put on shift" / "Manage").
- **Seal (Agents only), third pass (26 Nov 2026; replaces the lanyard credential, which the user called "pathetic" again in its ink edition).** No hanging object any more. The card's 136px right column holds `Seal` (desk-card.tsx): a 128px engraved guilloché rosette, the security printing of cheques and stamp paper. Three woven hairline bands (0.5px), each 4–6 phase-turned waves r = R + A·cos(nθ), lobe counts hashed from the agent id so no two match, around a white core with the group glyph, two hairline rings, and the mono serial `DX-00n` under it. Off: the group hue printed faint (`color-mix` 40% with line-strong); On: full hue, glyph in hue, outer band turns slowly and inner band counter-turns. Hover turns the bands half a lobe against each other (a lathe). Lines draw in on load (`pathLength` 1 + dashoffset, staggered). Styles "Agent seal" (`sl-*`); the `bd-*` rules and `useSwing` are gone.
  - **Seal content (same day; user: the icon and serial "don't make sense", wanted context and thought).** Read like a banknote rosette: the **centre is the value**, today's figure from `agentNow` and a two-word unit (`AGENT_COPY.unit`: "1 to chase", "20 Oct 3B due", "0 overdue"; "0" faint when nothing); the **ring is the mandate in microprint** (`AGENT_COPY.ring`): what wakes it on the top arc, the rule it keeps upright on the bottom arc ("Wakes when a bill is short" / "Asks you before it writes"), pips at 3 and 9 o'clock. Two woven bands now (the inner band made room for the value). The group icon and `DX-00n` serial are gone, and the card meta is just On shift / Off (the ring carries when and limit). The seal is no longer `aria-hidden`; an sr-only caption reads the value and both rules.
  - **Clearance and foot (same day; user: seal text overlapped the rings, actions "placed off").** Seal geometry on the 128 grid: outer ring 63.5, bottom microprint baseline 60.5 (glyphs inward), top baseline 54.5 (glyphs outward), inner ring 51.5, outer band 41.5–48.5, middle band 34–39, core 31; microprint 6px. Value block uses line-height 1 so "to chase" clears the core. Card foot: state (small, body ink) · hairline · action, left-aligned together, instead of action pushed right.
- **Skills got their own concept** (user: Skills looked like "a replica of the agents"). `components/neo/page/skill-card.tsx`, styles "Skill cards" (`sc-*`): agents are workers (credential), a skill is a procedure you run. Three to a row (two below 1100px), white card rung. The command leads as a brand-tint mono tag with the family as a faint overline opposite; title on the title rung; one line (2 lines); a **step track** of Dex's three steps (`steps` in `SKILL_COPY`) and a hollow brand "You approve" check node, on one rule; foot with a hairline: status dot + "21 bills in Needs review" / "Nothing waiting" / the reason it can't run, and Run / Run on these. Hover previews a run: the rule fills brand left to right and each node fills in turn (`--sc-s` delays). Can't-run skills fade the command and title and don't animate.
