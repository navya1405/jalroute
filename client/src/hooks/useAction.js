import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ActionContext = createContext(null);
export const ActionProvider = ActionContext.Provider;

/** One request at a time for the whole page, followed by a reload even if it failed. */
export function useActionRunner(refresh) {
  const [busy, setBusy] = useState(false);
  // State updates late; the ref stops a double click in the same moment.
  const running = useRef(false);

  const perform = useCallback(
    async (request) => {
      if (running.current) return { ok: false };
      running.current = true;
      setBusy(true);
      try {
        return { ok: true, result: await request() };
      } catch (error) {
        return { ok: false, error };
      } finally {
        await refresh();
        running.current = false;
        setBusy(false);
      }
    },
    [refresh],
  );

  return useMemo(() => ({ busy, perform }), [busy, perform]);
}

/** Each form or panel keeps its own error. */
export function useAction() {
  const { busy, perform } = useContext(ActionContext);
  const [error, setError] = useState(null);

  async function run(request) {
    setError(null);
    const outcome = await perform(request);
    if (outcome.error) setError(outcome.error);
    return outcome;
  }

  return { busy, error, run };
}
