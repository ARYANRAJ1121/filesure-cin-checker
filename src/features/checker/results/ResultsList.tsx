import type { CheckResult } from '../../../domain';
import { Button } from '../../../ui/Button';
import { PAGE_SIZE } from '../useChecker';
import { ResultCard } from './ResultCard';

interface Props {
  readonly results: readonly CheckResult[];
  readonly total: number;
  readonly onShowMore: () => void;
}

/**
 * Renders a page at a time. Checking 10,000 lines is cheap, but drawing 10,000 cards isn't
 * (ARCHITECTURE.md §5). Filters let users jump straight to the few that need attention.
 */
export function ResultsList({ results, total, onShowMore }: Props) {
  const remaining = total - results.length;
  return (
    <>
      <ol className="space-y-3" aria-label="Results">
        {results.map((r) => (
          <ResultCard key={r.id} result={r} />
        ))}
      </ol>
      {remaining > 0 && (
        <div className="mt-4 flex flex-col items-center gap-2">
          <Button onClick={onShowMore}>Show {Math.min(PAGE_SIZE, remaining).toLocaleString('en-IN')} more</Button>
          <p className="text-xs text-slate-500">
            Showing {results.length.toLocaleString('en-IN')} of {total.toLocaleString('en-IN')}. The CSV includes all of them.
          </p>
        </div>
      )}
    </>
  );
}
