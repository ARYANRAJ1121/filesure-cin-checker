import { useDeferredValue, useMemo, useState } from 'react';
import { checkBatch, type CheckResult, type ResultStatus } from '../../domain';

export type Filter = 'all' | ResultStatus;

export const PAGE_SIZE = 100;

/**
 * The whole app state: the pasted text and a filter. Everything else is DERIVED, never stored,
 * so it can't drift out of sync (ARCHITECTURE.md §5).
 */
export function useChecker() {
  const [text, setText] = useState('');
  const [filter, setFilterState] = useState<Filter>('all');
  const [pages, setPages] = useState(1);

  // Typing stays smooth on 10k lines: React checks the deferred copy in the background.
  const deferredText = useDeferredValue(text);
  // The clock is read once, here at the edge. The domain gets it injected.
  const [referenceYear] = useState(() => new Date().getFullYear());

  const batch = useMemo(() => checkBatch(deferredText, { referenceYear }), [deferredText, referenceYear]);

  const filtered = useMemo<readonly CheckResult[]>(
    () => (filter === 'all' ? batch.results : batch.results.filter((r) => r.status === filter)),
    [batch, filter],
  );

  const setFilter = (f: Filter) => {
    setFilterState(f);
    setPages(1);
  };

  const update = (t: string) => {
    setText(t);
    setPages(1);
  };

  return {
    text,
    setText: update,
    batch,
    filter,
    setFilter,
    visible: filtered.slice(0, pages * PAGE_SIZE),
    filteredCount: filtered.length,
    showMore: () => setPages((p) => p + 1),
    isStale: text !== deferredText,
  };
}
