export type SetValues = { kg: string; reps: string; rpe: string };
type Get = <T>(path: string) => Promise<T>;

export async function fetchRestSuggestion(get: Get, set: SetValues) {
  const reps = Number(set.reps);
  const kg = Number(set.kg.replace(",", "."));
  const rpe = set.rpe.trim() ? Number(set.rpe.replace(",", ".")) : null;
  if (
    !Number.isInteger(reps) ||
    reps < 1 ||
    !Number.isFinite(kg) ||
    kg < 0 ||
    (rpe !== null && !(rpe >= 1 && rpe <= 10))
  )
    return null;
  const seconds =
    rpe === null
      ? (
          await get<{ suggested_rest_seconds: number }>(
            `/workouts/rest-suggestion?reps=${reps}&weight_kg=${kg}`,
          )
        ).suggested_rest_seconds
      : (
          await get<{ rest_seconds: number }>(
            `/meta/rest-suggestion?rpe=${rpe}&is_compound=true`,
          )
        ).rest_seconds;
  if (!Number.isSafeInteger(seconds) || seconds < 1)
    throw Error("Pausenvorschlag nicht verfügbar.");
  return seconds;
}

// Use a deadline so a suspended tab or app catches up on the next tick.
export function restClock(now = Date.now) {
  let deadline = 0;
  let remaining: number | null = null;
  const listeners = new Set<() => void>();
  let interval: ReturnType<typeof setInterval> | undefined;
  function tick() {
    const next = deadline
      ? Math.max(0, Math.ceil((deadline - now()) / 1000))
      : null;
    if (!next || !listeners.size) {
      clearInterval(interval);
      interval = undefined;
    } else if (interval === undefined) interval = setInterval(tick, 250);
    if (remaining !== next) {
      remaining = next;
      listeners.forEach((fn) => fn());
    }
  }
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      tick();
      return () => {
        listeners.delete(fn);
        tick();
      };
    },
    snapshot: () => remaining,
    start(seconds: number) {
      deadline = now() + seconds * 1000;
      tick();
    },
    extend() {
      if (deadline) {
        deadline = Math.max(now(), deadline) + 15000;
        tick();
      }
    },
    stop() {
      deadline = 0;
      tick();
    },
  };
}
