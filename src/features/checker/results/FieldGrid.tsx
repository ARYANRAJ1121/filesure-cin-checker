import type { Field } from '../present';

const VALUE_TONE: Record<Field['tone'], string> = {
  normal: 'text-slate-900 font-semibold',
  absent: 'text-slate-500 font-medium',
  unknown: 'text-slate-500 font-medium',
};

export function FieldGrid({ fields, muted }: { readonly fields: readonly Field[]; readonly muted: boolean }) {
  if (fields.length === 0) return null;
  return (
    <dl
      className={`grid grid-cols-2 gap-x-4 gap-y-3 @md:grid-cols-3 @4xl:grid-cols-6 ${muted ? 'opacity-60' : ''}`}
    >
      {fields.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{f.label}</dt>
          <dd className={`mt-0.5 text-sm leading-snug ${VALUE_TONE[f.tone]}`}>
            {f.value}
            {f.detail && <span className="block text-xs font-normal text-slate-500">{f.detail}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
