import { memo } from 'react';
import type { CheckResult } from '../../../domain';
import { describeChanges, KIND_LABEL } from '../../../messages/labels';
import { fieldsFor, plainChars, segmentsFor } from '../present';
import { FieldGrid } from './FieldGrid';
import { IssueList } from './IssueList';
import { PlainIdentifier, SegmentStrip } from './SegmentStrip';
import { StatusBadge } from './StatusBadge';
import { STATUS_TONE } from './tones';

/** One identifier. All branching on kind/status lives in present.ts; this only lays it out. */
export const ResultCard = memo(function ResultCard({ result }: { readonly result: CheckResult }) {
  const segments = segmentsFor(result);
  const fields = fieldsFor(result);
  const cleaned = describeChanges(result.normalized.changes);
  const partial = result.status === 'invalid' && fields.length > 0;

  return (
    <li
      className={`@container relative overflow-hidden rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 before:absolute before:inset-y-0 before:left-0 before:w-1 sm:p-5 ${STATUS_TONE[result.status].bar}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <StatusBadge status={result.status} />
        <span className="text-xs font-medium text-slate-500">{KIND_LABEL[result.kind]}</span>
        <span className="ml-auto text-xs tabular-nums text-slate-400">Line {result.lineNumber}</span>
      </div>

      <div className="mt-3">
        {segments ? <SegmentStrip segments={segments} /> : <PlainIdentifier chars={plainChars(result)} />}
      </div>

      {(cleaned || result.extractedFrom) && (
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {result.extractedFrom ? (
            <>
              Found in <q className="font-mono text-slate-600">{result.extractedFrom}</q>.{' '}
            </>
          ) : (
            <>
              You entered <q className="whitespace-pre-wrap break-all font-mono text-slate-600">{result.original}</q>.{' '}
            </>
          )}
          {cleaned}
        </p>
      )}

      {/* What's wrong comes before what it says: it's what the user needs to act on. */}
      {result.issues.length > 0 && (
        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2.5">
          <IssueList issues={result.issues} />
        </div>
      )}

      {fields.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {partial && (
            <p className="mb-2 text-xs font-medium text-slate-500">Read from an invalid number, so treat with care:</p>
          )}
          <FieldGrid fields={fields} muted={partial} />
        </div>
      )}

    </li>
  );
});
