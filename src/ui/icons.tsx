import type { SVGProps } from 'react';

/** Small inline icons (no icon library). Decorative by default: aria-hidden. */
type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps) => ({
  width: 16,
  height: 16,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  ...props,
});

export const ChevronIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M7.5 5l5 5-5 5" />
  </svg>
);

export const CheckIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="10" cy="10" r="8" />
    <path d="M6.5 10.2l2.4 2.4 4.6-4.8" />
  </svg>
);

export const WarnIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M10 2.8l7.6 13.4H2.4L10 2.8z" />
    <path d="M10 8v3.6M10 14.2v.1" />
  </svg>
);

export const CrossIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="10" cy="10" r="8" />
    <path d="M7.2 7.2l5.6 5.6M12.8 7.2l-5.6 5.6" />
  </svg>
);

export const InfoIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="10" cy="10" r="8" />
    <path d="M10 9v5M10 6.2v.1" />
  </svg>
);

export const LockIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="4" y="9" width="12" height="8.5" rx="2" />
    <path d="M7 9V6.5a3 3 0 016 0V9" />
  </svg>
);

export const DownloadIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M10 3v10M6 9.5l4 4 4-4M4 16.5h12" />
  </svg>
);

export const CopyIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="7" y="7" width="10" height="10" rx="2" />
    <path d="M13 7V5a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2" />
  </svg>
);

export const SparkIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M10 2.5v4M10 13.5v4M2.5 10h4M13.5 10h4M4.7 4.7l2.6 2.6M12.7 12.7l2.6 2.6M4.7 15.3l2.6-2.6M12.7 7.3l2.6-2.6" />
  </svg>
);
