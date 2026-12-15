# logbook

Department document logbook system — receiving, verifying, encoding, and returning submitted student forms. Built on the Laravel React starter kit (Laravel, Inertia, React 19, TypeScript, Tailwind CSS v4, shadcn/ui).

## Workflow

1. **Submit (guest, `/submit`)** — students/departments submit the *details* of the document (no file upload). A form can contain multiple subjects; each subject (Completion or Correction, with term and grade, or from→to for Correction) becomes its own logbook entry with status `Pending`, a unique reference number (e.g. `LB-2026-000123`), and a shared `batch_id`.
2. **Verify & accept (receiver / encoder / admin, `/verify`)** — staff compare the details with the physical document, tick the verification checkbox, then Accept. The entry becomes `Accepted` with receiver and datetime stored. If anything is wrong or missing, flag it for return instead.
3. **Encode (encoder / admin, `/encode`)** — after re-verifying, the encoder marks the entry `Encoded` with encoder and datetime stored.
4. **Return (`/returned`)** — flagged documents are returned with a reason and a “returned to” who/where; the Returned Documents page tracks who submitted, received, and returned each document, where it was returned to, the reason, and when.

Every status change is recorded in the append-only `entry_events` audit trail (from → to, actor, note, timestamp), shown as a timeline in the entry drawer/detail page. Transitions are implemented as Actions (`AcceptEntry`, `EncodeEntry`, `ReturnEntry`, `FlagEntryForReturn`) behind policies; invalid transitions are rejected with a validation error.

Roles are `admin`, `receiver`, and `encoder`. Staff log in with a **username** (not email). Password reset is intentionally out of scope.

## Pages

| Page | Who | Purpose |
| --- | --- | --- |
| `/submit` | guest | Multi-subject submission form with success state + reference numbers |
| `/dashboard` | staff | Status counts, processing score gauge, documents-per-month chart, submissions heatmap, Completion vs Correction donut |
| `/logbook` | staff | Filterable (status tabs), sortable, paginated table with entry drawer + event timeline |
| `/verify` | receiver / encoder / admin | Pending queue grouped by batch — Accept / Flag for return |
| `/encode` | encoder / admin | Accepted queue — Mark encoded |
| `/returned` | staff | Returned documents register |
| `/analytics` | admin / encoder | Encoded analytics per encoder + date range, print-friendly |
| `/users` | admin | Manage staff accounts and roles |

## Setup

```bash
composer install
npm install
php artisan migrate --seed
npm run build        # or: npm run dev
php artisan serve    # or use Herd: logbook.test
```

### Seeded logins (password `12345` for all)

| Username | Name | Role |
| --- | --- | --- |
| `admin` | Ana Marie Reyes | admin |
| `receiver` | Jose Miguel Santos | receiver |
| `encoder` | Rosa Dela Pena | encoder |

The seeder creates the three staff accounts plus ~300 realistic entries spread over the past 12 months (grouped into batches, with full audit events).

## Tests

```bash
php artisan test          # Pest feature tests (workflow, transitions, permissions, analytics)
npm run types:check       # TypeScript strict
npm run build
```

## Motion system

Interactions are animated with [GSAP](https://gsap.com) (`gsap` + `@gsap/react`), wrapped in `gsap.matchMedia()`-style reduced-motion checks: when the user prefers reduced motion, animations collapse to simple opacity fades (or are skipped).

Reusable pieces live in `resources/js/motion/`:

- `CountUp` — stat numbers count up with a slight scale pop
- `TitleReveal` — page titles reveal word-by-word with masked slides
- `DrawCheckbox` — verification checkboxes draw their tick (stroke animation)
- `confetti` — small ink/mint/orange burst when an entry is encoded
- `shake` — error shake for invalid inputs / failed transitions
- `Reveal` — gentle rise/fade for cards on mount

Applied across the app: 3D pointer tilt + specular highlight on dashboard stat cards, animated processing-score gauge, hatched monthly bars growing in with stagger, heatmap cells fading in on a diagonal stagger, Inertia page transitions (fade + 12px rise, nav stays fixed), animated success check on the submission form, pin-star pop on logbook rows, dissolving search clear, and hover fan-outs on batch stacks/avatar stack. Toasts use the existing Sonner stack (bottom-right); dropdowns use Radix enter animations from their triggers.
