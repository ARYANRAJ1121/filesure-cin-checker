import type { CheckResult } from '../../../domain';
import { formatIssue } from '../../../messages/formatIssue';
import { KIND_LABEL, STATUS_LABEL } from '../../../messages/labels';
import { fieldsFor } from '../present';

/**
 * Results → CSV (download) or TSV (clipboard, pastes straight into Excel / Sheets).
 *
 * Security: a pasted "identifier" like =HYPERLINK(...) would run as a formula when the CSV is
 * opened in Excel (CSV / formula injection, ARCHITECTURE.md F8). Cells starting with
 * = + - @ tab or CR are prefixed with an apostrophe.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

export function safeCell(value: string): string {
  return FORMULA_START.test(value) ? `'${value}` : value;
}

const quote = (value: string, delimiter: string): string => {
  const v = safeCell(value);
  return /["\r\n]/.test(v) || v.includes(delimiter) ? `"${v.replace(/"/g, '""')}"` : v;
};

const HEADER = [
  'Line', 'You entered', 'Checked as', 'Status', 'Kind', 'Entity', 'Listing', 'State', 'Incorporated',
  'Company type', 'Industry code', 'Problems and notes',
];

function row(r: CheckResult): string[] {
  const fields = new Map(fieldsFor(r).map((f) => [f.label, f.value]));
  const get = (label: string) => fields.get(label) ?? '';
  return [
    String(r.lineNumber),
    r.original,
    r.normalized.value,
    STATUS_LABEL[r.status],
    KIND_LABEL[r.kind],
    get('Entity'),
    get('Listing'),
    get('State'),
    get('Incorporated'),
    get('Company type') || get('Type'),
    get('Industry code'),
    r.issues.map((i) => formatIssue(i).title).join(' | '),
  ];
}

export function toDelimited(results: readonly CheckResult[], delimiter: ',' | '\t'): string {
  return [HEADER, ...results.map(row)].map((cells) => cells.map((c) => quote(c, delimiter)).join(delimiter)).join('\r\n');
}
