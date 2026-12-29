import { SEGMENT_TONE } from '../results/tones';
import type { SegmentName } from '../../../domain';

const CIN_PARTS: readonly { name: SegmentName; text: string; title: string; meaning: string }[] = [
  { name: 'listing', text: 'L', title: 'Listing', meaning: 'L listed, U unlisted' },
  { name: 'industry', text: '17110', title: 'Industry', meaning: 'Business activity code' },
  { name: 'state', text: 'MH', title: 'State', meaning: 'Where it’s registered' },
  { name: 'year', text: '1973', title: 'Year', meaning: 'Year of incorporation' },
  { name: 'companyType', text: 'PLC', title: 'Type', meaning: 'Public, private, OPC…' },
  { name: 'registration', text: '019786', title: 'Reg. no.', meaning: 'Registrar’s number' },
];

/**
 * First-visit state. It teaches the format by SHOWING it, so no instructions are needed.
 */
export function EmptyState() {
  return (
    <section aria-labelledby="how-to-read" className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200 sm:p-7">
      <h2 id="how-to-read" className="text-base font-semibold text-slate-900">
        What a CIN tells you
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Every Indian company has a 21-character Corporate Identity Number. Each part means something:
      </p>

      <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {CIN_PARTS.map((p) => (
          <li key={p.name} className="flex flex-col gap-1.5">
            <span
              className={`self-start rounded-md px-2 py-1 font-mono text-base font-semibold tracking-wider ring-1 ring-inset ${SEGMENT_TONE[p.name]}`}
            >
              {p.text}
            </span>
            <span className="text-xs font-semibold text-slate-800">{p.title}</span>
            <span className="text-xs leading-snug text-slate-600">{p.meaning}</span>
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200">
        <p className="text-sm text-slate-700">
          <span className="font-semibold">LLPs</span> have a shorter LLPIN, like{' '}
          <span className="font-mono font-semibold">AAB-1234</span>. It’s a serial number only, so it doesn’t show the
          state, year or type.
        </p>
      </div>

      <p className="mt-5 text-sm text-slate-600">
        Paste your list<span className="hidden lg:inline"> on the left</span><span className="lg:hidden"> above</span>, or press <span className="font-medium text-slate-800">Try with examples</span>.
        Each number gets a clear verdict, and if something’s wrong we point to the exact character.
      </p>
    </section>
  );
}
