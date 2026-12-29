import { OPC_FIRST_YEAR } from '../data/constants';
import type { DecodedCin, Issue } from '../types';

/**
 * Cross-field checks. They only ever produce WARNINGS: each combination is unusual, but CIN
 * re-issue and edge cases in the law mean we can't call it impossible
 * (DOMAIN_RESEARCH.md §6). Each rule is tiny, pure and tested on its own.
 */
export interface ConsistencyRule {
  readonly id: string;
  readonly check: (d: DecodedCin) => Issue | null;
}

export const listedButCannotList: ConsistencyRule = {
  id: 'listed-type-mismatch',
  check: ({ listing, companyType }) =>
    listing.status === 'decoded' &&
    listing.value === 'listed' &&
    companyType.status === 'decoded' &&
    !companyType.value.canBeListed
      ? { code: 'LISTED_TYPE_MISMATCH', typeCode: companyType.value.code, typeLabel: companyType.value.label }
      : null,
};

export const opcBefore2014: ConsistencyRule = {
  id: 'opc-before-2014',
  check: ({ companyType, year }) =>
    companyType.status === 'decoded' &&
    companyType.value.code === 'OPC' &&
    year.status === 'decoded' &&
    year.value < OPC_FIRST_YEAR
      ? { code: 'OPC_BEFORE_2014', year: year.value }
      : null,
};

export const CONSISTENCY_RULES: readonly ConsistencyRule[] = [listedButCannotList, opcBefore2014];

export const runConsistencyRules = (d: DecodedCin): Issue[] =>
  CONSISTENCY_RULES.map((r) => r.check(d)).filter((i): i is Issue => i !== null);
