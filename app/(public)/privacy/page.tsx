import Link from 'next/link';
import { getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { Todo } from '@/components/public/T';
import { PageHero } from '@/components/public/PageHero';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('privacy', '/privacy');

export default async function Privacy() {
  const site = await getSite();
  const { settings: s, contact: c, todo, identity } = site;
  return (
    <>
      <Crumbs items={[{ name: 'Privacy Policy', path: '/privacy' }]} />
      <PageHero label="Privacy" title="Privacy policy" model="benzene"
        intro="How personal data sent through this website is collected, used and protected, in line with the Digital Personal Data Protection Act, 2023." />
      <section className="doc">
      <div className="container">
        <p className="muted">Notice version {s.privacyNoticeVersion}</p>
        {!s.legalReviewed && todo && <p className="draft-banner"><span className="todo">Draft — to be reviewed by a legal adviser before launch</span></p>}
        <div className="prose">
          <p>
            This notice explains how {identity.centreName ?? 'Arijit Ganguly’s tuition classes'} (“we”) collects and uses personal
            data through this website, in line with the Digital Personal Data Protection Act, 2023 and the rules made under it.
          </p>

          <h2>What we collect, and why</h2>
          <p>When you send an enquiry we collect only what we need to reply and to arrange classes:</p>
          <ul>
            <li>the student’s name, class and the subject of interest;</li>
            <li>a contact number for the parent or guardian (or for a student aged 18 or over);</li>
            <li>the preferred mode of classes and anything you choose to write in the message box;</li>
            <li>a record that you read this notice, and whether you separately agreed to hear about future batches.</li>
          </ul>
          <p>
            We do not ask for dates of birth, residential addresses, identity documents, examination documents or photographs
            through this website. If a student joins, we keep a short enrolment record (name, class, board, subjects, batch,
            guardian contact number and admission date) to run the classes.
          </p>

          <h2>Children’s information</h2>
          <p>
            Enquiries about students under 18 should be sent by a parent or guardian. Where a student is a child, we act on the
            parent or guardian’s behalf and use the student’s details only to provide tuition. We do not track children for
            advertising or build behavioural profiles.
          </p>

          <h2>How long we keep it</h2>
          <ul>
            <li>Enquiries marked as spam are deleted after {s.retentionSpamDays} days.</li>
            <li>Enquiries that do not lead to enrolment are deleted or anonymised {s.retentionClosedMonths} months after they are closed.</li>
            <li>Enrolment records are kept while the student attends and for a limited period afterwards for fee and academic records.</li>
          </ul>

          <h2>Who can see it</h2>
          <p>
            Only Arijit Ganguly and authorised staff, each with access limited to what their role needs. Our website and database are
            hosted by service providers (currently Vercel and Supabase, with data stored in Mumbai, India) who process data only on our
            instructions. We do not sell personal data or share it for advertising.
          </p>

          <h2>Website analytics</h2>
          <p>
            If you allow it, we use Google Analytics to count visits and see which pages are useful. We never send names, phone numbers,
            enquiry details or any other personal information to Google Analytics. You can decline, and the site works the same way.
          </p>

          <h2>Your rights</h2>
          <p>You may ask us to:</p>
          <ul>
            <li>tell you what personal data we hold about you or your child, and how it is used;</li>
            <li>correct or update it;</li>
            <li>erase it, where we no longer need it to provide classes or to meet legal obligations;</li>
            <li>withdraw consent to hearing about future batches, at any time;</li>
            <li>nominate another person to exercise these rights in the event of death or incapacity.</li>
          </ul>
          <p>
            Please quote your enquiry reference (for example AGS-2026-00012) if you have one. We will respond within a reasonable time
            and in any case within the period required by law.
          </p>

          <h2>Contact and grievances</h2>
          <p>
            For any privacy question, request or complaint, contact us
            {c.email && <> at <a href={`mailto:${c.email}`}>{c.email}</a></>}
            {!c.email && todo && <> at <Todo show label="Privacy contact email" /></>}
            {c.phone && <>{c.email || todo ? ' or' : ''} on <a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a></>}.
            {' '}If you are not satisfied with our response, you may complain to the Data Protection Board of India.
          </p>
          {todo && <p><Todo show label="Name of the person responsible for grievances" /></p>}

          <h2>Security</h2>
          <p>
            Staff accounts require multi-factor authentication, access is restricted by role and recorded, data is encrypted in transit,
            and backups are encrypted. Read more about <Link href="/terms">the terms of using this site</Link>.
          </p>
        </div>
      </div>
    </section>
    </>
  );
}
