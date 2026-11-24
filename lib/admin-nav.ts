import type { Permission } from './rbac/permissions';

export const ADMIN_NAV: { group: string; items: { href: string; label: string; perm: Permission | null }[] }[] = [
  { group: 'Overview', items: [{ href: '/admin', label: 'Dashboard', perm: 'dashboard:view' }] },
  { group: 'Admissions', items: [
    { href: '/admin/enquiries', label: 'Enquiries', perm: 'enquiry:read' },
    { href: '/admin/students', label: 'Students', perm: 'student:read' },
    { href: '/admin/data-requests', label: 'Data requests', perm: 'dpdp:manage' },
  ] },
  { group: 'Teaching', items: [
    { href: '/admin/classes', label: 'Classes', perm: 'course:read' },
    { href: '/admin/batches', label: 'Batches', perm: 'course:read' },
  ] },
  { group: 'Website', items: [
    { href: '/admin/content', label: 'Content', perm: 'content:edit' },
    { href: '/admin/media', label: 'Photographs', perm: 'media:write' },
    { href: '/admin/testimonials', label: 'Testimonials', perm: 'testimonial:write' },
    { href: '/admin/faqs', label: 'FAQs', perm: 'faq:write' },
    { href: '/admin/notes', label: 'Notes', perm: 'notes:write' },
  ] },
  { group: 'System', items: [
    { href: '/admin/users', label: 'Staff', perm: 'user:manage' },
    { href: '/admin/audit-logs', label: 'Audit log', perm: 'audit:read' },
    { href: '/admin/settings', label: 'Settings', perm: 'settings:write' },
    { href: '/admin/sessions', label: 'My account & sessions', perm: null },
  ] },
];
