import type { ResultStatus } from '../../../domain';
import { STATUS_LABEL } from '../../../messages/labels';
import { CheckIcon, CrossIcon, WarnIcon } from '../../../ui/icons';
import { STATUS_TONE } from './tones';

const ICON = { valid: CheckIcon, warning: WarnIcon, invalid: CrossIcon } as const;

/** Status is always icon + text + colour, never colour alone (ARCHITECTURE.md F11). */
export function StatusBadge({ status }: { readonly status: ResultStatus }) {
  const Icon = ICON[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_TONE[status].badge}`}
    >
      <Icon className={STATUS_TONE[status].icon} />
      {STATUS_LABEL[status]}
    </span>
  );
}
