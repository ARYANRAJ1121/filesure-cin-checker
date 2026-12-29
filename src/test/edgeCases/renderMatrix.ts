import type { CheckResult, Decoded } from '../../domain';
import { BATCH_CASES, ROBUSTNESS_CASES, SINGLE_LINE_CASES } from './batchCases';
import { CATEGORY_TITLE, EDGE_CASES, REFERENCE_YEAR, type Category, type EdgeCase } from './matrix';

/** "listing · state · year · type" for a result, in the matrix's notation. */
export function decodedSummary(r: CheckResult): string {
  if (r.kind === 'LLPIN') return r.display ? `LLP ${r.display}` : '—';
  if (r.kind !== 'CIN' || !r.segments) return '—';
  const part = <T>(d: Decoded<T>, show: (v: T) => string): string =>
    d.status === 'decoded' ? show(d.value) : d.status === 'unrecognised' ? `${d.raw}?` : '–';
  const { listing, roc, year, companyType } = r.decoded;
  return [
    part(listing, () => (listing.status === 'decoded' ? listing.raw : '')),
    part(roc, (v) => `${v.code} ${v.state}`),
    part(year, String),
    part(companyType, (v) => v.code),
  ].join(' · ');
}

/** Printable ASCII as-is, a space as ␠, everything else as \u{…} so look-alikes are visible. */
export function showInput(s: string): string {
  if (s === '') return '(empty)';
  const shown = Array.from(s)
    .map((c) => (c === ' ' ? '␠' : /^[\x21-\x7E]$/.test(c) ? c : `\\u{${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()}}`))
    .join('');
  const cut = shown.length > 60 ? `${shown.slice(0, 40)}… (${Array.from(s).length.toLocaleString('en-IN')} chars)` : shown;
  return `\`${cut.replace(/`/g, 'ˋ')}\``;
}

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

const STATUS: Record<EdgeCase['status'], string> = { valid: 'valid', warning: 'warning (check)', invalid: '**invalid**' };

export function renderMatrix(): string {
  const out: string[] = [];
  const categories = [...new Set(EDGE_CASES.map((c) => c.category))] as Category[];

  out.push(
    '# Edge-case test matrix',
    '',
    '> **Generated** from `src/test/edgeCases/*.ts` by `npm run test:matrix`. Do not edit by hand:',
    '> `src/test/edgeCases/edgeCases.test.ts` fails when this file is out of date.',
    '',
    `Every row is an automated test. Reference year: **${REFERENCE_YEAR}** (injected, so results don't change with the clock).`,
    'For each single-input row the test asserts: (1) validity status, (2) identifier kind, (3) decoded fields,',
    '(4) the exact set of issue codes plus, where given, the exact position and suggestion, and (5) the original input is kept unchanged.',
    `Row I21 then pastes all ${SINGLE_LINE_CASES.length} single-line inputs as one batch and checks each line gives the same result as on its own.`,
    '',
    '**Decoded** shows `listing · state · year · type`. `XY?` = well-formed but unrecognised code. `–` = segment unreadable. `—` = nothing decoded.',
    'In **Input**, a space is shown as `␠` and any non-ASCII character as `\\u{…}`, so look-alike letters can\'t hide.',
    '',
    '| Category | Rows |',
    '|---|---|',
    ...categories.filter((c) => c !== 'J').map((c) => `| ${c}. ${CATEGORY_TITLE[c]} | ${EDGE_CASES.filter((e) => e.category === c).length} |`),
    `| I. ${CATEGORY_TITLE.I} | ${BATCH_CASES.length} |`,
    `| J. ${CATEGORY_TITLE.J} | ${EDGE_CASES.filter((e) => e.category === 'J').length} |`,
    `| J. Timed robustness | ${ROBUSTNESS_CASES.length} |`,
    `| **Total** | **${EDGE_CASES.length + BATCH_CASES.length + ROBUSTNESS_CASES.length}** |`,
    '',
  );

  const section = (cat: Category): void => {
    out.push(`## ${cat}. ${CATEGORY_TITLE[cat]}`, '', '| ID | Case | Input | Kind | Status | Decoded | Issue codes | Why / note |', '|---|---|---|---|---|---|---|---|');
    for (const c of EDGE_CASES.filter((e) => e.category === cat)) {
      const codes = c.codes.length ? c.codes.map((x) => `\`${x}\``).join(' ') : '—';
      const detail = c.detail ? ` ${cell(JSON.stringify(c.detail).replace(/"code":"[A-Z_]+",?/, ''))}` : '';
      out.push(`| ${c.id} | ${cell(c.name)} | ${cell(showInput(c.input))} | ${c.kind} | ${STATUS[c.status]} | ${cell(c.fields)} | ${codes}${detail} | ${cell(c.note ?? '')} |`);
    }
    out.push('');
  };

  categories.filter((c) => c !== 'J').forEach(section);
  out.push(`## I. ${CATEGORY_TITLE.I}`, '', '| ID | Case | Pasted | Expected summary | Note |', '|---|---|---|---|---|');
  for (const b of BATCH_CASES) {
    const exp = Object.entries(b.expect)
      .map(([k, v]) => `${k} ${typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)}`)
      .join(' · ');
    out.push(`| ${b.id} | ${cell(b.name)} | ${cell(b.inputLabel)} | ${cell(exp || 'per-line results match the single checks')} | ${cell(b.note ?? '')} |`);
  }
  out.push('');
  section('J');
  out.push(
    '## J. Timed robustness (denial-of-service checks)',
    '',
    'Each input is run through the whole batch pipeline. The test fails if it throws or takes longer than the budget.',
    'Budgets are deliberately loose so the tests are stable on slow CI machines. They catch catastrophic slow-downs, not small regressions.',
    '',
    '| ID | Case | Size | Budget |',
    '|---|---|---|---|',
    ...ROBUSTNESS_CASES.map((r) => `| ${r.id} | ${cell(r.name)} | ${r.size} | < ${r.budgetMs.toLocaleString('en-IN')} ms |`),
    '',
  );
  return out.join('\n');
}
