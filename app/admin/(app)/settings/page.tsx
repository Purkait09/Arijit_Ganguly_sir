import { Fragment } from 'react';
import { requirePagePermission } from '@/lib/auth/current';
import { withRole } from '@/lib/db';
import { readSettings } from '@/lib/settings';
import { saveSettings } from '@/lib/actions/system';
import { ActionForm } from '@/components/admin/ActionForm';
import { PageHead } from '@/components/admin/ui';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const u = await requirePagePermission('settings:write');
  const s = await withRole(u.role, u.userId, readSettings);
  const env = {
    'Email delivery': process.env.EMAIL_PROVIDER === 'resend' ? 'Resend (configured)' : 'Console only — emails are not delivered',
    'Media storage': process.env.STORAGE_PROVIDER === 'supabase' ? 'Supabase Storage' : 'Local disk (development only)',
    'Spam protection': process.env.TURNSTILE_SECRET_KEY ? 'Honeypot + rate limit + Turnstile' : 'Honeypot + rate limit',
    'Google Analytics': process.env.NEXT_PUBLIC_GA_ID ? 'Configured (loads only with visitor consent)' : 'Not configured',
    'Environment': process.env.APP_ENV ?? 'development',
  };
  return (
    <>
      <PageHead title="Settings" sub="Owner-only operational settings. Contact details and page text are edited under Content." />
      <div className="grid-2">
        <section className="panel">
          <ActionForm action={saveSettings} submit="Save settings">
            <label className="chk"><input type="checkbox" name="students_enabled" defaultChecked={s.studentsEnabled} />Student records module enabled</label>
            <span className="hint">When off, student pages and data are hidden from every role, including the owner.</span>
            <div className="row">
              <div className="fld"><label htmlFor="rs">Delete spam after (days)</label><input id="rs" type="number" name="retention_spam_days" min={1} max={365} defaultValue={s.retentionSpamDays} /></div>
              <div className="fld"><label htmlFor="rc">Delete closed enquiries after (months)</label><input id="rc" type="number" name="retention_closed_months" min={1} max={120} defaultValue={s.retentionClosedMonths} /></div>
            </div>
            <div className="fld"><label htmlFor="pv">Privacy notice version</label><input id="pv" name="privacy_notice_version" defaultValue={s.privacyNoticeVersion} maxLength={40} /><span className="hint">Change this whenever the privacy policy changes. Each enquiry records the version shown.</span></div>
            <label className="chk"><input type="checkbox" name="legal_reviewed" defaultChecked={s.legalReviewed} />The privacy policy and terms have been reviewed by a legal adviser</label>
          </ActionForm>
        </section>
        <section className="panel">
          <h2>Server configuration</h2>
          <p className="hint">Set through environment variables on the hosting platform — never in this panel.</p>
          <dl className="dl">{Object.entries(env).map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
        </section>
      </div>
    </>
  );
}
