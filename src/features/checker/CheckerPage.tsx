import { SCOPE_NOTE } from '../../messages/labels';
import { InfoIcon } from '../../ui/icons';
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
    <div className="grid gap-6 lg:grid-cols-[minmax(320px,400px)_1fr] lg:items-start lg:gap-8">
      <div className="lg:sticky lg:top-6">
        <InputPanel text={c.text} onChange={c.setText} summary={summary} />
      </div>

      <section id="results" aria-labelledby="results-heading" className="min-w-0 scroll-mt-4 space-y-4" aria-busy={c.isStale}>
        {!hasResults && (
          <h2 id="results-heading" className="sr-only">
            Results
          </h2>
        )}

        {!hasResults ? (
          <EmptyState />
        ) : (
          <>
            <ResultsToolbar batch={c.batch} filter={c.filter} onFilter={c.setFilter} />
            {/* The limits of a format check, where people read results, not only in the footer (DESIGN_REVIEW.md H5). */}
            <p className="flex items-start gap-2 text-xs text-slate-700">
              <InfoIcon className="mt-px shrink-0 text-slate-600" />
              <span>
                {SCOPE_NOTE} Use the MCA portal to confirm a company’s status.
              </span>
            </p>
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
