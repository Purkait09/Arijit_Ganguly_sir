/**
 * Role → permission matrix. Default deny: a permission not listed for a role is refused.
 * Server code must call requirePermission()/can() for every private read and write —
 * hiding navigation items in the UI is cosmetic only.
 */
export const ROLES = ['owner', 'admin', 'editor', 'teacher'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  'dashboard:view',
  'enquiry:read', 'enquiry:update', 'enquiry:export', 'enquiry:export_full', 'enquiry:delete',
  'student:read', 'student:write',
  'course:read', 'course:write',
  'content:edit', 'content:publish',
  'media:write', 'testimonial:write', 'faq:write', 'notes:write', 'notes:review',
  'user:manage', 'audit:read', 'settings:write', 'session:manage_all', 'dpdp:manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const MATRIX: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: [
    'dashboard:view',
    'enquiry:read', 'enquiry:update', 'enquiry:export',
    'student:read', 'student:write',
    'course:read', 'course:write',
    'audit:read', 'dpdp:manage',
  ],
  editor: [
    'dashboard:view',
    'course:read', 'course:write',
    'content:edit', 'content:publish',
    'media:write', 'testimonial:write', 'faq:write', 'notes:write', 'notes:review',
  ],
  // Teachers see only students in batches explicitly assigned to them (enforced again by RLS).
  teacher: ['dashboard:view', 'student:read', 'course:read'],
};

export interface PermissionContext {
  /** Settings toggle: when false, every student:* permission is refused for every role. */
  studentsEnabled: boolean;
}

export function can(role: Role | null | undefined, perm: Permission, ctx: PermissionContext): boolean {
  if (!role || !(role in MATRIX)) return false;
  if (perm.startsWith('student:') && !ctx.studentsEnabled) return false;
  return MATRIX[role].includes(perm);
}
