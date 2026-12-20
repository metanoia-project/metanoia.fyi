// Site map from docs/decisions/0007-site-sections-and-pages.md.
// `ready: false` pages render the "under construction" placeholder.

export const SECTIONS = [
  {
    id: 'docs',
    label: 'Docs',
    pages: [
      { path: '/docs', label: 'Whitepaper', group: 'project', ready: true },
      { path: '/docs/how-it-works', label: 'How it works', group: 'project', ready: false },
      { path: '/docs/values', label: 'Values & Philosophy', group: 'project', ready: true },
      { path: '/docs/terms', label: 'Terms of Use', group: 'legal', ready: false },
      { path: '/docs/risks', label: 'Risk Disclaimer', group: 'legal', ready: false },
      { path: '/docs/fees', label: 'Fees', group: 'legal', ready: false },
      { path: '/docs/privacy', label: 'Privacy Policy', group: 'legal', ready: false },
      { path: '/docs/shipping', label: 'Shipping & Returns', group: 'legal', ready: false },
      { path: '/docs/roadmap', label: 'Roadmap', group: 'project', ready: true },
      { path: '/docs/faq', label: 'FAQ', group: 'project', ready: false },
      { path: '/docs/contracts', label: 'Smart contracts', group: 'project', ready: false },
      { path: '/docs/contact', label: 'Contact', group: 'project', ready: false },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    pages: [
      { path: '/profile', label: 'Profile', ready: true },
      { path: '/room', label: 'Edit room', ready: true },
      { path: '/avatar', label: 'Avatar', ready: true },
      { path: '/notifications', label: 'Notifications', ready: true },
      { path: '/wallet', label: 'Wallet', ready: true },
      { path: '/items', label: 'My items', ready: true },
      { path: '/settings', label: 'Settings', ready: true },
    ],
  },
  {
    id: 'protocol',
    label: 'Protocol',
    pages: [
      { path: '/vote', label: 'Voting', ready: true },
      { path: '/protocol', label: 'Overview', ready: true },
      { path: '/treasury', label: 'Treasury', ready: true },
      { path: '/members', label: 'Members', ready: true },
      { path: '/roles', label: 'Roles', ready: true },
      { path: '/avatar-playground', label: 'Avatar Playground', ready: true },
      { path: '/decisions', label: 'Decisions', ready: false },
    ],
  },
  {
    id: 'production',
    label: 'Production',
    pages: [
      { path: '/projects', label: 'Projects', ready: true },
      { path: '/tasks', label: 'Tasks', ready: true },
    ],
  },
  {
    id: 'shop',
    label: 'Shop',
    pages: [
      { path: '/market', label: 'Marketplace', ready: true },
      { path: '/shipping', label: 'Shipping', ready: false },
    ],
  },
  {
    id: 'art',
    label: 'Art',
    pages: [
      { path: '/iacta', label: 'Iacta', ready: true },
      { path: '/sonus', label: 'Sonus', ready: true },
      { path: '/anima', label: 'Anima', ready: true },
    ],
  },
];

const SECTION_PREFIXES = {
  docs: ['/docs'],
  account: ['/profile', '/room', '/avatar', '/notifications', '/wallet', '/items', '/settings', '/join', '/role'],
  production: ['/projects', '/tasks'],
  shop: ['/market', '/shipping'],
  art: ['/iacta', '/sonus', '/anima'],
  protocol: ['/vote', '/protocol', '/treasury', '/members', '/roles', '/decisions', '/avatar-playground'],
};

function matches(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(prefix + '/');
}

export function sectionOf(pathname) {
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

// Docs live in the footer (decision 0008); the header shows the other three.
export const HEADER_SECTIONS = SECTIONS.filter((s) => s.id !== 'docs');

export const FOOTER_COLUMNS = [
  { title: 'Metanoia', group: 'project' },
  { title: 'Legal', group: 'legal' },
].map((col) => ({
  ...col,
  pages: SECTIONS.find((s) => s.id === 'docs').pages.filter((p) => p.group === col.group),
}));

export const PLACEHOLDERS = SECTIONS.flatMap((s) => s.pages.filter((p) => !p.ready));
