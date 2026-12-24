export function LogoMark({ size = 40, title = "HandsOff.ai" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={title}
      className="ho-logo-mark"
    >
      <rect width="64" height="64" rx="16" fill="#090B10" />
      <path d="M18 16h10c8.837 0 16 7.163 16 16v16H34V32c0-3.314-2.686-6-6-6h-10V16Z" fill="#4AAA27" />
      <path d="M46 48H36c-8.837 0-16-7.163-16-16V16h10v16c0 3.314 2.686 6 6 6h10v10Z" fill="#3CB043" />
      <circle cx="46" cy="18" r="5" fill="#FFFFFF" />
      <circle cx="46" cy="18" r="2.4" fill="#4AAA27" />
    </svg>
  );
}

export function Wordmark({ compact = false }) {
  return (
    <span className={`ho-wordmark${compact ? " compact" : ""}`}>
      HandsOff<span>.ai</span>
    </span>
  );
}

const ICONS = {
  inbox: (
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H10l-4 3.2V16H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" />
    </>
  ),
  contacts: (
    <>
      <circle cx="9" cy="9" r="3" />
      <path d="M3.5 18c.6-3 2.8-4.5 5.5-4.5S14 15 14.5 18" />
      <circle cx="16.5" cy="9.5" r="2.3" />
      <path d="M15 18c.4-2 1.7-3.2 3.6-3.5" />
    </>
  ),
  campaigns: (
    <>
      <path d="M4 10.5 18 5v14L4 13.5v-3Z" />
      <path d="M8 14.2V19" />
    </>
  ),
  templates: (
    <>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M8 9h8M8 12.5h8M8 16h5" />
    </>
  ),
  ai_agent: (
    <>
      <path d="M12 3.5 13.7 8l4.8.4-3.6 3.1 1.1 4.7L12 13.8 7.99 16.2l1.1-4.7L5.5 8.4 10.3 8 12 3.5Z" />
    </>
  ),
  people: (
    <>
      <circle cx="12" cy="8.5" r="3" />
      <path d="M5.5 19c.8-3.4 3.2-5 6.5-5s5.7 1.6 6.5 5" />
    </>
  ),
  chatbox: (
    <>
      <rect x="7" y="3.5" width="10" height="17" rx="2.2" />
      <path d="M10.5 17.5h3" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6.1 6.1l1.6 1.6M16.3 16.3l1.6 1.6M17.9 6.1l-1.6 1.6M7.7 16.3l-1.6 1.6" />
    </>
  ),
  reminders: (
    <>
      <path d="M12 4.5a5.5 5.5 0 0 1 5.5 5.5c0 4.2 1.5 5.5 1.5 5.5H5s1.5-1.3 1.5-5.5A5.5 5.5 0 0 1 12 4.5Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  analytics: (
    <>
      <path d="M5 18V11M10 18V7M15 18v-5M20 18V9" />
    </>
  ),
  more: (
    <>
      <circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  logout: (
    <>
      <path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10" />
      <path d="M10 12h9M16 8.5 19.5 12 16 15.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="5.5" />
      <path d="M15.5 15.5 20 20" />
    </>
  ),
};

export function NavIcon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="ho-nav-icon"
    >
      {ICONS[name] || ICONS.inbox}
    </svg>
  );
}
