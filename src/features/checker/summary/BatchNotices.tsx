import type { BatchResult } from '../../../domain';
import { InfoIcon } from '../../../ui/icons';

/** Tells the user about anything we did to the batch as a whole, so nothing happens silently. */
export function BatchNotices({ batch }: { readonly batch: BatchResult }) {
  const { summary, truncated } = batch;
  const notes: string[] = [];
  if (truncated) {
    notes.push(
      `We checked the first ${truncated.kept.toLocaleString('en-IN')} numbers. ${truncated.dropped.toLocaleString('en-IN')} more were left out. Split the list to check the rest.`,
    );
  }
  if (summary.headerSkipped) notes.push('The first line looked like a column heading, so we skipped it.');
  if (summary.duplicates > 0) {
    notes.push(
      `${summary.duplicates.toLocaleString('en-IN')} ${summary.duplicates === 1 ? 'line repeats' : 'lines repeat'} a number already in the list. Each is marked “Same as line …”.`,
    );
  }
  if (notes.length === 0) return null;

  return (
    <ul className="space-y-1 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900 ring-1 ring-inset ring-sky-200">
      {notes.map((n) => (
        <li key={n} className="flex gap-2">
          <InfoIcon className="mt-0.5 shrink-0 text-sky-600" />
          {n}
        </li>
      ))}
    </ul>
  );
}
