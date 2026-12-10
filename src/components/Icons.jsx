// Minimal line icons for the cFMS-style rail and toolbar.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };

const make = (paths) =>
  function Icon({ size = 18 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden="true">
        {paths}
      </svg>
    );
  };

export const IconMenu = make(<path d="M4 6h16M4 12h16M4 18h16" />);
export const IconHome = make(<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>);
export const IconMap = make(<><rect x="3" y="4" width="18" height="16" rx="1" /><path d="M3 10h18M9 4v16M15 4v16" /></>);
export const IconRules = make(<><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>);
export const IconBox = make(<><path d="M3 7l9-4 9 4-9 4-9-4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></>);
export const IconTruck = make(<><rect x="2" y="7" width="12" height="9" /><path d="M14 10h4l3 3v3h-7" /><circle cx="6" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></>);
export const IconChart = make(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>);
export const IconDoc = make(<><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></>);
export const IconGear = make(<><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>);
export const IconSearch = make(<><circle cx="11" cy="11" r="6" /><path d="M20 20l-4-4" /></>);
export const IconRefresh = make(<><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 4v5h-5" /></>);
export const IconBell = make(<><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></>);
export const IconUser = make(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>);
export const IconLock = make(<><rect x="5" y="11" width="14" height="10" rx="1" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>);
export const IconCheck = make(<path d="M5 12l5 5 9-10" />);
export const IconArrowDown = make(<path d="M12 4v16M6 14l6 6 6-6" />);
export const IconSpark = make(<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>);
export const IconSend = make(<><path d="M4 12l16-8-6 16-2.5-6.5z" /><path d="M11.5 13.5L20 4" /></>);
export const IconWarn =make(<><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></>);
