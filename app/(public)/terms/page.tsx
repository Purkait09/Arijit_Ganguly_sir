import Link from 'next/link';
import { getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { PageHero } from '@/components/public/PageHero';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('terms', '/terms');

export default async function Terms() {
  const site = await getSite();
  return (
    <>
      <Crumbs items={[{ name: 'Terms and Conditions', path: '/terms' }]} />
      <PageHero label="Terms" title="Terms and conditions" form="orbit"
        intro="The terms for using this website and for sending enquiries about tuition classes." />
      <section className="doc">
      <div className="container">
        {!site.settings.legalReviewed && site.todo && <p className="draft-banner"><span className="todo">Draft — to be reviewed by a legal adviser before launch</span></p>}
        <div className="prose">
          <h2>About this website</h2>
          <p>
            This website gives information about tuition classes taught by Arijit Ganguly and lets parents and students send
            enquiries. Class details, schedules and availability can change; please confirm them directly before making plans.
          </p>
          <h2>Enquiries are not bookings</h2>
          <p>
            Sending an enquiry does not reserve a place in a batch. Admission, fees, schedules and any refund arrangements are agreed
            directly with Arijit Ganguly at the time of admission.
          </p>
          <h2>Accuracy</h2>
          <p>
            We take care to keep the information on this site accurate and do not publish invented results, statistics or reviews.
            If you notice something that looks wrong, please <Link href="/contact">let us know</Link>.
          </p>
          <h2>Educational material</h2>
          <p>
            Notes and other material on this site are provided for students’ personal study. Please do not republish them without permission.
          </p>
          <h2>Acceptable use</h2>
          <p>Please do not misuse the enquiry form, attempt to access parts of the site that are not public, or interfere with its operation.</p>
          <h2>Privacy</h2>
          <p>How we handle personal data is described in the <Link href="/privacy">privacy policy</Link>.</p>
          <h2>Governing law</h2>
          <p>These terms are governed by the laws of India. Courts in Kolkata, West Bengal have jurisdiction.</p>
        </div>
      </div>
    </section>
    </>
  );
}
