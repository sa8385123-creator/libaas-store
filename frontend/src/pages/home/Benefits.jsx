import { Banknote, MessageCircle, RefreshCw, Truck } from "lucide-react";
import { WHATSAPP_LINK } from "@/lib/site";

const ITEMS = [
  { Icon: Truck, title: "Free delivery over Rs. 5,000", text: "Below that, delivery is a flat Rs. 250." },
  { Icon: Banknote, title: "Pay your way", text: "Cash on delivery, card or JazzCash." },
  { Icon: RefreshCw, title: "Easy exchange within 7 days", text: "Wrong size? Message us and we will swap it." },
  { Icon: MessageCircle, title: "WhatsApp support", text: "Ask us anything, we reply by message.", href: WHATSAPP_LINK },
];

function Item({ Icon, title, text, href }) {
  const body = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-mist text-rose">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <span>
        <span className="block font-sans text-base font-bold text-ink group-hover:text-rose">{title}</span>
        <span className="mt-1 block text-[15px] text-muted">{text}</span>
      </span>
    </>
  );
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-4 rounded-md"
    >
      {body}
      <span className="sr-only">(opens WhatsApp in a new tab)</span>
    </a>
  ) : (
    <div className="flex gap-4">{body}</div>
  );
}

export function Benefits() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 lg:pt-28" aria-label="Why shop with us">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {ITEMS.map((item) => <Item key={item.title} {...item} />)}
      </div>
    </section>
  );
}
