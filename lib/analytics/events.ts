/**
 * GA4 events. Only these event names and these parameter keys may ever be sent —
 * no names, phone numbers, messages or any other personal data.
 */
export const EVENTS = ['form_start', 'generate_lead', 'whatsapp_click', 'phone_click', 'map_click', 'view_classes'] as const;
export type AnalyticsEvent = (typeof EVENTS)[number];

const ALLOWED_PARAMS = new Set(['page_path', 'link_location']);
const SAFE_VALUE = /^[a-z0-9_/\-]{0,60}$/i;

export function sanitizeParams(params: Record<string, unknown> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (ALLOWED_PARAMS.has(k) && typeof v === 'string' && SAFE_VALUE.test(v)) out[k] = v;
  }
  return out;
}

export const isEvent = (e: string): e is AnalyticsEvent => (EVENTS as readonly string[]).includes(e);
