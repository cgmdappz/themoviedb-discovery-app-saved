import { useEffect, useState } from 'react';

export type DashboardResourceState<State> =
  | State
  | { status: 'loading' }
  | { status: 'error' };

/**
 * Loads one dashboard resource independently of the others: a slow or failing
 * request only affects the widget that uses it.
 */
export function useDashboardResource<State>(
  url: string,
  parse: (data: unknown) => State,
): DashboardResourceState<State> {
  const [state, setState] = useState<DashboardResourceState<State>>({
    status: 'loading',
  });

  useEffect(() => {
    // Ignore responses that arrive after the page was left or the URL changed.
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const parsed = parse(await response.json());
        if (!cancelled) setState(parsed);
      } catch (error) {
        if (cancelled) return;
        console.error(`Error fetching ${url}:`, error);
        setState({ status: 'error' });
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [url, parse]);

  return state;
}
