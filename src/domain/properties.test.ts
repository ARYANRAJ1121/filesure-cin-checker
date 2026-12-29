import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { checkBatch, checkIdentifier, COMPANY_TYPES, ROC_CODES, severityOf } from './index';
import { normalizeBase } from './input/normalize';

/**
 * Property-based tests: invariants that must hold for ANY input, including emoji, RTL marks,
 * surrogate pairs and random junk. fast-check generates hundreds of cases per property.
 */
const OPTS = { referenceYear: 2026 } as const;

const digits = (n: number) => fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: n, maxLength: n });
const knownRoc = fc.constantFrom(...ROC_CODES.keys());
const knownType = fc.constantFrom(...[...COMPANY_TYPES.keys()].filter((t) => t !== 'FLC'));

/** CINs built only from known codes, a past year and sensible listing for the type. */
const validCin = fc
  .record({
    industry: digits(5),
    roc: knownRoc,
    year: fc.integer({ min: 2014, max: 2026 }),
    type: knownType,
    reg: digits(6).filter((r) => r !== '000000'),
  })
  .map(({ industry, roc, year, type, reg }) => {
    const listing = COMPANY_TYPES.get(type)?.canBeListed ? 'L' : 'U';
    return `${listing}${industry}${roc}${year}${type}${reg}`;
  });

describe('properties', () => {
  it('never throws, for any string', () => {
    fc.assert(fc.property(fc.string({ unit: 'binary', maxLength: 60 }), (s) => {
      checkIdentifier(s, OPTS);
    }));
  });

  it('status is invalid ⇔ there is an error-severity issue', () => {
    fc.assert(fc.property(fc.string({ maxLength: 30 }), (s) => {
      const r = checkIdentifier(s, OPTS);
      expect(r.status === 'invalid').toBe(r.issues.some((i) => severityOf(i) === 'error'));
    }));
  });

  it('keeps the original input byte-for-byte', () => {
    fc.assert(fc.property(fc.string({ unit: 'binary', maxLength: 40 }), (s) => {
      expect(checkIdentifier(s, OPTS).original).toBe(s);
    }));
  });

  it('normalization is idempotent', () => {
    fc.assert(fc.property(fc.string({ unit: 'binary', maxLength: 40 }), (s) => {
      const once = normalizeBase(s).value;
      expect(normalizeBase(once).value).toBe(once);
    }));
  });

  it('any CIN built from known codes is valid', () => {
    fc.assert(fc.property(validCin, (c) => {
      const r = checkIdentifier(c, OPTS);
      expect(r.kind).toBe('CIN');
      expect(r.status).toBe('valid');
    }));
  });

  it('SAFETY: replacing any digit of a valid CIN with a look-alike letter is never valid (no silent O→0)', () => {
    const digitPositions = [2, 3, 4, 5, 6, 9, 10, 11, 12, 16, 17, 18, 19, 20, 21];
    fc.assert(fc.property(validCin, fc.constantFrom(...digitPositions), fc.constantFrom('O', 'I', 'S', 'B', 'Z'), (c, pos, letter) => {
      const mutated = c.slice(0, pos - 1) + letter + c.slice(pos);
      expect(checkIdentifier(mutated, OPTS).status).toBe('invalid');
    }));
  });

  it('SAFETY: deleting any character of a valid CIN is never valid', () => {
    fc.assert(fc.property(validCin, fc.integer({ min: 0, max: 20 }), (c, i) => {
      expect(checkIdentifier(c.slice(0, i) + c.slice(i + 1), OPTS).status).toBe('invalid');
    }));
  });

  it('is deterministic: same input, same output', () => {
    fc.assert(fc.property(fc.array(fc.oneof(validCin, fc.string({ maxLength: 25 })), { maxLength: 20 }), (lines) => {
      const text = lines.join('\n');
      expect(checkBatch(text, OPTS)).toEqual(checkBatch(text, OPTS));
    }));
  });
});
