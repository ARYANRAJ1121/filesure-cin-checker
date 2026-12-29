import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { checkBatch, checkIdentifier } from '../../domain';
import { safeCell, toDelimited } from './export/toDelimited';
import { fieldsFor, plainChars, segmentsFor } from './present';

const OPTS = { referenceYear: 2026 } as const;

const textbox = () => screen.getByRole('textbox', { name: /cins and llpins/i });
const results = () => screen.getByRole('list', { name: 'Results' });
/** Only the result cards, not the issue <li>s nested inside them. */
const cards = () => within(results()).getAllByRole('listitem').filter((li) => li.parentElement === results());

async function paste(text: string) {
  const user = userEvent.setup();
  await user.click(textbox());
  await user.paste(text);
  return user;
}

describe('Checker page', () => {
  it('shows pasted HTML and script as plain text, never as elements', () => {
    const { container } = render(<App />);
    const attack = ['<img src=x onerror="window.__pwned=1">', '<script>window.__pwned=1</script>', 'L17110MH<b>1973</b>PLC019786'];
    fireEvent.change(textbox(), { target: { value: attack.join('\n') } });
    const results = screen.getByRole('list', { name: 'Results' });
    expect(container.querySelectorAll('img, script, b, iframe')).toHaveLength(0);
    expect(within(results).getByText(attack[0] ?? '', { exact: false })).toBeInTheDocument();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it('teaches the CIN format on first load, with no results yet', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'What a CIN tells you' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Results' })).not.toBeInTheDocument();
  });

  it('decodes a pasted CIN', async () => {
    render(<App />);
    await paste('L17110MH1973PLC019786');
    const card = await within(await screen.findByRole('list', { name: 'Results' })).findByRole('listitem');
    expect(within(card).getByText('Valid format')).toBeInTheDocument();
    expect(within(card).getByText('Maharashtra')).toBeInTheDocument();
    expect(within(card).getByText('Public limited company')).toBeInTheDocument();
    expect(within(card).getByText('1973')).toBeInTheDocument();
  });

  it('points at the exact problem character', async () => {
    render(<App />);
    await paste('L1711OMH1973PLC019786');
    const card = (await screen.findAllByRole('listitem')).find((li) => within(li).queryByText('Not valid'));
    expect(card).toBeDefined();
    if (!card) return;
    expect(within(card).getByText(/Character 6 is “O”/)).toBeInTheDocument();
    expect(within(card).getByText(/Did you mean “0”\?/)).toBeInTheDocument();
  });

  it('says what an LLPIN does not contain', async () => {
    render(<App />);
    await paste('aab1234');
    await screen.findByRole('button', { name: /^Line 1:/ });
    expect(screen.getByText(/LLP \(LLPIN\)/)).toBeInTheDocument();
    expect(screen.getByText(/state, year and type aren’t part of an LLPIN/)).toBeInTheDocument();
    expect(screen.getByText('Not encoded')).toBeInTheDocument(); // in Details
    expect(screen.getByText(/added the hyphen/)).toBeInTheDocument();
  });

  it('gives a one-line plain-English summary and keeps the breakdown behind Details', async () => {
    render(<App />);
    await paste('L17110MH1973PLC019786');
    expect(await screen.findByText('Listed company · Maharashtra · incorporated 1973 · Public limited company')).toBeInTheDocument();
    const details = screen.getByText('Details').closest('details');
    expect(details).not.toHaveAttribute('open');
  });

  it('clicking “Line N” on a result selects that line in the input, to fix it in place', async () => {
    render(<App />);
    const user = await paste('L17110MH1973PLC019786\nL1711OMH1973PLC019786');
    await user.click(await screen.findByRole('button', { name: /^Line 2:/ }));
    const box = textbox() as HTMLTextAreaElement;
    expect(document.activeElement).toBe(box);
    expect(box.value.slice(box.selectionStart, box.selectionEnd)).toBe('L1711OMH1973PLC019786');
  });

  it('filters by status', async () => {
    render(<App />);
    const user = await paste('L17110MH1973PLC019786\nAAB-1234\nbad input\nU72200CG2020PTC123456');
    await screen.findByRole('list', { name: 'Results' });
    expect(cards()).toHaveLength(4);

    await user.click(screen.getByRole('button', { name: /not valid/i }));
    expect(cards()).toHaveLength(1);
    expect(screen.getByRole('button', { name: /not valid/i })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /^all/i }));
    expect(cards()).toHaveLength(4);
  });

  it('loads examples and clears them', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /try with examples/i }));
    expect((await screen.findAllByRole('listitem')).length).toBeGreaterThan(5);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(textbox()).toHaveValue('');
    expect(await screen.findByRole('heading', { name: 'What a CIN tells you' })).toBeInTheDocument();
  });

  it('pages long lists instead of drawing thousands of cards', async () => {
    render(<App />);
    // Set the value in one go: simulating 250 lines of typing only tests userEvent, not paging.
    fireEvent.change(textbox(), { target: { value: Array.from({ length: 250 }, (_, i) => `AAA-${String(1000 + i)}`).join('\n') } });
    await screen.findByRole('list', { name: 'Results' });
    expect(cards()).toHaveLength(100);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Show 100 more' }));
    expect(cards()).toHaveLength(200);
  }, 20_000); // jsdom drawing 200 cards is slow under coverage instrumentation, not in browsers

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<App />);
    await paste('L17110MH1973PLC019786\nL1711OMH1973PLC019786\nAAB-1234');
    await screen.findByRole('list', { name: 'Results' });
    const { violations } = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

