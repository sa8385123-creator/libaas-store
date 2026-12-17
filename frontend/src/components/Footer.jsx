import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Pattern } from "@/components/Pattern";
import { SocialIcon } from "@/components/SocialIcons";
import { SITE } from "@/lib/site";

const colHead = "font-sans text-sm font-bold text-white";
const link = "text-sm text-white/70 transition-colors hover:text-white";

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="relative h-6 overflow-hidden bg-ink-soft">
        <Pattern className="text-gold/50" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="md:col-span-5">
          <Logo light />
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/70">
            Everyday and festive clothing for men, women and children, with jewellery to finish the look.
          </p>
          <ul className="mt-6 flex gap-3" aria-label="Follow the builder of this store">
            {SITE.social.map((s) => (
              <li key={s.key}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.label} (opens in a new tab)`}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-gold hover:bg-gold hover:text-ink"
                >
                  <SocialIcon name={s.key} />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2">
          <h2 className={colHead}>Shop</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className={link} to="/shop?department=men">Men</Link></li>
            <li><Link className={link} to="/shop?department=women">Women</Link></li>
            <li><Link className={link} to="/shop?department=children">Children</Link></li>
            <li><Link className={link} to="/shop?department=jewellery">Jewellery</Link></li>
            <li><Link className={link} to="/shop?on_sale=true">Sale</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h2 className={colHead}>Your account</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className={link} to="/orders">Track an order</Link></li>
            <li><Link className={link} to="/cart">Shopping Cart</Link></li>
            <li><Link className={link} to="/profile">My profile</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className={colHead}>Ways to pay</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-white/70">
            <li>Cash on delivery</li>
            <li>Debit or credit card</li>
            <li>JazzCash</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 px-4 text-sm text-white/60 sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 Libaas. All prices are in Pakistani rupees.</p>
          <p>Designed and built by {SITE.builder}</p>
        </div>
      </div>
    </footer>
  );
}
