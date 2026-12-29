import { EmptyState } from './empty/EmptyState';
import { InputPanel } from './input/InputPanel';
import { ResultsList } from './results/ResultsList';
import { BatchNotices } from './summary/BatchNotices';
import { ResultsToolbar } from './summary/ResultsToolbar';
import { useChecker } from './useChecker';

/** Composition only: state comes from useChecker, logic from the domain. */
export function CheckerPage() {
  const c = useChecker();
  const { summary } = c.batch;
  const hasResults = summary.total > 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(320px,400px)_1fr] lg:items-start">
      <div className="lg:sticky lg:top-6">
        <InputPanel text={c.text} onChange={c.setText} identifierCount={summary.total} />
      </div>

      <section aria-labelledby="results-heading" className="min-w-0 space-y-4" aria-busy={c.isStale}>
        <h2 id="results-heading" className="sr-only">
          Results
        </h2>
        <p className="sr-only" aria-live="polite">
          {hasResults
            ? `${summary.total} checked: ${summary.valid} valid, ${summary.warning} to check, ${summary.invalid} not valid.`
            : ''}
        </p>

        {!hasResults ? (
          <EmptyState />
        ) : (
          <>
            <ResultsToolbar batch={c.batch} filter={c.filter} onFilter={c.setFilter} />
            <BatchNotices batch={c.batch} />
            <div className={c.isStale ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
              <ResultsList results={c.visible} total={c.filteredCount} onShowMore={c.showMore} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
