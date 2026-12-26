# The foundation decision

Before inspecting anything, vibe-check asks the person two questions: what the interface should be built from, and what it should look and feel like. Everything after (the kit pass, the direction, the restyle) follows the answers, so they are asked first and asked once.

The person needs no design or engineering background to answer. Each option says, in plain words, what changes, how much work and risk it carries, and how the app will look and feel afterwards.

## When and how to ask

- **When:** after the survey and the mode (AGENTS.md steps 1 and 2), before the inspection. Run `node $KIT/tools/inspect.js TARGET --survey` to get the detected stack, any kit already installed and the recommended kit; it writes nothing.
- **How:** both questions in one message. Use the agent's multiple-choice question tool if it has one; otherwise a numbered list per question. The recommended option comes first and is labelled "(Recommended)". Each option gets one or two sentences, written for someone who is not a designer.
- **Tailor the options** to the detected stack: name the actual kit for "stay on the current stack", say "adopt in place" instead of "rebuild" when the app is already React, and drop an option that makes no sense (for example, "Entirely new stack" for an app with two screens).
- **No interface:** skip both questions and say so.
- **"Fix everything, don't ask":** do not ask. Take the recommended option for each question, and say which you took and why in one line each.
- **Record** the answers at the top of `vibe-check/report.md` (section "Foundation decision", which `inspect.js` keeps on every re-run) and in `DESIGN.md` (lines "Foundation" and "Reference"). `component-kit` reads the first answer and does not decide again; `ui-direction` reads the second.

## Question 1: How should the interface be rebuilt?

### Which option is recommended

| What the survey found | Recommended option |
|---|---|
| React (or Next.js) with shadcn on **Radix** | "Stay on the current stack": keep shadcn on Radix and move a component to Base UI only when it is touched. |
| React or Next.js with no kit, or with hand-rolled components beside a kit | "Adopt shadcn/ui on Base UI in place" (option A, React wording). |
| React already on **neu** | "Stay on the current stack": keep neu; the work is removing the hand-rolled copies beside it. |
| React with another full kit (Mantine, Chakra, HeroUI, React Aria) | "Stay on the current stack" with that kit; the work is removing the hand-rolled copies beside it. |
| Anything else with an interface (Vue, Svelte, Angular, Solid, no framework, server-rendered pages) | "Rebuild in React with shadcn/ui on Base UI" (option A). Say plainly in option B what staying would cost and give. |
| No interface | Skip the question. |

### The options

Order them with the recommended one first. Wording to adapt (keep it this plain):

**A. Rebuild in React with shadcn/ui on Base UI (Recommended)**
> The interface moves to React and the standard modern component kit, one page at a time behind a preview switch; the old pages keep working until each new one replaces them. It ends up looking and behaving like the best-made web apps you use: consistent buttons, menus and dialogs that work properly with a keyboard and a screen reader. The biggest jump in quality, and the most work.

When the app is already React, the same option reads:
> **Adopt shadcn/ui on Base UI in place (Recommended).** Your app stays React; its home-made menus, dialogs, tooltips and the like are swapped one type at a time for the standard kit's. Same pages and features, with controls that look consistent and behave properly. Moderate work, low risk: each swap is small and checked before the next.

For an app with no build step (pages served as written), add one sentence: "React needs a build step, so this adds one (Vite) and the server serves the built files; if the hosting cannot serve built files, choose B."

**B. Stay on the current stack with its own kit**
Name the kit from [kits.md](kits.md) for the stack. Examples:
> **Stay on Vue with shadcn-vue on Reka UI.** The same component system as option A, ported to Vue, so the look and behaviour are nearly the same with far less work and risk. Your code and framework stay as they are.

> **Stay on Svelte with shadcn-svelte on Bits UI.** The same component system as option A, ported to Svelte; nearly the same result with much less work.

> **Stay as it is (no framework) with native HTML plus Web Awesome.** Dialogs, popovers and collapsible sections use the browser's own built-in versions; menus, tabs, selects, tooltips, toasts and switches come from Web Awesome, a free component library loaded with one line. Small, safe steps and no build tooling. Trade-offs: its parts are styled through its own settings rather than your usual CSS classes, and its date picker and searchable dropdown are paid extras.

> **Stay on Angular with Angular Aria and the CDK** (or Spartan for the shadcn look). Behaviour from Angular's own accessible components; less work than a rewrite.

> **Stay on shadcn with Radix** (an app that already has it). Nothing to install; the work is replacing the home-made pieces that sit beside the kit, and moving a component to Base UI only when it is touched anyway.

**C. Entirely new stack**
> Start a fresh codebase (for example Next.js with shadcn/ui on Base UI, or SvelteKit with shadcn-svelte) and move features across one by one. Only worth it when the current code is beyond saving: tangled, untested and fighting every change. The most effort and the most risk, though the result is the cleanest.

**D. Layouts only for now**
> Keep today's components and redesign the spacing, density and page templates around them. The fastest option and it visibly tidies the app, but the home-made menus, dialogs and tooltips stay, along with their quirks; the kit can come later.

### What each answer means for the run

| Answer | What happens |
|---|---|
| A, adopt in place (already React) | Fix pass "Kit": `component-kit` swaps primitives to shadcn on Base UI, one type per commit. |
| A, rebuild in React | `plan-change` writes the rebuild plan first (page order, the preview switch, parity checks per page). `component-kit` sets up the React app with the kit and its theme; pages move one at a time; each old page is deleted when its replacement ships. Fixes to the old pages are limited to P0 (safety, broken tasks) meanwhile. |
| B | Fix pass "Kit": `component-kit` swaps primitives to the named kit, one type per commit. |
| C | Treated as a new project: REGULATIONS mode for the new codebase (direction, kit and rules installed before the first screen), with the old app as the specification. Nothing in the old app is deleted. |
| D | No kit pass. CMP-16 to CMP-23 findings are recorded as deferred in the report, with the decision as the reason; `component-contract` still fixes P0 behaviour (focus traps, Escape, missing names). |

