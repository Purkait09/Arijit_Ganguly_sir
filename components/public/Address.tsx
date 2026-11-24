import { T } from './T';
import type { Site } from '@/lib/public-data';

/** The one address block used in the footer and on the Contact page, so both always match. */
export function Address({ site, withLandmark = true }: { site: Site; withLandmark?: boolean }) {
  const c = site.contact;
  return (
    <address className="addr">
      <T v={c.street} label="Street address" todo={site.todo} /><br />
      <T v={c.locality} label="Locality" todo={site.todo} /><br />
      {withLandmark && c.landmark && <><span className="addr-landmark">{c.landmark}</span><br /></>}
      West Bengal{c.postalCode ? ` ${c.postalCode}` : ''}
    </address>
  );
}
