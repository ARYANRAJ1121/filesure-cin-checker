import { describe, expect, it } from 'vitest';
import { ALL_RESEARCH_CASES, type ResearchCase } from '../test/fixtures/researchCases';
import { checkIdentifier, type CheckResult } from './index';

const OPTS = { referenceYear: 2026 } as const;

function decodedFacts(r: CheckResult) {
  if (r.kind !== 'CIN') return {};
  const d = r.decoded;
  return {
    state: d.roc.status === 'decoded' ? d.roc.value.state : undefined,
    roc: d.roc.status === 'decoded' ? d.roc.value.roc : undefined,
    year: d.year.status === 'decoded' ? d.year.value : undefined,
    typeCode: d.companyType.status === 'decoded' ? d.companyType.value.code : undefined,
    listing: d.listing.status === 'decoded' ? d.listing.value : undefined,
  };
}

describe('DOMAIN_RESEARCH §13 fixtures', () => {
  it.each(ALL_RESEARCH_CASES.map((c): [string, ResearchCase] => [`${JSON.stringify(c.input)}${c.note ? ` (${c.note})` : ''}`, c]))(
    '%s',
    (_label, c) => {
      const r = checkIdentifier(c.input, OPTS);
      expect(r.kind).toBe(c.kind);
      expect(r.status).toBe(c.status);
      expect(r.original).toBe(c.input);

      const codes = r.issues.map((i) => i.code);
      for (const code of c.codes ?? []) expect(codes).toContain(code);

      const { normalized, ...facts } = c.expect ?? {};
      if (normalized !== undefined) expect(r.normalized.value).toBe(normalized);
      if (Object.keys(facts).length > 0) expect(decodedFacts(r)).toMatchObject(facts);
    },
  );
});
