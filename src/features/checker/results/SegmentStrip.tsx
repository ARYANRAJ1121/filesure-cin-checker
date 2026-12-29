import type { SegmentChar, SegmentView } from '../present';
import { FLAG_RING, SEGMENT_TONE } from './tones';

function Chars({ chars }: { readonly chars: readonly SegmentChar[] }) {
  return (
    <>
      {chars.map((c, i) =>
        c.bad ? (
          <mark
            key={c.position}
            className="rounded-sm bg-rose-600 px-px text-white"
            title={`Character ${c.position}`}
          >
            {c.char}
          </mark>
        ) : (
          <span key={c.position > 0 ? c.position : `sep-${i}`}>{c.char}</span>
        ),
      )}
    </>
  );
}

/** The identifier split into its coloured parts, each labelled, with problem characters marked. */
export function SegmentStrip({ segments }: { readonly segments: readonly SegmentView[] }) {
  return (
    <div className="flex flex-wrap items-end gap-1" role="group" aria-label="Parts of the identifier">
      {segments.map((s) => (
        <div key={s.name} className="flex flex-col items-center gap-1">
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[15px] font-semibold tracking-wider ring-1 ring-inset sm:text-base ${SEGMENT_TONE[s.name]} ${s.flag ? FLAG_RING[s.flag] : ''}`}
          >
            <Chars chars={s.chars} />
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{s.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Fallback when the identifier can't be split into parts (wrong length or unknown). */
export function PlainIdentifier({ chars }: { readonly chars: readonly SegmentChar[] }) {
  return (
    <span className="break-all font-mono text-[15px] font-semibold tracking-wider text-slate-800 sm:text-base">
      <Chars chars={chars} />
    </span>
  );
}
