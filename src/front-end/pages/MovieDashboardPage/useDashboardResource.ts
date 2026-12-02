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
    const load = async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        setState(parse(await response.json()));
      } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        setState({ status: 'error' });
      }
    };

    void load();
  }, [url, parse]);

  return state;
}
