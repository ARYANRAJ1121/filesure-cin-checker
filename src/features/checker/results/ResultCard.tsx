import { memo } from 'react';
import type { CheckResult } from '../../../domain';
import { describeChanges, KIND_LABEL } from '../../../messages/labels';
import { ChevronIcon } from '../../../ui/icons';
import { selectLine } from '../input/selectLine';
import { fieldsFor, plainChars, segmentsFor, summaryFor } from '../present';
import { FieldGrid } from './FieldGrid';
import { IssueList } from './IssueList';
import { Identifier, SegmentStrip } from './SegmentStrip';
import { StatusBadge } from './StatusBadge';
import { STATUS_TONE } from './tones';

/**
 * One identifier as a compact row: status, the number, one plain-English summary, and what's
 * wrong. The part-by-part breakdown is behind "Details", so 50+ results stay scannable
 * (DESIGN_REVIEW.md H1). All branching on kind/status lives in present.ts.
 */
export const ResultCard = memo(function ResultCard({ result }: { readonly result: CheckResult }) {
  const segments = segmentsFor(result);
  const fields = fieldsFor(result);
  const summary = summaryFor(result);
  const cleaned = describeChanges(result.normalized.changes);
  const partial = result.status === 'invalid' && fields.length > 0;
  const hasDetails = segments !== null || fields.length > 0;

  return (
    <li className={`@container rounded-xl border-l-4 bg-white shadow-xs ring-1 ring-slate-200 ${STATUS_TONE[result.status].bar}`}>
      <div className="space-y-2 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <StatusBadge status={result.status} />
          {/* Phones: badge and line number on top, the number on its own row. Wider: all on one row. */}
          <span className="order-last w-full sm:order-none sm:w-auto">
            {/* Parts are spaced for CINs only: an LLPIN keeps its hyphen (AAB-1234). */}
            <Identifier segments={result.kind === 'CIN' ? segments : null} chars={plainChars(result)} />
          </span>
          <span className="ml-auto text-xs whitespace-nowrap text-slate-600 tabular-nums">
            {KIND_LABEL[result.kind]} ·{' '}
            {/* Jumps to the line in the input box, so a wrong number can be fixed where it was pasted. */}
            <button
              type="button"
              onClick={() => selectLine(result.lineNumber)}
              title="Select this line in the input box"
              aria-label={`Line ${String(result.lineNumber)}: select it in the input box`}
              className="rounded-sm underline decoration-slate-300 underline-offset-2 hover:text-slate-900 hover:decoration-slate-600"
            >
              Line {result.lineNumber}
            </button>
          </span>
        </div>

        {summary && <p className="text-sm text-slate-800">{summary}</p>}

        {result.issues.length > 0 && <IssueList issues={result.issues} />}

        {(cleaned || result.extractedFrom) && (
          <p className="text-xs text-slate-600">
            {result.extractedFrom ? (
              <>
                Found in <q className="font-mono break-all">{result.extractedFrom}</q>.{' '}
              </>
            ) : (
              <>
                You entered <q className="font-mono break-all whitespace-pre-wrap">{result.original}</q>.{' '}
              </>
            )}
            {cleaned}
          </p>
        )}
      </div>

      {hasDetails && (
        <details className="group border-t border-slate-100">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-b-xl px-4 py-2 text-xs font-semibold text-slate-600 select-none hover:bg-slate-50 hover:text-slate-900 [&::-webkit-details-marker]:hidden">
            <ChevronIcon className="transition-transform group-open:rotate-90" />
            Details
          </summary>
          <div className="space-y-4 px-4 pt-1 pb-4">
            {segments && <SegmentStrip segments={segments} />}
            {fields.length > 0 && (
              <div>
                {partial && <p className="mb-2 text-xs text-slate-600">Read from an invalid number, so treat with care:</p>}
                <FieldGrid fields={fields} />
              </div>
            )}
          </div>
        </details>
      )}
    </li>
  );
});
