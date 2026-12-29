import { describe, expect, it } from 'vitest';
import { diagnoseLength } from './cin/diagnoseLength';
import { detectKind } from './detect/detectKind';
import { checkBatch, checkIdentifier, type CinResult } from './index';
import { normalizeBase } from './input/normalize';
import { splitInput } from './input/splitInput';
import { CONSISTENCY_RULES } from './rules/consistencyRules';

const OPTS = { referenceYear: 2026 } as const;
const cin = (raw: string): CinResult => {
  const r = checkIdentifier(raw, OPTS);
  if (r.kind !== 'CIN') throw new Error(`expected CIN, got ${r.kind}`);
  return r;
};
const issue = (r: { issues: readonly { code: string }[] }, code: string) => r.issues.find((i) => i.code === code);

describe('normalizeBase', () => {
  it('records every change it makes', () => {
    const n = normalizeBase('  l17110 mh1973plc019786\u200B ');
    expect(n.value).toBe('L17110MH1973PLC019786');
    expect(n.changes.map((c) => c.kind)).toEqual(['removedInvisible', 'trimmed', 'uppercased', 'removedWhitespace']);
  });

  it('records nothing for already-clean input', () => {
    expect(normalizeBase('L17110MH1973PLC019786').changes).toEqual([]);
  });

  it('never swaps letters for digits (P3: no silent fixes)', () => {
    expect(normalizeBase('L1711OMH1973PLC019786').value).toBe('L1711OMH1973PLC019786');
  });

  it('does not use locale upper-casing that changes length (ß → SS)', () => {
    expect(normalizeBase('ß').value).toBe('ß');
  });

  it('leaves homoglyphs in place so they can be reported', () => {
    expect(normalizeBase('АAA-1234').value.startsWith('А')).toBe(true);
  });
});

describe('detectKind', () => {
  it.each([
    ['L17110MH1973PLC019786', 'CIN'],
    ['L1711MH1973PLC019786', 'CIN'], // one digit short: still a CIN
    ['X17110MH1973PLC019786', 'CIN'], // wrong first letter: still CIN-shaped
    ['AAA-1234', 'LLPIN'],
    ['AA-1234', 'LLPIN'],
    ['27AAACR5055K1ZX', 'GSTIN'],
    ['AAACR5055K', 'PAN'],
    ['F01234', 'FCRN'],
    ['00012345', 'DIN'],
    ['hello', 'UNKNOWN'],
    ['29-12', 'UNKNOWN'], // a date is not a broken LLPIN
  ] as const)('%s → %s', (input, kind) => {
    expect(detectKind(normalizeBase(input).value)).toBe(kind);
  });
});

describe('diagnoseLength', () => {
  it('pinpoints the short segment', () => {
    expect(diagnoseLength('L1711MH1973PLC019786')).toEqual([{ segment: 'industry', actual: 4, expected: 5 }]);
  });
  it('pinpoints the long registration number', () => {
    expect(diagnoseLength('L17110MH1973PLC0197861')).toEqual([{ segment: 'registration', actual: 7, expected: 6 }]);
  });
  it('gives no hint when the letter/digit runs do not line up', () => {
    expect(diagnoseLength('L17110MH19')).toEqual([]);
  });
});

describe('CIN structure errors are precise', () => {
  it('names the position, segment and a suggestion for O vs 0', () => {
    const r = cin('L1711OMH1973PLC019786');
    expect(issue(r, 'CHAR_CLASS')).toEqual({
      code: 'CHAR_CLASS', position: 6, segment: 'industry', expected: 'digit', found: 'O', suggestion: '0',
    });
  });

  it('reports ALL errors, not just the first', () => {
    const r = cin('L1711OMH19A3PLC019786');
    expect(r.issues.filter((i) => i.code === 'CHAR_CLASS')).toHaveLength(2);
  });

  it('marks broken segments unreadable but still decodes the healthy ones', () => {
    const r = cin('L17110MH19A3PLC019786');
    expect(r.decoded.year.status).toBe('unreadable');
    expect(r.decoded.roc.status).toBe('decoded');
    expect(r.decoded.companyType.status).toBe('decoded');
  });

  it('does not run consistency rules on structurally broken CINs', () => {
    const r = cin('L72200MH20A0PTC123456');
    expect(issue(r, 'LISTED_TYPE_MISMATCH')).toBeUndefined();
  });

  it('flags a Cyrillic look-alike with its script', () => {
    const r = cin('L17110M\u041D1973PLC019786'); // Cyrillic Н (U+041D) at position 8
    expect(issue(r, 'HOMOGLYPH')).toMatchObject({ position: 8, looksLike: 'H', script: 'Cyrillic' });
  });

  it('suggests CT for the vehicle code CG', () => {
    expect(issue(cin('U72200CG2020PTC123456'), 'ROC_UNRECOGNISED')).toMatchObject({ didYouMean: ['CT'] });
  });

  it('uses the injected reference year, never the clock', () => {
    expect(cin('U72200MH2027PTC123456').status).toBe('invalid');
    expect(checkIdentifier('U72200MH2027PTC123456', { referenceYear: 2027 }).status).toBe('valid');
  });
});

