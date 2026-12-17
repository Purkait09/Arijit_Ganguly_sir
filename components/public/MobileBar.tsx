import { Icon } from './Icon';
import { GENERAL_ENQUIRY, telHref, whatsappHref } from '@/lib/links';

/** Floating Call / WhatsApp pill on phones. */
export function MobileBar({ phone, whatsapp }: { phone?: string; whatsapp?: string }) {
  const tel = telHref(phone) ?? '/contact#enquiry';
  const wa = whatsappHref(whatsapp, GENERAL_ENQUIRY);
  return (
    <div className="mbar" role="region" aria-label="Quick contact">
      <a href={tel} data-track="phone_click"><Icon name="phone" />Call</a>
      {wa
        ? <a href={wa} target="_blank" rel="noopener" data-track="whatsapp_click"><Icon name="whatsapp" />WhatsApp</a>
        : <a href="/contact#enquiry"><Icon name="mail" />Enquire</a>}
    </div>
  );
}
