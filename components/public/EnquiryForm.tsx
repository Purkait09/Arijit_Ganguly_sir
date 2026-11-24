'use client';
import Link from 'next/link';
import Script from 'next/script';
import { useActionState, useEffect, useRef, useState } from 'react';
import { submitEnquiry } from '@/lib/actions/enquiry';
import type { EnquiryState } from '@/lib/enquiry-schema';
import { courseEnquiry, whatsappHref } from '@/lib/links';
import { track } from './Analytics';
import { Icon } from './Icon';

const TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Error summary order follows the form; each entry links to the field (or first radio) it refers to. */
const FIELD_ORDER = ['submitted_by', 'student_name', 'programme', 'class_level', 'subject', 'contact_phone', 'message', 'processing_ack'];
const FIELD_TARGET: Record<string, string> = {
  submitted_by: 'f-by-guardian', student_name: 'f-name', programme: 'f-prog-school', class_level: 'f-class',
  subject: 'f-subject', contact_phone: 'f-phone', message: 'f-msg', processing_ack: 'f-ack',
};

export function EnquiryForm({ programmes, whatsapp }: { programmes: { id: string; title: string }[]; whatsapp?: string }) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, { status: 'idle' });
  const [startedAt] = useState(() => Date.now());
  const started = useRef(false);
  const statusRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Static page: preselect a programme from ?programme=… after hydration (e.g. links from the NEET page).
  useEffect(() => {
    const p = new URLSearchParams(location.search).get('programme');
    const el = p && /^[a-z-]{2,20}$/.test(p) ? document.getElementById(`f-prog-${p}`) as HTMLInputElement | null : null;
    if (el) el.checked = true;
  }, []);

  useEffect(() => {
    if (state.status === 'ok') { statusRef.current?.focus(); if (state.reference) track('generate_lead', { link_location: 'contact_form' }); }
    if (state.status === 'error') summaryRef.current?.focus(); // GOV.UK pattern: focus the error summary
  }, [state]);

  if (state.status === 'ok') {
    return (
      <div className="confirm" ref={statusRef} tabIndex={-1} role="status">
        <h2>Thank you — your enquiry has been received.</h2>
        {state.reference && <p className="ref">{state.reference}</p>}
        <p>Please keep this reference. Sir will reply on the number you provided with the classes and batch timings that are available.</p>
      </div>
    );
  }

  const err = state.status === 'error' ? state.fields ?? {} : {};
  const val = state.status === 'error' ? state.values ?? {} : {};
  const a = (k: string) => ({ 'aria-invalid': err[k as keyof typeof err] ? true : undefined, 'aria-describedby': err[k as keyof typeof err] ? `e-${k}` : undefined });
  const E = ({ k }: { k: string }) => err[k as keyof typeof err] ? <p className="err" id={`e-${k}`}><span className="visually-hidden">Error: </span>{err[k as keyof typeof err]}</p> : null;

  const sendWhatsApp = () => {
    const f = formRef.current;
    if (!f) return;
    const g = (n: string) => (new FormData(f).get(n) ?? '').toString().trim();
    const href = whatsappHref(whatsapp, `${courseEnquiry(g('class_level') || 'a class', g('subject') || '', '')}\n\nStudent: ${g('student_name')}`);
    if (href) window.open(href, '_blank', 'noopener');
  };

  return (
    <form ref={formRef} className="enquiry" action={action} noValidate
          onInput={() => { if (!started.current) { started.current = true; track('form_start', { link_location: 'contact_form' }); } }}>
      <input type="hidden" name="started_at" value={startedAt} />
      <div className="hp" aria-hidden="true"><label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>

      {state.status === 'error' && (
        <div className="error-summary" ref={summaryRef} tabIndex={-1} role="alert" aria-labelledby="es-title">
          <h2 id="es-title">{Object.keys(err).length ? 'There is a problem' : state.message}</h2>
          {Object.keys(err).length > 0 && (
            <ul>
              {FIELD_ORDER.filter((k) => err[k as keyof typeof err]).map((k) => (
                <li key={k}><a href={`#${FIELD_TARGET[k] ?? `f-${k}`}`} onClick={(e) => { e.preventDefault(); document.getElementById(FIELD_TARGET[k] ?? '')?.focus(); }}>{err[k as keyof typeof err]}</a></li>
              ))}
            </ul>
          )}
        </div>
      )}

      <fieldset className="field">
        <legend>Who is sending this enquiry?</legend>
        <div className="choices">
          {[['guardian', 'Parent / guardian'], ['student', 'Student (18 or over)']].map(([v, l], i) => (
            <label className="choice" key={v}><input type="radio" id={`f-by-${v}`} name="submitted_by" value={v} defaultChecked={(val.submitted_by ?? 'guardian') === v || (!val.submitted_by && i === 0)} /><span>{l}</span></label>
          ))}
        </div>
        <p className="hint">If the student is under 18, please ask a parent or guardian to send the enquiry.</p>
      </fieldset>

      <div className="field">
        <label htmlFor="f-name">Student’s name</label>
        <input id="f-name" name="student_name" type="text" autoComplete="off" required maxLength={120} defaultValue={val.student_name} {...a('student_name')} />
        <E k="student_name" />
      </div>
      <fieldset className="field">
        <legend>Programme</legend>
        <div className="choices">
          {programmes.map((p) => (
            <label className="choice" key={p.id}>
              <input type="radio" name="programme" id={`f-prog-${p.id}`} value={p.id} required defaultChecked={val.programme === p.id} {...a('programme')} />
              <span>{p.title}</span>
            </label>
          ))}
        </div>
        <E k="programme" />
      </fieldset>
      <div className="form-row">
        <div className="field">
          <label htmlFor="f-class">Class or course</label>
          <input id="f-class" name="class_level" type="text" placeholder="e.g. Class 8, or BCA semester 3" required maxLength={40} defaultValue={val.class_level} {...a('class_level')} />
          <E k="class_level" />
        </div>
        <div className="field">
          <label htmlFor="f-subject">Subject of interest</label>
          <input id="f-subject" name="subject" type="text" required maxLength={120} defaultValue={val.subject} {...a('subject')} />
          <E k="subject" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="f-phone">Contact number <span className="opt">(parent / guardian, or adult student)</span></label>
        <input id="f-phone" name="contact_phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={16} defaultValue={val.contact_phone} {...a('contact_phone')} />
        <E k="contact_phone" />
      </div>
      <fieldset className="field">
        <legend>Preferred class mode</legend>
        <div className="choices">
          {[['offline', 'Offline'], ['online', 'Online'], ['either', 'Either']].map(([v, l]) => (
            <label className="choice" key={v}><input type="radio" name="mode" value={v} defaultChecked={(val.mode || 'either') === v} /><span>{l}</span></label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="f-msg">Anything else <span className="opt">(optional)</span></label>
        <textarea id="f-msg" name="message" rows={3} maxLength={1000} defaultValue={val.message} {...a('message')} />
        <E k="message" />
      </div>

      <div className="notice">
        Your details are used only to reply to this enquiry and arrange classes, and are kept as described in the <Link href="/privacy">privacy policy</Link>.
      </div>
      <label className="check"><input type="checkbox" id="f-ack" name="processing_ack" required {...a('processing_ack')} /><span>I have read how these details will be used.</span></label>
      <E k="processing_ack" />
      <label className="check"><input type="checkbox" name="marketing_consent" /><span>Optional: let me know about new batches in future. You can withdraw this at any time.</span></label>

      {TURNSTILE && (<><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer /><div className="cf-turnstile" data-sitekey={TURNSTILE} /></>)}

      <div className="form-actions">
        <button type="submit" className="btn" disabled={pending}>{pending ? 'Sending…' : 'Send enquiry'}</button>
        {whatsapp && <button type="button" className="btn btn-outline" onClick={sendWhatsApp} data-track="whatsapp_click"><Icon name="whatsapp" />Ask on WhatsApp instead</button>}
      </div>
    </form>
  );
}
