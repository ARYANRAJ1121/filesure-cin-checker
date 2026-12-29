/// <reference types="node" />
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkBatch, checkIdentifier, classify, COMPANY_TYPES, ROC_CODES, type CheckResult } from '../../domain';
import { BATCH_CASES, ROBUSTNESS_CASES, SINGLE_LINE_CASES } from './batchCases';
import { EDGE_CASES, EXPECTED_ROC_STATES, EXPECTED_TYPES, REFERENCE_YEAR } from './matrix';
import { decodedSummary, renderMatrix } from './renderMatrix';

const OPTS = { referenceYear: REFERENCE_YEAR } as const;
const codesOf = (r: CheckResult) => [...new Set(r.issues.map((i) => i.code))].sort();

describe('edge-case matrix (single inputs)', () => {
  it('has unique row IDs', () => {
    const ids = EDGE_CASES.map((c) => c.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it.each(EDGE_CASES.map((c) => [`${c.id} ${c.name}`, c] as const))('%s', (_label, c) => {
    const r = checkIdentifier(c.input, OPTS);
    expect(r.kind, 'identifier kind').toBe(c.kind);
    expect(r.status, 'validity').toBe(c.status);
    expect(decodedSummary(r), 'decoded fields').toBe(c.fields);
    expect(codesOf(r), 'issue codes').toEqual([...c.codes].sort());
    if (c.detail) expect(r.issues, 'issue detail').toContainEqual(expect.objectContaining(c.detail));
    // Invariants that hold for every row.
    expect(r.original, 'original input kept').toBe(c.input);
    expect(r.status).toBe(classify(r.issues));
    if (r.kind === 'LLPIN') expect(Object.values(r.notEncoded).every((v) => v.status === 'notEncoded')).toBe(true);
  });
});

describe('data tables match DOMAIN_RESEARCH.md (no invented codes)', () => {
  it('has exactly the 47 researched ROC codes', () => {
    expect([...ROC_CODES.keys()].sort()).toEqual(Object.keys(EXPECTED_ROC_STATES).sort());
  });
  it('has exactly the 12 researched company types, with the right "can be listed" flag', () => {
    expect(Object.fromEntries([...COMPANY_TYPES].map(([k, v]) => [k, v.canBeListed]))).toEqual(EXPECTED_TYPES);
  });
});

describe('batch processing (I)', () => {
  it.each(BATCH_CASES.map((b) => [`${b.id} ${b.name}`, b] as const))('%s', (_label, b) => {
    const result = checkBatch(b.input(), OPTS);
    const { truncated, ...summary } = b.expect;
    expect(result.summary).toMatchObject(summary);
    if (truncated !== undefined) expect(result.truncated).toEqual(truncated);
  });

  it('I05 marks later copies as duplicates of the first line', () => {
    const { results } = checkBatch(['L17110MH1973PLC019786', 'l17110mh1973plc019786'].join('\n'), OPTS);
    expect(results[1]?.duplicateOf).toBe(1);
    expect(results[1]?.issues).toContainEqual({ code: 'DUPLICATE', firstLine: 1 });
  });

  it('I13 one invalid entry leaves its neighbours untouched', () => {
    const { results } = checkBatch(['L17110MH1973PLC019786', 'L1711OMH1973PLC019786', 'AAB-1234'].join('\n'), OPTS);
    expect(results.map((r) => r.status)).toEqual(['valid', 'invalid', 'valid']);
  });

  it('I14–I16 line numbers are the same whatever the line endings', () => {
    for (const eol of ['\n', '\r\n', '\r']) {
      const { results } = checkBatch(['L17110MH1973PLC019786', '', 'AAB-1234'].join(eol), OPTS);
      expect(results.map((r) => r.lineNumber)).toEqual([1, 3]);
    }
  });

  it('I21 every matrix input pasted together: no crash, and each line matches its single check', () => {
    const { results } = checkBatch(BATCH_CASES.find((b) => b.id === 'I21')?.input() ?? '', OPTS);
    let compared = 0;
    SINGLE_LINE_CASES.forEach((c, i) => {
      const own = results.filter((r) => r.lineNumber === i + 2);
      expect(own.length, `${c.id} produced a result`).toBeGreaterThan(0);
      // Lines that the splitter legitimately splits or extracts (commas, tabs) are compared only for not crashing.
      const [r] = own;
      if (own.length === 1 && r && r.original === c.input) {
        expect(r.status, c.id).toBe(c.status);
        expect(r.kind, c.id).toBe(c.kind);
        compared++;
      }
    });
    expect(compared).toBeGreaterThan(SINGLE_LINE_CASES.length * 0.9);
  });
});

describe('robustness (J, timed)', () => {
  it.each(ROBUSTNESS_CASES.map((r) => [`${r.id} ${r.name}`, r] as const))('%s', (_label, rc) => {
    const input = rc.input();
    const t0 = performance.now();
    const result = checkBatch(input, OPTS);
    const ms = performance.now() - t0;
    expect(result.results.length).toBeLessThanOrEqual(10_000);
    expect(ms).toBeLessThan(rc.budgetMs);
  });

  it('never throws on 2,000 random Unicode lines and always returns a status', () => {
    const { results } = checkBatch(ROBUSTNESS_CASES.find((r) => r.id === 'J27')?.input().split('\n').slice(0, 2000).join('\n') ?? '', OPTS);
    for (const r of results) expect(['valid', 'warning', 'invalid']).toContain(r.status);
  });
});

describe('docs/TEST_MATRIX.md', () => {
  const path = resolve(process.cwd(), 'docs/TEST_MATRIX.md'); // vitest runs from the project root
  it('is up to date with the test data', () => {
    const doc = renderMatrix();
    if (import.meta.env.MODE === 'matrix') writeFileSync(path, doc, 'utf8'); // npm run test:matrix (works on Windows too)
    expect(readFileSync(path, 'utf8').replace(/\r\n/g, '\n'), 'run: npm run test:matrix').toBe(doc);
  });
});
