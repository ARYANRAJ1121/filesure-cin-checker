import { useId } from 'react';
import type { BatchSummary } from '../../../domain';
import { Button } from '../../../ui/Button';
import { LockIcon, SparkIcon } from '../../../ui/icons';
import { EXAMPLES } from './examples';
import { INPUT_ID } from './selectLine';

interface Props {
  readonly text: string;
  readonly onChange: (text: string) => void;
  readonly summary: BatchSummary;
}

const n = (x: number) => x.toLocaleString('en-IN');

export function InputPanel({ text, onChange, summary }: Props) {
  const id = INPUT_ID;
  const uid = useId();
  const hintId = `${uid}-hint`;
  const isEmpty = text.trim() === '';

  return (
    <section aria-labelledby={`${id}-label`} className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <label id={`${id}-label`} htmlFor={id} className="text-base font-semibold text-slate-900">
          CINs and LLPINs
        </label>
        <span className="text-xs text-slate-600">One per line</span>
      </div>

      {/* 16 px on phones so iOS doesn't zoom on focus (DESIGN_REVIEW.md M2). */}
      <textarea
        id={id}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hintId}
        rows={7}
        spellCheck={false}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        placeholder={'L17110MH1973PLC019786\nAAB-1234\n\nOne per line, up to 10,000'}
        className="mt-3 block min-h-40 w-full resize-y rounded-lg border-0 bg-slate-50 px-3 py-2.5 font-mono text-base leading-6 text-slate-900 ring-1 ring-slate-300 ring-inset placeholder:text-slate-500 focus:bg-white focus:ring-2 focus:ring-brand-600 focus:outline-none sm:text-sm lg:min-h-80"
      />

      <p id={hintId} className="mt-2 text-xs text-slate-600">
        Paste from Excel, a PDF or an email. Results update as you type. Spaces, small letters and hyphens are cleaned up, and
        we tell you when we do.
      </p>

      {/* Live feedback: there is no Validate button because checking is instant (DESIGN_REVIEW.md H3). */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {isEmpty ? (
          <Button variant="primary" onClick={() => onChange(EXAMPLES)} icon={<SparkIcon />}>
            Try with examples
          </Button>
        ) : (
          <>
            <p className="text-sm text-slate-800" role="status">
              <span className="font-semibold tabular-nums">{n(summary.total)} checked</span>
              <span className="text-slate-600">
                {' · '}
                {n(summary.valid)} valid · {n(summary.warning)} need review · {n(summary.invalid)} not valid
              </span>
            </p>
            <div className="flex w-full gap-2">
              <a
                href="#results"
                className="inline-flex min-h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 lg:hidden"
              >
                See results ↓
              </a>
              <Button variant="secondary" onClick={() => onChange('')}>
                Clear
              </Button>
            </div>
          </>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <LockIcon className="mt-px shrink-0" />
        Checked in your browser. Nothing you paste is uploaded or saved.
      </p>
    </section>
  );
}
