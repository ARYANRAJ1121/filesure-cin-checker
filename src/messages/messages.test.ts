import { describe, expect, it } from 'vitest';
import { checkIdentifier, SEVERITY, type Issue, type IssueCode } from '../domain';
import { ALL_RESEARCH_CASES } from '../test/fixtures/researchCases';
import { formatIssue } from './formatIssue';
import { STATUS_LABEL, describeChanges, SCOPE_NOTE } from './labels';

const OPTS = { referenceYear: 2026 } as const;

/** Every issue the research fixtures can produce, plus a DUPLICATE. */
const issues: Issue[] = [
  ...ALL_RESEARCH_CASES.flatMap((c) => checkIdentifier(c.input, OPTS).issues),
  checkIdentifier('AAA-0000', OPTS).issues,
  checkIdentifier('x'.repeat(200), OPTS).issues,
  { code: 'DUPLICATE', firstLine: 3 } as const,
].flat();

describe('formatIssue', () => {
  it('covers every issue code in the taxonomy', () => {
    const covered = new Set(issues.map((i) => i.code));
    const all = Object.keys(SEVERITY) as IssueCode[];
    expect(all.filter((c) => !covered.has(c))).toEqual([]);
  });

  it.each(issues.map((i) => [i.code, i] as const))('%s produces clean, non-empty text', (_code, i) => {
    const m = formatIssue(i);
    expect(m.title.length).toBeGreaterThan(10);
    for (const text of [m.title, m.fix ?? '']) {
      expect(text).not.toMatch(/undefined|NaN|\[object|null/);
    }
  });

  it('gives the exact position and a suggestion for O vs 0', () => {
    const [i] = checkIdentifier('L1711OMH1973PLC019786', OPTS).issues;
    expect(i && formatIssue(i)).toEqual({
      title: 'Character 6 is “O”, but the industry code needs a digit here.',
      fix: 'Did you mean “0”?',
    });
  });

  it('says which segment is short', () => {
    const [i] = checkIdentifier('L1711MH1973PLC019786', OPTS).issues;
    expect(i && formatIssue(i).fix).toBe('It looks like the industry code has 4 characters but needs 5.');
  });
});

describe('wording guard (never overclaim)', () => {
  const allText = [...Object.values(STATUS_LABEL), SCOPE_NOTE, ...issues.map((i) => JSON.stringify(formatIssue(i)))].join(' ');
  it.each(['verified', 'genuine company', 'exists in MCA', 'active company'])('never says "%s"', (word) => {
    expect(allText.toLowerCase()).not.toContain(word);
  });
});

describe('describeChanges', () => {
  it('lists what was cleaned', () => {
    expect(describeChanges(checkIdentifier(' aab1234 ', OPTS).normalized.changes)).toBe(
      'We removed surrounding spaces, changed to capital letters, added the hyphen (AAA-1234).',
    );
  });
  it('returns null when nothing changed', () => {
    expect(describeChanges([])).toBeNull();
  });
});
