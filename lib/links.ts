/** Pure helpers for contact links (safe to use in client and server code). */
const digits = (s: string) => s.replace(/\D/g, '');

/** Normalises an Indian number to international digits (adds 91 to 10-digit numbers). */
export function intlDigits(phone: string): string {
  const d = digits(phone);
  return d.length === 10 ? `91${d}` : d;
}

export const telHref = (phone?: string) => (phone ? `tel:+${intlDigits(phone)}` : undefined);

export const whatsappHref = (number: string | undefined, message: string) =>
  number ? `https://wa.me/${intlDigits(number)}?text=${encodeURIComponent(message)}` : undefined;

export const GENERAL_ENQUIRY =
  'Hello Sir, I would like to enquire about tuition classes. Could you please share the available classes, batches and timings?';

export const courseEnquiry = (classLevel: string, subject: string, board: string) =>
  `Hello Sir, I would like to ask about ${classLevel} ${subject}${board ? ` (${board})` : ''}. Could you please share the batch timings and availability?`;

export const programmeEnquiry = (title: string) =>
  `Hello Sir, I would like to ask about ${title}. Could you please share the batch timings and availability?`;

export const NEET_ENQUIRY =
  'Hello Sir, I would like to ask about the NEET preparation batch. Could you please share the batch timings and availability?';

/** Google Maps directions: the verified pin link when set, otherwise the written address (no invented coordinates). */
export function directionsHref(c: { mapLink?: string; street?: string; locality?: string }): string | undefined {
  if (c.mapLink) return c.mapLink;
  const address = [c.street, c.locality, 'West Bengal', 'India'].filter(Boolean).join(', ');
  return c.street ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}` : undefined;
}
