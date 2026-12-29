import { useState } from 'react';
import type { BatchResult, CheckResult } from '../../../domain';
import { Button } from '../../../ui/Button';
import { CheckIcon, CopyIcon, CrossIcon, DownloadIcon, WarnIcon } from '../../../ui/icons';
import { toDelimited } from '../export/toDelimited';
import type { Filter } from '../useChecker';

interface Props {
  readonly batch: BatchResult;
  readonly filter: Filter;
  readonly onFilter: (f: Filter) => void;
}

const TABS: readonly { readonly id: Filter; readonly label: string; readonly icon: typeof CheckIcon | null; readonly tone: string }[] = [
  { id: 'all', label: 'All', icon: null, tone: 'text-slate-500' },
  { id: 'valid', label: 'Valid', icon: CheckIcon, tone: 'text-emerald-600' },
  { id: 'warning', label: 'Check', icon: WarnIcon, tone: 'text-amber-600' },
  { id: 'invalid', label: 'Not valid', icon: CrossIcon, tone: 'text-rose-600' },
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
  const [copied, setCopied] = useState(false);
  const count: Record<Filter, number> = {
    all: summary.total,
    valid: summary.valid,
    warning: summary.warning,
    invalid: summary.invalid,
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toDelimited(batch.results, '\t'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div role="group" aria-label="Show results" className="flex flex-wrap gap-1.5">
        {TABS.map(({ id, label, icon: Icon, tone }) => {
          const active = filter === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onFilter(id)}
              disabled={id !== 'all' && count[id] === 0}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
              }`}
            >
              {Icon && <Icon className={active ? 'text-white' : tone} />}
              {label}
              <span className={`tabular-nums ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {count[id].toLocaleString('en-IN')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <Button onClick={copy} icon={<CopyIcon />} aria-live="polite">
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button onClick={() => download(batch.results)} icon={<DownloadIcon />}>
          CSV
        </Button>
      </div>
    </div>
  );
}
