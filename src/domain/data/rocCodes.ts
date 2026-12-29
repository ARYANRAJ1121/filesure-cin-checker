import type { RocInfo } from '../types';

/**
 * Positions 7–8 of a CIN. This is a Registrar-of-Companies code, not purely a state code
 * (e.g. PN = ROC Pune, TZ = ROC Coimbatore). Source & evidence for every row:
 * docs/DOMAIN_RESEARCH.md §4. Last reviewed: 29 Dec 2026.
 *
 * Adding a code MCA introduces later is a one-line change here plus a test fixture.
 */
export const ROC_CODES_REVIEWED = 'December 2026';

type Row = Omit<RocInfo, 'replacedBy' | 'note' | 'roc'> &
  Partial<Pick<RocInfo, 'replacedBy' | 'note' | 'roc'>>;

const rows: readonly Row[] = [
  { code: 'AN', state: 'Andaman and Nicobar Islands', era: 'current', evidence: 'secondary' },
  { code: 'AP', state: 'Andhra Pradesh', era: 'current', evidence: 'observed', note: 'Before 2014 this also covered companies now in Telangana.' },
  { code: 'AR', state: 'Arunachal Pradesh', era: 'current', evidence: 'secondary' },
  { code: 'AS', state: 'Assam', era: 'current', evidence: 'secondary' },
  { code: 'BR', state: 'Bihar', era: 'current', evidence: 'secondary' },
  { code: 'CH', state: 'Chandigarh', era: 'current', evidence: 'secondary' },
  { code: 'CT', state: 'Chhattisgarh', era: 'current', evidence: 'observed' },
  { code: 'DD', state: 'Daman and Diu', era: 'current', evidence: 'secondary' },
  { code: 'DN', state: 'Dadra and Nagar Haveli', era: 'current', evidence: 'secondary' },
  { code: 'DL', state: 'Delhi', era: 'current', evidence: 'observed' },
  { code: 'DC', state: 'Delhi', roc: 'ROC Delhi-II', era: 'new-2026', evidence: 'observed' },
  { code: 'GA', state: 'Goa', era: 'current', evidence: 'secondary' },
  { code: 'GJ', state: 'Gujarat', era: 'current', evidence: 'observed' },
  { code: 'HP', state: 'Himachal Pradesh', era: 'current', evidence: 'secondary' },
  { code: 'HR', state: 'Haryana', era: 'current', evidence: 'secondary' },
  { code: 'JH', state: 'Jharkhand', era: 'current', evidence: 'secondary' },
  { code: 'JK', state: 'Jammu and Kashmir', era: 'current', evidence: 'observed', note: 'Ladakh companies registered before 2019 may also show JK.' },
  { code: 'KA', state: 'Karnataka', era: 'current', evidence: 'observed' },
  { code: 'KL', state: 'Kerala', era: 'current', evidence: 'secondary' },
  { code: 'LD', state: 'Lakshadweep', era: 'current', evidence: 'observed' },
  { code: 'LH', state: 'Ladakh', era: 'current', evidence: 'observed' },
  { code: 'MH', state: 'Maharashtra', era: 'current', evidence: 'observed' },
  { code: 'MR', state: 'Maharashtra', roc: 'ROC Mumbai-II', era: 'new-2026', evidence: 'observed' },
  { code: 'ME', state: 'Maharashtra', roc: 'ROC Nagpur', era: 'new-2026', evidence: 'secondary' },
  { code: 'PN', state: 'Maharashtra', roc: 'ROC Pune', era: 'current', evidence: 'observed' },
  { code: 'ML', state: 'Meghalaya', era: 'current', evidence: 'secondary' },
  { code: 'MN', state: 'Manipur', era: 'current', evidence: 'secondary' },
  { code: 'MP', state: 'Madhya Pradesh', era: 'current', evidence: 'secondary' },
  { code: 'MZ', state: 'Mizoram', era: 'current', evidence: 'secondary' },
  { code: 'NL', state: 'Nagaland', era: 'current', evidence: 'secondary' },
  { code: 'OR', state: 'Odisha', era: 'legacy', evidence: 'observed', replacedBy: ['OD'] },
  { code: 'OD', state: 'Odisha', era: 'current', evidence: 'observed' },
  { code: 'PB', state: 'Punjab', era: 'current', evidence: 'secondary' },
  { code: 'PY', state: 'Puducherry', era: 'current', evidence: 'secondary' },
  { code: 'RJ', state: 'Rajasthan', era: 'current', evidence: 'secondary' },
  { code: 'SK', state: 'Sikkim', era: 'current', evidence: 'secondary' },
  { code: 'TN', state: 'Tamil Nadu', era: 'current', evidence: 'observed' },
  { code: 'TZ', state: 'Tamil Nadu', roc: 'ROC Coimbatore', era: 'current', evidence: 'observed' },
  { code: 'TG', state: 'Telangana', era: 'current', evidence: 'conflict', note: 'Telangana CINs use both TG and TS. Sources disagree on which is current.' },
  { code: 'TS', state: 'Telangana', era: 'current', evidence: 'conflict', note: 'Telangana CINs use both TG and TS. Sources disagree on which is current.' },
  { code: 'TR', state: 'Tripura', era: 'current', evidence: 'secondary' },
  { code: 'UP', state: 'Uttar Pradesh', era: 'current', evidence: 'observed' },
  { code: 'UW', state: 'Uttar Pradesh', roc: 'ROC Uttar Pradesh-II (Noida)', era: 'new-2026', evidence: 'secondary' },
  { code: 'UR', state: 'Uttarakhand', era: 'legacy', evidence: 'observed', replacedBy: ['UT'] },
  { code: 'UT', state: 'Uttarakhand', era: 'current', evidence: 'observed' },
  { code: 'WB', state: 'West Bengal', era: 'current', evidence: 'observed' },
  { code: 'WR', state: 'West Bengal', roc: 'ROC Kolkata-II', era: 'new-2026', evidence: 'observed' },
];

export const ROC_CODES: ReadonlyMap<string, RocInfo> = new Map(
  rows.map((r) => [
    r.code,
    { ...r, roc: r.roc ?? null, replacedBy: r.replacedBy ?? [], note: r.note ?? null },
  ]),
);
