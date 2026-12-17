import { SocialIcon } from "@/components/SocialIcons";
import { WHATSAPP_LINK } from "@/lib/site";

/** Round WhatsApp button fixed to the bottom-right corner of every page. */
export function FloatingWhatsApp() {
  return (
    <a
      href={WHATSAPP_LINK}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp (opens in a new tab)"
      className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#128c7e] text-white shadow-lg transition-colors hover:bg-[#0e7a6d] focus-visible:outline-offset-4 sm:bottom-6 sm:right-6"
    >
      <SocialIcon name="whatsapp" className="h-7 w-7" />
    </a>
  );
}
