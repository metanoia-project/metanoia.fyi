// Site map from docs/decisions/0007-site-sections-and-pages.md.
// `ready: false` pages render the "under construction" placeholder.

export const SECTIONS = [
  {
    id: 'docs',
    label: 'Docs',
    pages: [
      { path: '/docs', label: 'Whitepaper', ready: false },
      { path: '/docs/how-it-works', label: 'How it works', ready: false },
      { path: '/docs/values', label: 'Values & Philosophy', ready: false },
      { path: '/docs/terms', label: 'Terms of Use', ready: false },
      { path: '/docs/risks', label: 'Risk Disclaimer', ready: false },
      { path: '/docs/fees', label: 'Fees', ready: false },
      { path: '/docs/privacy', label: 'Privacy Policy', ready: false },
      { path: '/docs/shipping', label: 'Shipping & Returns', ready: false },
      { path: '/docs/roadmap', label: 'Roadmap', ready: false },
      { path: '/docs/faq', label: 'FAQ', ready: false },
      { path: '/docs/contracts', label: 'Smart contracts', ready: false },
      { path: '/docs/contact', label: 'Contact', ready: false },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    pages: [
      { path: '/profile', label: 'Profile', ready: true },
      { path: '/avatar', label: 'Avatar', ready: true },
      { path: '/notifications', label: 'Notifications', ready: false },
      { path: '/wallet', label: 'Wallet', ready: false },
      { path: '/items', label: 'My items', ready: false },
      { path: '/settings', label: 'Settings', ready: false },
    ],
  },
  {
    id: 'production',
    label: 'Production',
    pages: [
      { path: '/projects', label: 'Projects', ready: true },
      { path: '/tasks', label: 'Tasks', ready: true },
      { path: '/market', label: 'Marketplace', ready: false },
      { path: '/shipping', label: 'Shipping', ready: false },
    ],
  },
  {
    id: 'protocol',
    label: 'Protocol',
    pages: [
      { path: '/vote', label: 'Voting', ready: true },
      { path: '/protocol', label: 'Overview', ready: false },
      { path: '/treasury', label: 'Treasury', ready: false },
      { path: '/members', label: 'Members', ready: false },
      { path: '/roles', label: 'Roles', ready: true },
      { path: '/decisions', label: 'Decisions', ready: false },
    ],
  },
];

const SECTION_PREFIXES = {
  docs: ['/docs'],
  account: ['/profile', '/avatar', '/notifications', '/wallet', '/items', '/settings', '/join', '/role'],
  production: ['/projects', '/tasks', '/market', '/shipping'],
  protocol: ['/vote', '/protocol', '/treasury', '/members', '/roles', '/decisions'],
};

function matches(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(prefix + '/');
}

export function sectionOf(pathname) {
  if (pathname === '/') return SECTIONS.find((s) => s.id === 'production');
  const id = Object.keys(SECTION_PREFIXES).find((key) =>
    SECTION_PREFIXES[key].some((prefix) => matches(pathname, prefix)),
  );
  return SECTIONS.find((s) => s.id === id) || null;
}

export function pageOf(pathname) {
  for (const section of SECTIONS) {
    const page = section.pages.find((p) => p.path === pathname);
    if (page) return page;
  }
  return null;
}

export const PLACEHOLDERS = SECTIONS.flatMap((s) => s.pages.filter((p) => !p.ready));
