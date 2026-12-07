import { describe, expect, it } from 'vitest';
import { can, PERMISSIONS, ROLES } from '@/lib/rbac/permissions';
import { csvCell } from '@/lib/csv';
import { renderMarkdown } from '@/lib/markdown';
import { sanitizeParams, EVENTS } from '@/lib/analytics/events';
import { enquirySchema } from '@/lib/enquiry-schema';
import { passwordProblem } from '@/lib/auth/password';
import { verifyTotp, newTotpSecret } from '@/lib/auth/totp';
import { showApproach } from '@/lib/visibility';
import { directionsHref } from '@/lib/links';
import { TOTP, Secret } from 'otpauth';

const on = { studentsEnabled: true };

describe('RBAC matrix (default deny)', () => {
  it('owner has every permission; unknown roles have none', () => {
    for (const p of PERMISSIONS) expect(can('owner', p, on)).toBe(true);
    for (const p of PERMISSIONS) expect(can('intruder' as never, p, on)).toBe(false);
    for (const p of PERMISSIONS) expect(can(null, p, on)).toBe(false);
  });
  it('editors never touch personal data or staff', () => {
    for (const p of ['enquiry:read', 'enquiry:export', 'student:read', 'student:write', 'user:manage', 'audit:read', 'settings:write', 'dpdp:manage'] as const)
      expect(can('editor', p, on)).toBe(false);
  });
  it('teachers are read-only and cannot see enquiries', () => {
    expect(can('teacher', 'student:read', on)).toBe(true);
    for (const p of PERMISSIONS.filter((x) => x !== 'student:read' && x !== 'course:read' && x !== 'dashboard:view')) expect(can('teacher', p, on)).toBe(false);
  });
  it('administrators can export only the limited column set', () => {
    expect(can('admin', 'enquiry:export', on)).toBe(true);
    expect(can('admin', 'enquiry:export_full', on)).toBe(false);
    expect(can('admin', 'user:manage', on)).toBe(false);
  });
  it('disabling the student module denies student:* to every role', () => {
    for (const r of ROLES) { expect(can(r, 'student:read', { studentsEnabled: false })).toBe(false); expect(can(r, 'student:write', { studentsEnabled: false })).toBe(false); }
  });
});

describe('CSV formula-injection protection', () => {
  it.each(['=1+1', '+SUM(A1)', '-2+3', '@cmd', '\t=x', '\r=x'])('neutralises %j', (v) => expect(csvCell(v).replace(/^"/, '').startsWith("'")).toBe(true));
  it('quotes commas, quotes and newlines', () => expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"'));
  it('leaves ordinary values alone', () => expect(csvCell('Class X')).toBe('Class X'));
});

describe('Markdown rendering is XSS-safe', () => {
  const payloads = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '[x](javascript:alert(1))', '[x](JAVASCRIPT:alert(1))',
    '[x](data:text/html;base64,PHNjcmlwdD4=)', '[x](vbscript:msgbox)', '<a href="javascript:alert(1)">x</a>', '![x](https://evil/x.png)',
    '<iframe src="https://evil"></iframe>', '<svg onload=alert(1)>',
  ];
  it.each(payloads)('neutralises %j', (p) => {
    const html = renderMarkdown(p);
    expect(html).not.toMatch(/<(script|img|iframe|svg)\b/i);          // no real tags, only escaped text
    expect(html).not.toMatch(/<[^>]+\son\w+\s*=/i);                    // no event-handler attributes inside tags
    expect(html).not.toMatch(/href="(javascript|data|vbscript):/i);
  });
  it('external links get rel=noopener noreferrer nofollow', () => {
    expect(renderMarkdown('[a](https://example.org)')).toContain('rel="noopener noreferrer nofollow"');
  });
});

describe('analytics never carries personal data', () => {
  it('drops every key outside the allow-list and unsafe values', () => {
    const out = sanitizeParams({ page_path: '/contact', student_name: 'Riya', phone: '9830012345', link_location: 'x y <z>', email: 'a@b.c' });
    expect(out).toEqual({ page_path: '/contact' });
  });
  it('has a fixed event list', () => expect([...EVENTS]).toEqual(['form_start', 'generate_lead', 'whatsapp_click', 'phone_click', 'map_click', 'view_classes']));
});

describe('enquiry validation', () => {
  const ok = { student_name: 'A', submitted_by: 'guardian', contact_phone: '98300 12345', programme: 'neet', class_level: 'Class 12', subject: 'Maths', mode: 'online', processing_ack: 'on' };
  it('accepts a minimal valid enquiry', () => expect(enquirySchema.safeParse(ok).success).toBe(true));
  it('requires acknowledgement of the privacy notice', () => expect(enquirySchema.safeParse({ ...ok, processing_ack: undefined }).success).toBe(false));
  it('rejects non-Indian-mobile numbers and oversize input', () => {
    expect(enquirySchema.safeParse({ ...ok, contact_phone: '12345' }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, message: 'x'.repeat(1001) }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, submitted_by: 'admin' }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, programme: 'jee' }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, programme: undefined }).success).toBe(false);
  });
});

describe('password policy (length + blocklist, no composition rules)', () => {
  it('requires 12+ characters and allows long passphrases', () => {
    expect(passwordProblem('short')).toMatch(/12/);
    expect(passwordProblem('a'.repeat(129))).toMatch(/128/);
    expect(passwordProblem('a quiet garden at dawn')).toBeNull();
  });
  it('blocks common passwords and the email name', () => {
    expect(passwordProblem('qwerty123456')).not.toBeNull();
    expect(passwordProblem('aaaaaaaaaaaaaa')).not.toBeNull();
    expect(passwordProblem('arijitganguly-2026', 'arijitganguly@example.in')).toMatch(/email/);
  });
});

describe('TOTP', () => {
  it('accepts the current code within ±1 step and rejects others', () => {
    const s = newTotpSecret();
    const t = new TOTP({ secret: Secret.fromBase32(s), digits: 6, period: 30, algorithm: 'SHA1' });
    const now = Date.now();
    const step = Math.floor(now / 30000);
    expect(verifyTotp(s, t.generate({ timestamp: now }), now)).toBe(step);
    expect(verifyTotp(s, t.generate({ timestamp: now - 30000 }), now)).toBe(step - 1);
    expect(verifyTotp(s, t.generate({ timestamp: now - 120000 }), now)).toBeNull();
    expect(verifyTotp(s, 'abcdef', now)).toBeNull();
  });
});

describe('publication rules', () => {
  it('teaching approach is hidden on the live site until Arijit Ganguly approves it', () => {
    expect(showApproach(false, true)).toBe(false);
    expect(showApproach(true, true)).toBe(true);
    expect(showApproach(false, false)).toBe(true); // visible in dev/staging for review
  });
  it('directions prefer the verified pin and never invent coordinates', () => {
    expect(directionsHref({ mapLink: 'https://maps.app.goo.gl/abc', street: 'x' })).toBe('https://maps.app.goo.gl/abc');
    const h = directionsHref({ street: '10/12 R.K.P. Deb Road', locality: 'Dakshineswar' })!;
    expect(h).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/);
    expect(h).not.toMatch(/@|ll=/);
    expect(directionsHref({})).toBeUndefined();
  });
});
