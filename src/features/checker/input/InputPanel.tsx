import { useId } from 'react';
import { Button } from '../../../ui/Button';
import { LockIcon, SparkIcon } from '../../../ui/icons';
import { EXAMPLES } from './examples';

interface Props {
  readonly text: string;
  readonly onChange: (text: string) => void;
  readonly identifierCount: number;
}

export function InputPanel({ text, onChange, identifierCount }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const isEmpty = text.trim() === '';

  return (
    <section aria-labelledby={`${id}-label`} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <label id={`${id}-label`} htmlFor={id} className="text-sm font-semibold text-slate-900">
          CINs and LLPINs
        </label>
        <span className="text-xs tabular-nums text-slate-500" aria-live="polite">
          {identifierCount === 0 ? 'One per line' : `${identifierCount.toLocaleString('en-IN')} to check`}
        </span>
      </div>

      <textarea
        id={id}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hintId}
        rows={10}
        spellCheck={false}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        placeholder={'L17110MH1973PLC019786\nAAB-1234\n…'}
        className="mt-2 block min-h-48 w-full resize-y rounded-lg border-0 bg-slate-50 px-3 py-2.5 font-mono text-sm leading-6 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-brand-600 focus:outline-none lg:min-h-80"
      />

      <p id={hintId} className="mt-2 text-xs leading-relaxed text-slate-500">
        Paste from Excel, a PDF or an email. We clean up spaces, small letters and hyphens, and tell you when we do.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {isEmpty ? (
          <Button variant="primary" onClick={() => onChange(EXAMPLES)} icon={<SparkIcon />}>
            Try with examples
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => onChange('')}>
            Clear
          </Button>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
        <LockIcon className="mt-px shrink-0 text-slate-400" />
        Checked in your browser. Nothing you paste is uploaded or saved.
      </p>
    </section>
  );
}
