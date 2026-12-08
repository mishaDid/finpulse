import { state, update } from './state.js';
import { RATE_URL, RATE_TTL } from './config.js';

let inFlight = null;

export function currentRate() {
  return state.settings.rate || 41.5;
}

export function toUsd(uah) {
  return (Number(uah) || 0) / currentRate();
}

export async function ensureRate(force = false) {
  const fresh = state.settings.rateAt &&
    Date.now() - state.settings.rateAt < RATE_TTL;

  if (!force && fresh) return currentRate();
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const res = await fetch(RATE_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('bad response');
      const data = await res.json();
      const rate = Number(data?.rates?.UAH);
      if (rate > 0) {
        update(s => {
          s.settings.rate = rate;
          s.settings.rateAt = Date.now();
        });
        return rate;
      }
    } catch (e) {
      /* офлайн — используем сохранённый курс */
    } finally {
      inFlight = null;
    }
    return currentRate();
  })();

  return inFlight;
}
