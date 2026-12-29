import type { SegmentChar, SegmentView } from '../present';
import { FLAG_RING, SEGMENT_TONE } from './tones';

function Chars({ chars }: { readonly chars: readonly SegmentChar[] }) {
  return (
    <>
      {chars.map((c, i) =>
        c.bad ? (
          <mark key={c.position} className="rounded-sm bg-rose-700 px-px text-white" title={`Character ${c.position}`}>
            {c.char}
          </mark>
        ) : (
          <span key={c.position > 0 ? c.position : `sep-${i}`}>{c.char}</span>
        ),
      )}
    </>
  );
}

/**
 * The number as one line of monospace text. A CIN keeps a thin gap between its parts, so its
 * structure is visible without colour; wrong characters are marked.
 */
export function Identifier({
  segments,
  chars,
}: {
  readonly segments: readonly SegmentView[] | null;
  readonly chars: readonly SegmentChar[];
}) {
  return (
    <span className="min-w-0 font-mono text-base font-semibold tracking-wide break-all text-slate-900">
      {segments
        ? segments.map((s, i) => (
            <span key={s.name} className={i > 0 ? 'ml-1' : ''}>
              <Chars chars={s.chars} />
            </span>
          ))
        : <Chars chars={chars} />}
    </span>
  );
}

/** The parts, each labelled; a part with a problem is outlined in its severity colour. */
export function SegmentStrip({ segments }: { readonly segments: readonly SegmentView[] }) {
  return (
    <div className="flex flex-wrap items-start gap-2" role="group" aria-label="Parts of the identifier">
      {segments.map((s) => (
        <div key={s.name} className="flex min-w-12 flex-col items-center gap-1">
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-base font-semibold tracking-wide ring-1 ring-inset ${SEGMENT_TONE[s.name]} ${s.flag ? FLAG_RING[s.flag] : ''}`}
          >
            <Chars chars={s.chars} />
          </span>
          <span className="caption">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