## Question 2: Which product should it look and feel like?

A reference product gives a person with no design vocabulary a way to say what they want. It sets density, spacing, edges and type; the app's own product, colour and signature still come from `ui-direction`. Borrow the feel, never the brand: no logos, brand colours, illustrations or licensed typefaces copied from the reference.

### Which reference is recommended

| The app is mostly... | Recommend first |
|---|---|
| Records in tables: people, companies, orders, inventory | Attio |
| A queue or list of items to work through: tasks, issues, tickets, a review queue | Linear |
| Numbers and money: analytics, billing, reports | Stripe dashboard |
| Writing and reading: documents, notes, a blog or knowledge base | Notion |
| A tool for developers: deploys, logs, settings, an API console | Vercel |
| A consumer app used mostly on phones | Apple (iOS) |

Offer four: the recommended one first, then the three nearest. Always allow "Something else: name a product you like".

**neu** is the one look that brings its own component kit, so it is only for React apps and apps being rebuilt in React. Make it one of the four when the app is roomy with few controls (settings, a player, a timer, a device panel, a small consumer app); for any other React app, mention it in one line under the question. Never offer it as the recommended choice for tables, queues or long forms.

### The options and how each will look

| Reference | Plain-words description for the question | What it means in tokens (starting points for `ui-direction`, not measurements of the product) |
|---|---|---|
| **Linear** | Dense and fast, built for the keyboard: a list on the left, the open item on the right, almost no boxes or shadows, quiet greys with one accent colour. | High density: rows about 32-36px, controls 28-32px; spacing on a 4px scale used tightly; radius 4-6px on controls, little on surfaces; one sans face, body 13-14px, few weights; tinted greys with one accent under 5% of the screen; separation by thin rules and subtle surface steps, shadows only on floating menus; fast, short motion. |
| **Attio** | A modern records app: dense tables you can scan, a slim sidebar, records that open in a side panel instead of a new page, calm colour used only for status. | Medium-high density: table rows about 36-40px, a narrow sidebar, a side sheet for detail; radius 6-8px; body 13-14px with tabular numbers in tables; neutral greys, colour reserved for status tags; borders over shadows; restrained motion. |
| **Stripe dashboard** | Clean and data-first: excellent tables and charts, numbers that line up, generous white space around them, clear hierarchy without decoration. | Medium density with generous section spacing; radius 4-8px; a clear type scale with tabular numbers everywhere a figure appears; a light canvas, raised white panels with a hairline border or a very soft shadow; one accent; charts in one hue per series. |
| **Notion** | Calm and document-like: lots of white space, gentle type, content first, controls appear when you need them. | Low density: wide margins, a readable measure (about 65-75 characters), body 15-16px with relaxed line height; radius 4-6px; warm, slightly tinted neutrals; almost no borders or shadows, separation by space; controls revealed on hover or focus; slow, soft motion only where it helps. |
| **Vercel** | Black and white, sharp and technical: high contrast, thin lines, monospace for code and figures, very little colour. | Medium density; radius 0-6px; a geometric sans plus a monospace for code, IDs and numbers; near-black and near-white with a grey ramp, colour only for state; 1px borders throughout, no soft shadows; both themes designed. |
| **Apple (iOS)** | Soft, rounded and friendly: large touch targets, clear headings, grouped lists, gentle animation. | Low density: controls and rows at least 44px; radius 10-14px on surfaces and controls; system font stack, large titles; light surfaces with grouped insets, soft layered shadows on sheets; a single tint colour; spring-like but quick motion, reduced-motion respected. |
| **neu** (soft and tactile) | Controls look moulded out of the page: buttons are softly raised and sink when you press them, fields are pressed in. Calm, physical and a little playful; best with few things on screen. It uses its own component kit, and a crowded screen gets muddy. | Low density: controls at least 40px, wide gaps so shadows never touch; radius 12-16px; one mid-light tinted surface, with the accent kept for the primary action; edges by paired light and dark shadows from one light angle, plus a real border on fields; press is the main motion. Kit, tokens and gate notes: [kits.md](kits.md#neu-the-soft-tactile-option-for-react). |
| **Something else** | The person names a product. | Describe its traits in the same seven terms (density, spacing, radius, type, colour, edges, motion) and confirm them with the person in one line before writing `DESIGN.md`. |

**If the answer is neu,** it also settles the kit half of Question 1: under A, the app adopts neu (shadcn on Radix) instead of shadcn on Base UI, and the Foundation line says so. If the person chose to stay on a stack that is not React, or "layouts only", neu cannot be used: say so and ask for another look. If the app is already on Base UI, say that neu means moving its overlays to Radix, and confirm before recording it.

## How the answers are recorded

At the top of `vibe-check/report.md`, before "The building":

```markdown
## Foundation decision

| | |
|---|---|
| Interface foundation | A. Adopt shadcn/ui on Base UI in place (recommended; asked 2026-12-17) |
| Look and feel | Linear (recommended for a list-and-detail queue app) |
| Asked or defaulted | Asked; the person chose both |
```

In `DESIGN.md`, under Direction:

```markdown
Foundation: shadcn/ui on Base UI (React), adopted in place
Reference: Linear (density high, radius 4-6px, rules not shadows, one accent)
```