describe('LLPIN', () => {
  it('says what an LLPIN does not encode', () => {
    const r = checkIdentifier('AAB-1234', OPTS);
    expect(r.kind).toBe('LLPIN');
    if (r.kind !== 'LLPIN') return;
    expect(r.notEncoded.state.status).toBe('notEncoded');
    expect(r.display).toBe('AAB-1234');
  });

  it('records the inserted hyphen as a visible change', () => {
    const r = checkIdentifier('aab1234', OPTS);
    expect(r.normalized.changes.map((c) => c.kind)).toContain('insertedLlpinHyphen');
  });

  it('counts letters and digits for a wrong-length LLPIN', () => {
    expect(issue(checkIdentifier('AA-1234', OPTS), 'LLPIN_LENGTH')).toMatchObject({ letters: 2, digits: 4 });
  });

  it('warns on 0000', () => {
    expect(checkIdentifier('AAA-0000', OPTS).status).toBe('warning');
  });
});

describe('consistency rules', () => {
  it('are registered and uniquely named', () => {
    const ids = CONSISTENCY_RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('allow a listed public company', () => {
    expect(cin('L17110MH1973PLC019786').issues).toEqual([]);
  });

  it('allow an OPC from 2014 onwards', () => {
    expect(cin('U72200MH2014OPC123456').status).toBe('valid');
  });
});

describe('splitInput', () => {
  it('keeps one identifier per line and counts blank lines', () => {
    const s = splitInput('L17110MH1973PLC019786\n\n  \nAAA-1234\n');
    expect(s.lines.map((l) => l.raw)).toEqual(['L17110MH1973PLC019786', 'AAA-1234']);
    expect(s.blankLinesIgnored).toBe(2);
  });

  it('splits comma / tab separated identifiers on one line', () => {
    const s = splitInput('L17110MH1973PLC019786, AAA-1234\tAAB-1234');
    expect(s.lines.map((l) => l.raw)).toEqual(['L17110MH1973PLC019786', 'AAA-1234', 'AAB-1234']);
    expect(s.lines.every((l) => l.lineNumber === 1)).toBe(true);
  });

  it('extracts the CIN from a "name, CIN" row and remembers the full line', () => {
    const s = splitInput('Reliance Industries Ltd, L17110MH1973PLC019786');
    expect(s.lines).toEqual([
      { lineNumber: 1, index: 0, raw: 'L17110MH1973PLC019786', extractedFrom: 'Reliance Industries Ltd, L17110MH1973PLC019786' },
    ]);
  });

  it('extracts the CIN from "CIN name" with spaces', () => {
    const s = splitInput('L17110MH1973PLC019786 Reliance Industries');
    expect(s.lines[0]?.raw).toBe('L17110MH1973PLC019786');
  });

  it('keeps a spaced-out CIN together', () => {
    expect(splitInput('L17110 MH 1973 PLC 019786').lines).toHaveLength(1);
  });

  it('skips a header row', () => {
    const s = splitInput('Company name,CIN\nReliance,L17110MH1973PLC019786');
    expect(s.headerSkipped).toBe(true);
    expect(s.lines).toHaveLength(1);
  });

  it('does not treat junk as a header unless it has header words', () => {
    expect(splitInput('hello\nL17110MH1973PLC019786').lines).toHaveLength(2);
  });
});

describe('checkBatch', () => {
  it('summarises and marks duplicates by normalized value', () => {
    const b = checkBatch('L17110MH1973PLC019786\nl17110mh1973plc019786\nAAA-1234\nbad', OPTS);
    expect(b.summary).toMatchObject({ total: 4, valid: 3, invalid: 1, cins: 2, llpins: 1, duplicates: 1 });
    expect(b.results[1]?.duplicateOf).toBe(1);
  });

  it('handles empty input', () => {
    const b = checkBatch('', OPTS);
    expect(b.results).toEqual([]);
    expect(b.summary.total).toBe(0);
    expect(b.truncated).toBeNull();
  });

  it('truncates beyond the cap and says how many were dropped', () => {
    const text = Array.from({ length: 12 }, () => 'AAA-1234').join('\n');
    const b = checkBatch(text, { referenceYear: 2026, maxIdentifiers: 10 });
    expect(b.results).toHaveLength(10);
    expect(b.truncated).toEqual({ kept: 10, dropped: 2 });
  });

  it('reports a very long line instead of analysing it', () => {
    const b = checkBatch('x'.repeat(5000), OPTS);
    expect(b.results[0]?.issues[0]).toEqual({ code: 'TOO_LONG', length: 5000 });
  });

  it('checks 10,000 mixed lines quickly', () => {
    const sample = ['L17110MH1973PLC019786', 'U72200XY2020PTC123456', 'AAA-1234', 'L1711OMH1973PLC019786', 'junk'];
    const text = Array.from({ length: 10_000 }, (_, i) => sample[i % sample.length]).join('\n');
    const t0 = performance.now();
    const b = checkBatch(text, OPTS);
    const ms = performance.now() - t0;
    expect(b.results).toHaveLength(10_000);
    expect(ms).toBeLessThan(1500); // generous for slow CI; typically well under 200 ms
  });
});