describe('present (view model)', () => {
  it('shows no fields for a CIN that cannot be split', () => {
    expect(fieldsFor(checkIdentifier('U74999DL2017FTC31324', OPTS))).toEqual([]);
  });

  it('marks the bad character inside the right segment', () => {
    const segs = segmentsFor(checkIdentifier('L1711OMH1973PLC019786', OPTS));
    const industry = segs?.find((s) => s.name === 'industry');
    expect(industry?.flag).toBe('error');
    expect(industry?.chars.filter((c) => c.bad).map((c) => c.char)).toEqual(['O']);
  });

  it('flags an unrecognised state code as a warning on that segment', () => {
    const segs = segmentsFor(checkIdentifier('U72200CG2020PTC123456', OPTS));
    expect(segs?.find((s) => s.name === 'state')?.flag).toBe('warning');
  });

  it('keeps the hyphen of an invalid LLPIN and does not count it as a position', () => {
    const r = checkIdentifier('AA-1234', OPTS);
    expect(r.normalized.value).toBe('AA-1234');
    expect(plainChars(r).map((c) => c.position)).toEqual([1, 2, -1, 3, 4, 5, 6]);
  });
});

describe('CSV / TSV export', () => {
  it('neutralises spreadsheet formulas (CSV injection)', () => {
    expect(safeCell('=HYPERLINK("http://x")')).toBe(`'=HYPERLINK("http://x")`);
    expect(safeCell('+91')).toBe(`'+91`);
    expect(safeCell('L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786');
  });

  it('exports every result with the original input and the decoded facts', () => {
    const csv = toDelimited(checkBatch('L17110MH1973PLC019786\n=cmd', OPTS).results, ',');
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^Line,You entered,Checked as,Status/);
    expect(lines[1]).toContain('Maharashtra');
    expect(lines[1]).toContain('Public limited company');
    expect(lines[2]).toContain(`'=cmd`);
  });

  it('quotes cells that contain quotes', () => {
    const csv = toDelimited(checkBatch('AB"C', OPTS).results, ',');
    expect(csv.split('\r\n')[1]).toMatch(/^1,"AB""C",/);
  });

  it('uses tabs for clipboard output so it pastes into spreadsheet columns', () => {
    const tsv = toDelimited(checkBatch('L17110MH1973PLC019786', OPTS).results, '\t');
    expect(tsv.split('\r\n')[1]?.split('\t')[1]).toBe('L17110MH1973PLC019786');
  });
});

describe('lineRange (jump from a result to its line)', () => {
  it('finds lines across LF, CRLF and CR endings', async () => {
    const { lineRange } = await import('./input/selectLine');
    const text = 'AAA\r\nBBB\nCCC\rDDD';
    expect(['AAA', 'BBB', 'CCC', 'DDD'].map((_, i) => lineRange(text, i + 1)).map((r) => r && text.slice(r[0], r[1]))).toEqual([
      'AAA',
      'BBB',
      'CCC',
      'DDD',
    ]);
    expect(lineRange(text, 5)).toBeNull();
    expect(lineRange(text, 0)).toBeNull();
  });
});
