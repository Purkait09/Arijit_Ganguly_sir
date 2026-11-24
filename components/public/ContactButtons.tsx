import { Icon } from './Icon';
import { GENERAL_ENQUIRY, telHref, whatsappHref } from '@/lib/links';

export function ContactButtons({ phone, whatsapp, message = GENERAL_ENQUIRY, todo }: {
  phone?: string; whatsapp?: string; message?: string; todo: boolean;
}) {
  const wa = whatsappHref(whatsapp, message);
  const tel = telHref(phone);
  return (
    <div className="btn-row">
      {(wa || todo) && (
        <a className="btn" href={wa ?? '/contact#enquiry'} data-todo={wa ? undefined : 'true'} data-track="whatsapp_click"
           {...(wa ? { target: '_blank', rel: 'noopener' } : { title: 'To confirm: WhatsApp number' })}>
          <Icon name="whatsapp" />WhatsApp Enquiry
        </a>
      )}
      {(tel || todo) && (
        <a className="btn btn-outline" href={tel ?? '/contact#enquiry'} data-todo={tel ? undefined : 'true'} data-track="phone_click"
           {...(tel ? {} : { title: 'To confirm: phone number' })}>
          <Icon name="phone" />Call Now
        </a>
      )}
      {!wa && !tel && !todo && <a className="btn" href="/contact#enquiry">Send an enquiry</a>}
    </div>
  );
}
