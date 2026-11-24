import { z } from 'zod';

/** Short labels stored with the enquiry ("NEET · Class 12"). */
export const PROGRAMME_LABEL: Record<'school' | 'higher-secondary' | 'neet' | 'undergraduate', string> = {
  school: 'Classes VI–X', 'higher-secondary': 'Classes XI–XII', neet: 'NEET', undergraduate: 'Undergraduate',
};

export const INDIAN_PHONE = /^(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;

/** Public enquiry form. Collects only what is needed to reply about classes. */
export const enquirySchema = z.object({
  student_name: z.string().trim().min(1, 'Enter the student’s name').max(120),
  submitted_by: z.enum(['guardian', 'student'], { error: 'Select who is sending this enquiry' }),
  contact_phone: z.string().trim().regex(INDIAN_PHONE, 'Enter a 10-digit mobile number, like 98300 12345'),
  programme: z.enum(['school', 'higher-secondary', 'neet', 'undergraduate'], { error: 'Select a programme' }),
  class_level: z.string().trim().min(1, 'Enter the class or course').max(40),
  subject: z.string().trim().min(1, 'Enter the subject').max(120),
  mode: z.enum(['offline', 'online', 'either']).default('either'),
  message: z.string().trim().max(1000, 'Message must be 1000 characters or fewer').default(''),
  processing_ack: z.literal('on', { error: 'Confirm that you have read how these details will be used' }),
  marketing_consent: z.literal('on').optional(),
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const normalisePhone = (p: string) => {
  const d = p.replace(/\D/g, '');
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : `+${d.slice(0, 2)} ${d.slice(2, 7)} ${d.slice(7)}`;
};

export type EnquiryState =
  | { status: 'idle' }
  | { status: 'error'; message: string; fields?: Partial<Record<keyof EnquiryInput, string>>; values?: Record<string, string> }
  | { status: 'ok'; reference: string | null };
