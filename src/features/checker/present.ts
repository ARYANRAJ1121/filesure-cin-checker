import {
  CIN_SEGMENTS,
  LLPIN_SEGMENTS,
  positionOf,
  segmentOf,
  severityOf,
  type CheckResult,
  type CinResult,
  type Decoded,
  type SegmentName,
  type SegmentSpec,
  type Severity,
} from '../../domain';
import { SEGMENT_SHORT } from '../../messages/labels';

/**
 * Pure view-model mapping: CheckResult → what a card shows.
 * Keeps components free of domain branching (ARCHITECTURE.md P7). Unit-tested without React.
 */

export interface Field {
  readonly label: string;
  readonly value: string;
  readonly detail: string | null;
  /** "absent" = the identifier doesn't carry this fact (LLPIN). "unknown" = couldn't be read. */
  readonly tone: 'normal' | 'absent' | 'unknown';
}

export interface SegmentChar {
  readonly char: string;
  readonly position: number;
  readonly bad: boolean;
}

export interface SegmentView {
  readonly name: SegmentName;
  readonly label: string;
  readonly chars: readonly SegmentChar[];
  readonly flag: Severity | null;
}

const SEPARATOR = /[-./_]/;

const field = (label: string, value: string, detail: string | null = null, tone: Field['tone'] = 'normal'): Field => ({
  label,
  value,
  detail,
  tone,
});

const UNREADABLE = (label: string): Field => field(label, '—', 'Couldn’t be read', 'unknown');

function fromDecoded<T>(label: string, d: Decoded<T>, show: (v: T) => [string, string | null]): Field {
  if (d.status === 'decoded') {
    const [value, detail] = show(d.value);
    return field(label, value, detail);
  }
  if (d.status === 'unrecognised') return field(label, d.raw, 'Code not recognised', 'unknown');
  return UNREADABLE(label);
}

function cinFields(r: CinResult): Field[] {
  const d = r.decoded;
  return [
    field('Entity', 'Company'),
    fromDecoded('Listing', d.listing, (v) => [v === 'listed' ? 'Listed' : 'Unlisted', null]),
    fromDecoded('State', d.roc, (v) => [v.state, v.roc ?? (v.era === 'legacy' ? `Older code ${v.code}` : null)]),
    fromDecoded('Incorporated', d.year, (v) => [String(v), null]),
    fromDecoded('Company type', d.companyType, (v) => [v.label, v.code]),
    fromDecoded('Industry code', d.industryCode, (v) => [v, 'NIC code at registration']),
  ];
}

const LLPIN_FIELDS: readonly Field[] = [
  field('Entity', 'LLP', 'Limited liability partnership'),
  field('Listing', 'Not listed', 'LLPs have no shares to list', 'absent'),
  field('State and year', 'Not encoded', 'An LLPIN is a serial number only', 'absent'),
  field('Type', 'LLP', 'Not a company'),
];

/**
 * One plain-English line with the answers the user came for: listed or not, state, year, type.
 * Only for numbers whose format is valid (fully or "needs review"): for an invalid number the
 * decoded parts can't be trusted, so they stay inside Details.
 */
export function summaryFor(r: CheckResult): string | null {
  if (r.status === 'invalid') return null;
  if (r.kind === 'LLPIN') return 'LLP · not listed · state, year and type aren’t part of an LLPIN';
  if (r.kind !== 'CIN' || !r.segments) return null;
  const d = r.decoded;
  const listing = d.listing.status === 'decoded' ? (d.listing.value === 'listed' ? 'Listed company' : 'Unlisted company') : 'Company';
  const state =
    d.roc.status === 'decoded' ? d.roc.value.state : d.roc.status === 'unrecognised' ? `state code ${d.roc.raw} not recognised` : null;
  const year = d.year.status === 'decoded' ? `incorporated ${String(d.year.value)}` : null;
  const type =
    d.companyType.status === 'decoded'
      ? d.companyType.value.label
      : d.companyType.status === 'unrecognised'
        ? `type code ${d.companyType.raw} not recognised`
        : null;
  return [listing, state, year, type].filter((p): p is string => p !== null).join(' · ');
}

export function fieldsFor(r: CheckResult): readonly Field[] {
  // A CIN of the wrong length can't be split into parts, so there is nothing to show.
  if (r.kind === 'CIN') return r.segments ? cinFields(r) : [];
  if (r.kind === 'LLPIN') return r.status === 'invalid' ? [] : LLPIN_FIELDS;
  return [];
}

/** Severity per segment and the set of bad character positions, from the issues. */
function flags(r: CheckResult) {
  const bySegment = new Map<SegmentName, Severity>();
  const badPositions = new Set<number>();
  const rank: Record<Severity, number> = { info: 0, warning: 1, error: 2 };
  for (const issue of r.issues) {
    const pos = positionOf(issue);
    if (pos !== null) badPositions.add(pos);
    const seg = segmentOf(issue);
    const sev = severityOf(issue);
    if (seg && sev !== 'info') {
      const prev = bySegment.get(seg);
      if (!prev || rank[sev] > rank[prev]) bySegment.set(seg, sev);
    }
  }
  return { bySegment, badPositions };
}

function sliceInto(value: string, specs: readonly SegmentSpec[], r: CheckResult): SegmentView[] {
  const cs = Array.from(value);
  const { bySegment, badPositions } = flags(r);
  return specs.map((spec) => {
    const chars = cs.slice(spec.start - 1, spec.start - 1 + spec.length).map((char, i) => {
      const position = spec.start + i;
      return { char, position, bad: badPositions.has(position) };
    });
    const flag = chars.some((c) => c.bad) ? 'error' : (bySegment.get(spec.name) ?? null);
    return { name: spec.name, label: SEGMENT_SHORT[spec.name], chars, flag };
  });
}

/**
 * Segment strip for the card: the six coloured CIN parts (or the two LLPIN parts).
 * Returns null when the length is wrong. The card then shows the plain string with bad
 * characters highlighted instead.
 */
export function segmentsFor(r: CheckResult): readonly SegmentView[] | null {
  if (r.kind === 'CIN' && r.segments) return sliceInto(r.normalized.value, CIN_SEGMENTS, r);
  if (r.kind === 'LLPIN') {
    const compact = r.normalized.value.replace(SEPARATOR, '');
    if (Array.from(compact).length === 7) return sliceInto(compact, LLPIN_SEGMENTS, r);
  }
  return null;
}

/**
 * For identifiers we can't segment: each character, with problem characters marked.
 * LLPIN positions are counted without the hyphen ("AA-1234": character 3 is "1"), matching
 * how the domain validates them. So separators are shown but never counted or marked.
 */
export function plainChars(r: CheckResult): readonly SegmentChar[] {
  const { badPositions } = flags(r);
  const skipSeparators = r.kind === 'LLPIN';
  let position = 0;
  return Array.from(r.normalized.value).map((char) => {
    if (skipSeparators && SEPARATOR.test(char)) return { char, position: -1, bad: false };
    position++;
    return { char, position, bad: badPositions.has(position) };
  });
}
