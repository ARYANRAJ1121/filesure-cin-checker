import { severityOf, type Issue } from '../../../domain';
import { formatIssue } from '../../../messages/formatIssue';
import { CrossIcon, InfoIcon, WarnIcon } from '../../../ui/icons';
import { ISSUE_TONE } from './tones';

const ICON = { error: CrossIcon, warning: WarnIcon, info: InfoIcon } as const;
const SR_PREFIX = { error: 'Problem: ', warning: 'Check: ', info: 'Note: ' } as const;
const ORDER = { error: 0, warning: 1, info: 2 } as const;

export function IssueList({ issues }: { readonly issues: readonly Issue[] }) {
  if (issues.length === 0) return null;
  const sorted = [...issues].sort((a, b) => ORDER[severityOf(a)] - ORDER[severityOf(b)]);
  return (
    <ul className="space-y-2">
      {sorted.map((issue, i) => {
        const severity = severityOf(issue);
        const Icon = ICON[severity];
        const { title, fix } = formatIssue(issue);
        return (
          <li key={`${issue.code}-${i}`} className={`flex gap-2 text-sm leading-snug ${ISSUE_TONE[severity]}`}>
            <Icon className="mt-0.5 shrink-0" />
            <span>
              <span className="sr-only">{SR_PREFIX[severity]}</span>
              <span className={severity === 'info' ? '' : 'font-medium'}>{title}</span>
              {fix && <span className="text-slate-600"> {fix}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
