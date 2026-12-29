import { useState } from 'react';
import type { BatchResult, CheckResult } from '../../../domain';
import { STATUS_LABEL } from '../../../messages/labels';
import { Button } from '../../../ui/Button';
import { CheckIcon, CopyIcon, CrossIcon, DownloadIcon, WarnIcon } from '../../../ui/icons';
import { toDelimited } from '../export/toDelimited';
import type { Filter } from '../useChecker';

interface Props {
  readonly batch: BatchResult;
  readonly filter: Filter;
  readonly onFilter: (f: Filter) => void;
}

/** Filters double as the summary: one tile per status with its count. 2 × 2 on phones, one row above. */
const TABS: readonly { readonly id: Filter; readonly label: string; readonly icon: typeof CheckIcon | null; readonly tone: string }[] = [
  { id: 'all', label: 'All', icon: null, tone: '' },
  { id: 'valid', label: 'Valid', icon: CheckIcon, tone: 'text-emerald-700' },
  { id: 'warning', label: STATUS_LABEL.warning, icon: WarnIcon, tone: 'text-amber-700' },
  { id: 'invalid', label: STATUS_LABEL.invalid, icon: CrossIcon, tone: 'text-rose-700' },
];

function download(results: readonly CheckResult[]) {
  const csv = `\uFEFF${toDelimited(results, ',')}`; // BOM so Excel reads UTF-8 correctly
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cin-check-results.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function ResultsToolbar({ batch, filter, onFilter }: Props) {
  const { summary } = batch;
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const count: Record<Filter, number> = {
    all: summary.total,
    valid: summary.valid,
    warning: summary.warning,
    invalid: summary.invalid,
  };

  const copyTable = async () => {
    try {
      await navigator.clipboard.writeText(toDelimited(batch.results, '\t'));
      setCopy('copied');
    } catch {
      setCopy('failed'); // e.g. clipboard blocked by the browser: say so instead of failing silently
    }
    window.setTimeout(() => setCopy('idle'), 2500);
  };
  const total = summary.total.toLocaleString('en-IN');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h2 id="results-heading" className="text-base font-semibold text-slate-900">
          Results
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={copyTable} icon={<CopyIcon />} title="Copies a table you can paste straight into Excel">
            {copy === 'copied' ? 'Copied' : 'Copy for Excel'}
          </Button>
          <Button onClick={() => download(batch.results)} icon={<DownloadIcon />}>
            Download CSV
          </Button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {copy === 'copied' ? `Copied ${total} results.` : copy === 'failed' ? 'Couldn’t copy.' : ''}
      </p>
      {copy === 'failed' && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-rose-200 ring-inset">
          Your browser blocked copying. Use Download CSV instead.
        </p>
      )}

      <div role="group" aria-label="Show results" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TABS.map(({ id, label, icon: Icon, tone }) => {
          const active = filter === id;
          const empty = id !== 'all' && count[id] === 0;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onFilter(id)}
              disabled={empty}
              title={empty ? 'None in this list' : undefined}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-medium ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                active ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-800 ring-slate-300 hover:bg-slate-50 hover:ring-slate-400'
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {Icon && <Icon className={`shrink-0 ${active ? 'text-white' : tone}`} />}
                <span className="truncate">{label}</span>
              </span>
              <span className="text-base font-semibold tabular-nums">{count[id].toLocaleString('en-IN')}</span>
            </button>
          );
        })}
      </div>

      {filter !== 'all' && (
        <p className="text-xs text-slate-600">Copy and Download include all {total} results, not only this filter.</p>
      )}
    </div>
  );
}
