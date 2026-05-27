# Journey Studio

An interactive customer journey map builder. Type a use case, get an AI-generated first draft across the five phases (Awareness → Consideration → Purchase → Retention → Advocacy), then refine the grid by editing cells, dragging the emotion curve, and adding/renaming/reordering category rows.

Built with Vite, React 19, TypeScript, Tailwind, and Zustand. Persists to `localStorage`; no database.

## Local development

```bash
npm install
cp .env.example .env       # then put your real Anthropic key in .env
npm run dev                # http://localhost:5173
```

The Vite dev server includes a small middleware that runs `api/generate-journey.ts` locally, so `/api/generate-journey` works the same way as it will on Vercel.

## Required environment variable

| Var | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Server-side key used by the journey-generation endpoint. Never exposed to the client bundle. |

Locally, put it in a `.env` file (gitignored). On Vercel, add it under **Project → Settings → Environment Variables** for the environments you deploy to (Preview / Production).

## Deploying to Vercel

1. Push the repo to GitHub/GitLab/Bitbucket.
2. In the Vercel dashboard, **New Project → Import** the repo. Framework preset: **Vite**.
3. Add `ANTHROPIC_API_KEY` under **Environment Variables**.
4. Deploy. The `api/generate-journey.ts` file is auto-detected as a Node serverless function.

To deploy from the CLI instead:

```bash
npm i -g vercel
vercel               # follow prompts
vercel env add ANTHROPIC_API_KEY
vercel --prod
```

## Porting to other hosts

The serverless function is intentionally thin (no `@vercel/node`-specific imports — it just reads a method, body, and writes JSON). To port it:

- **Netlify**: move to `netlify/functions/generate-journey.ts`, export an `(event) => Response`-style handler that adapts to the `req/res` shape.
- **Cloudflare Pages**: move to `functions/api/generate-journey.ts`, swap the handler signature for `onRequestPost({ request, env })` and read `env.ANTHROPIC_API_KEY`.

The only real coupling is the `req.body` / `res.status().json()` shape.

## Data model

```ts
type Item = { id: string; text: string };

type Phase = {
  name: 'Awareness' | 'Consideration' | 'Purchase' | 'Retention' | 'Advocacy';
  emotion: number;                  // -2..+2
  summary?: string;                 // one-word phase label
  cells: Record<string, Item[]>;    // keyed by category id
};

type Category = { id: string; label: string };

type Journey = {
  id: string;
  useCase: string;
  categories: Category[];
  phases: Phase[];                  // length 5, fixed phase order
  updatedAt: number;
};
```

## Features

- AI generation of a first-draft journey from a free-text use case.
- Editable grid: click `+ add` to create items, click any item to edit, hover to delete.
- Emotion curve across the top — drag the dots, or focus a thumb and use ↑/↓.
- Configurable category rows: rename, reorder, add, remove (with confirmation).
- Multiple journeys with a switcher menu; everything autosaves to `localStorage`.
- Export the current journey as JSON or as a PNG (for slides). Re-import JSON.
- Responsive: grid scrolls horizontally on narrow viewports. Dark mode follows OS.
