import { checkLine } from '../checkIdentifier';
import { DEFAULT_MAX_IDENTIFIERS } from '../data/constants';
import { splitInput } from '../input/splitInput';
import { classify } from '../issues/severity';
import type { BatchResult, BatchSummary, CheckOptions, CheckResult } from '../types';

/** ⑥ Whole paste → results, duplicates and summary. O(n): one pass plus one Map. */
export function checkBatch(text: string, options: CheckOptions): BatchResult {
  const split = splitInput(text);
  const max = options.maxIdentifiers ?? DEFAULT_MAX_IDENTIFIERS;
  const kept = split.lines.slice(0, max);
  const dropped = split.lines.length - kept.length;

  const firstSeen = new Map<string, number>();
  const results = kept.map((line): CheckResult => {
    const r = checkLine(line, options);
    const key = `${r.kind}:${r.normalized.value}`;
    const first = firstSeen.get(key);
    if (first === undefined) {
      firstSeen.set(key, r.lineNumber);
      return r;
    }
    const issues = [...r.issues, { code: 'DUPLICATE', firstLine: first } as const];
    return { ...r, issues, status: classify(issues), duplicateOf: first };
  });

  return {
    results,
    summary: summarize(results, split.blankLinesIgnored, split.headerSkipped),
    truncated: dropped > 0 ? { kept: kept.length, dropped } : null,
  };
}

export function summarize(
  results: readonly CheckResult[],
  blankLinesIgnored: number,
  headerSkipped: boolean,
): BatchSummary {
  const count = (pred: (r: CheckResult) => boolean): number => results.reduce((n, r) => (pred(r) ? n + 1 : n), 0);
  return {
    total: results.length,
    valid: count((r) => r.status === 'valid'),
    warning: count((r) => r.status === 'warning'),
    invalid: count((r) => r.status === 'invalid'),
    cins: count((r) => r.kind === 'CIN'),
    llpins: count((r) => r.kind === 'LLPIN'),
    other: count((r) => r.kind !== 'CIN' && r.kind !== 'LLPIN'),
    duplicates: count((r) => r.duplicateOf !== null),
    blankLinesIgnored,
    headerSkipped,
  };
}
