import type { GeneratedJourney } from '../types';

export async function generateJourney(useCase: string): Promise<GeneratedJourney> {
  const res = await fetch('/api/generate-journey', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ useCase }),
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return (await res.json()) as GeneratedJourney;
}
