import { Pattern } from "@/components/Pattern";
import { Logo } from "@/components/Logo";

/** Two-column layout for the sign in and sign up pages. */
export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink lg:block" aria-hidden="true">
        <Pattern className="text-white/[0.07]" />
        <div className="relative flex h-full min-h-[640px] flex-col justify-between p-12">
          <Logo light />
          <div className="relative mx-auto h-64 w-full max-w-sm">
            <div className="absolute bottom-0 left-0 h-[62%] w-[30%] rounded-t-full bg-rose" />
            <div className="absolute bottom-0 left-[34%] h-full w-[32%] rounded-t-full bg-gold" />
            <div className="absolute bottom-0 left-[70%] h-[48%] w-[28%] rounded-t-full bg-teal" />
          </div>
          <p className="max-w-sm font-display text-3xl leading-snug text-white">
            Your cart, your orders and your reviews, all in one place.
          </p>
        </div>
      </aside>

      <section className="flex min-h-[calc(100vh-180px)] items-center px-4 py-12 sm:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-4xl text-ink">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-center text-[15px] text-muted">{footer}</div>}
        </div>
      </section>
    </div>
  );
}
