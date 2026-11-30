import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const base = (props: P) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  'aria-hidden': true,
  ...props,
});

export const IPlate = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
  </svg>
);
export const ICalendar = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5" width="17" height="15.5" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" />
  </svg>
);
export const IChart = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 20.5h17M6 17v-5M10.5 17V7M15 17v-7M19.5 17V4" />
  </svg>
);
export const ISliders = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <rect x="13" y="4.5" width="4" height="5" />
    <rect x="7" y="14.5" width="4" height="5" />
  </svg>
);
export const IPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4.5v15M4.5 12h15" />
  </svg>
);
export const IMinus = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 12h15" />
  </svg>
);
export const ICamera = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 7.5h4l1.5-2.5h6l1.5 2.5h4v12h-17z" />
    <circle cx="12" cy="13.2" r="3.6" />
  </svg>
);
export const IImage = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="4.5" width="17" height="15" />
    <path d="M3.5 16l5-5 4 4 2.5-2.5 5.5 5.5" />
    <circle cx="16" cy="8.8" r="1.4" />
  </svg>
);
export const IText = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 6h16M4 10.5h16M4 15h10M4 19.5h7" />
  </svg>
);
export const IBarcode = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 7V4.5H7M17 4.5h3.5V7M20.5 17v2.5H17M7 19.5H3.5V17M7.5 8v8M10 8v8M12.5 8v8M16.5 8v8M14.5 8v5" />
  </svg>
);
export const IPencil = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20l1-4.5L15.5 5 19 8.5 8.5 19z M13 7.5l3.5 3.5" />
  </svg>
);
export const IChevL = (p: P) => (
  <svg {...base(p)}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IChevR = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
export const IArrowR = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);
export const ITrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5M10.5 10v7M13.5 10v7" />
  </svg>
);
export const IStar = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 3.5l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.8l6-.7z" />
  </svg>
);
export const ISpark = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6.5 6.5l2.5 2.5M15 15l2.5 2.5M17.5 6.5L15 9M9 15l-2.5 2.5" />
  </svg>
);
export const IClose = (p: P) => (
  <svg {...base(p)}>
    <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />
  </svg>
);
export const IDown = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5v12M6.5 10l5.5 5.5 5.5-5.5M4 20.5h16" />
  </svg>
);
export const IUp = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 16V4M6.5 9.5L12 4l5.5 5.5M4 20.5h16" />
  </svg>
);
export const IClock = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7v5l3.5 2" />
  </svg>
);
