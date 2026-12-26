import { BRAND } from '@/lib/brand';
import { WA_FAB_HREF } from '@/lib/data';
import WhatsAppIcon from '@/components/WhatsAppIcon';

export default function WhatsAppButton() {
  return (
    <a
      href={WA_FAB_HREF}
      target="_blank"
      rel="noopener noreferrer"
      data-companion-avoid
      aria-label={`Chat with ${BRAND} on WhatsApp`}
      className="wa-fab"
    >
      <WhatsAppIcon className="wa-fab-icon" />
    </a>
  );
}
