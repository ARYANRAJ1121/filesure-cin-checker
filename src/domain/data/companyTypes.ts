import type { CompanyTypeInfo } from '../types';

/**
 * Positions 13–15 of a CIN. Legal categories come from the Companies Act, 2013;
 * the 3-letter code mapping is observed/secondary (MCA publishes no table).
 * See docs/DOMAIN_RESEARCH.md §6.
 */
type Row = Omit<CompanyTypeInfo, 'disputed' | 'legalBasis'> &
  Partial<Pick<CompanyTypeInfo, 'disputed' | 'legalBasis'>>;

const rows: readonly Row[] = [
  { code: 'PLC', label: 'Public limited company', category: 'public', canBeListed: true, legalBasis: 'Companies Act 2013, s.2(71)', evidence: 'observed' },
  { code: 'PTC', label: 'Private limited company', category: 'private', canBeListed: false, legalBasis: 'Companies Act 2013, s.2(68)', evidence: 'observed' },
  { code: 'OPC', label: 'One Person Company', category: 'opc', canBeListed: false, legalBasis: 'Companies Act 2013, s.2(62)', evidence: 'observed' },
  { code: 'GOI', label: 'Government company (Central Government)', category: 'government', canBeListed: true, legalBasis: 'Companies Act 2013, s.2(45)', evidence: 'observed' },
  { code: 'SGC', label: 'Government company (State Government)', category: 'government', canBeListed: true, legalBasis: 'Companies Act 2013, s.2(45)', evidence: 'observed' },
  { code: 'NPL', label: 'Not-for-profit company (Section 8)', category: 'section8', canBeListed: false, legalBasis: 'Companies Act 2013, s.8', evidence: 'observed' },
  { code: 'FTC', label: 'Subsidiary of a foreign company (private)', category: 'foreign-subsidiary', canBeListed: false, evidence: 'observed' },
  {
    code: 'FLC',
    label: 'Subsidiary of a foreign company (public)',
    category: 'foreign-subsidiary',
    canBeListed: true,
    disputed: 'Some sources read FLC as "financial lease company". No official definition found.',
    evidence: 'conflict',
  },
  { code: 'GAP', label: 'Public company limited by guarantee', category: 'guarantee', canBeListed: true, legalBasis: 'Companies Act 2013, s.2(21)', evidence: 'secondary' },
  { code: 'GAT', label: 'Private company limited by guarantee', category: 'guarantee', canBeListed: false, legalBasis: 'Companies Act 2013, s.2(21)', evidence: 'secondary' },
  { code: 'ULL', label: 'Public unlimited company', category: 'unlimited', canBeListed: true, legalBasis: 'Companies Act 2013, s.2(92)', evidence: 'secondary' },
  { code: 'ULT', label: 'Private unlimited company', category: 'unlimited', canBeListed: false, legalBasis: 'Companies Act 2013, s.2(92)', evidence: 'secondary' },
];

export const COMPANY_TYPES: ReadonlyMap<string, CompanyTypeInfo> = new Map(
  rows.map((r) => [r.code, { ...r, disputed: r.disputed ?? null, legalBasis: r.legalBasis ?? null }]),
);
