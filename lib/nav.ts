export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/programmes', label: 'Programmes' },
  { href: '/neet', label: 'NEET Preparation' },
  { href: '/teaching-approach', label: 'Teaching Approach' },
  { href: '/contact', label: 'Contact' },
];

/** Secondary links shown in the footer only. */
export const FOOTER_EXTRA = [
  { href: '/faq', label: 'FAQs' },
];

/** Navigation as published: the Teaching Approach link is omitted until the page is approved. */
export const navItems = (approachVisible: boolean) => NAV.filter((l) => approachVisible || l.href !== '/teaching-approach');
