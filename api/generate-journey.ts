// Vercel serverless function. Runs in Node — calls the Anthropic Messages API
// directly via fetch, so no extra deps are required.
//
// Required env var: ANTHROPIC_API_KEY (set in the host dashboard, never bundled).

const MODEL = 'claude-sonnet-4-6';
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

const PHASE_NAMES = [
  'Awareness',
  'Consideration',
  'Purchase',
  'Retention',
  'Advocacy',
] as const;

type PhaseName = (typeof PHASE_NAMES)[number];

type GeneratedPhase = {
  name: PhaseName;
  emotion: number;
  summary?: string;
  actions: string[];
  touchpoints: string[];
  painpoints: string[];
};

type GeneratedJourney = { phases: GeneratedPhase[] };

const SYSTEM_PROMPT = `You are a senior UX researcher who designs customer journey maps.

When given a use case, produce a journey map across five fixed phases, in order:
Awareness, Consideration, Purchase, Retention, Advocacy.

For each phase, include:
- emotion: an integer from -2 (very negative) to +2 (very positive)
- summary: a single word capturing the phase mood (e.g. "curious", "anxious", "delighted")
- actions: 2-4 concrete customer actions
- touchpoints: 2-4 channels or surfaces where the interaction happens
- painpoints: 1-3 frictions or frustrations (can be empty in late phases if truly none)

Be specific to the use case, not generic. Items should be short phrases (under ~8 words each).

Return ONLY a single JSON object matching this schema, with no prose, no markdown fences, no comments:
{
  "phases": [
    { "name": "Awareness", "emotion": 0, "summary": "...", "actions": ["..."], "touchpoints": ["..."], "painpoints": ["..."] },
    { "name": "Consideration", "emotion": 0, "summary": "...", "actions": ["..."], "touchpoints": ["..."], "painpoints": ["..."] },
    { "name": "Purchase", "emotion": 0, "summary": "...", "actions": ["..."], "touchpoints": ["..."], "painpoints": ["..."] },
    { "name": "Retention", "emotion": 0, "summary": "...", "actions": ["..."], "touchpoints": ["..."], "painpoints": ["..."] },
    { "name": "Advocacy", "emotion": 0, "summary": "...", "actions": ["..."], "touchpoints": ["..."], "painpoints": ["..."] }
  ]
}`;

function clampEmotion(n: unknown): number {
  const x = typeof n === 'number' && Number.isFinite(n) ? n : 0;
  return Math.max(-2, Math.min(2, Math.round(x)));
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean);
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  // Strip accidental ```json fences.
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fence ? fence[1] : trimmed;
  // First try straight parse.
  try {
    return JSON.parse(body);
  } catch {
    // Fall through to brace-balanced extraction.
  }
  const first = body.indexOf('{');
  const last = body.lastIndexOf('}');
  if (first !== -1 && last > first) {
    return JSON.parse(body.slice(first, last + 1));
  }
  throw new Error('Could not locate a JSON object in the model response.');
}

function validate(data: unknown): GeneratedJourney {
  if (!data || typeof data !== 'object') {
    throw new Error('Response is not an object.');
  }
  const phasesIn = (data as { phases?: unknown }).phases;
  if (!Array.isArray(phasesIn)) {
    throw new Error('Response is missing the "phases" array.');
  }
  const phases: GeneratedPhase[] = PHASE_NAMES.map((name) => {
    const src = (phasesIn as Array<Record<string, unknown>>).find(
      (p) => typeof p?.name === 'string' && p.name === name,
    );
    const summaryRaw = src?.summary;
    return {
      name,
      emotion: clampEmotion(src?.emotion),
      summary:
        typeof summaryRaw === 'string' && summaryRaw.trim()
          ? summaryRaw.trim()
          : undefined,
      actions: asStringArray(src?.actions),
      touchpoints: asStringArray(src?.touchpoints),
      painpoints: asStringArray(src?.painpoints),
    };
  });
  return { phases };
}

async function callAnthropic(useCase: string, apiKey: string) {
  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Use case: ${useCase}\n\nReturn the JSON now.`,
        },
      ],
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(
      `Anthropic API ${res.status}: ${text.slice(0, 400) || res.statusText}`,
    );
  }
  const payload = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text =
    payload.content
      ?.filter((c) => c.type === 'text')
      .map((c) => c.text ?? '')
      .join('') ?? '';
  if (!text.trim()) throw new Error('Empty response from model.');
  return text;
}

type Req = { method?: string; body?: unknown; headers?: Record<string, unknown> };
type Res = {
  status: (code: number) => Res;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
};

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res
      .status(500)
      .json({ error: 'Server is missing ANTHROPIC_API_KEY env var.' });
    return;
  }

  let useCase = '';
  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {});
    useCase = String((body as { useCase?: unknown }).useCase ?? '').trim();
  } catch {
    res.status(400).json({ error: 'Invalid JSON body.' });
    return;
  }

  if (!useCase) {
    res.status(400).json({ error: 'Missing "useCase" in request body.' });
    return;
  }
  if (useCase.length > 500) {
    res
      .status(400)
      .json({ error: 'Use case is too long (max 500 characters).' });
    return;
  }

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await callAnthropic(useCase, apiKey);
      const parsed = extractJson(text);
      const journey = validate(parsed);
      res.status(200).json(journey);
      return;
    } catch (err) {
      lastErr = err;
    }
  }

  const message =
    lastErr instanceof Error
      ? lastErr.message
      : 'Failed to generate a valid journey.';
  res.status(502).json({ error: message });
}
