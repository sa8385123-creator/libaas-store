import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pause, Play, Star } from "lucide-react";
import { api } from "@/lib/api";

function Stars({ rating }) {
  return (
    <p className="flex items-center gap-1" role="img" aria-label={`Rated ${rating} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} aria-hidden="true" className={i < rating ? "h-4 w-4 fill-gold text-gold" : "h-4 w-4 text-line"} />
      ))}
    </p>
  );
}

function Card({ r, hidden }) {
  return (
    <li
      aria-hidden={hidden || undefined}
      className="flex w-[300px] shrink-0 flex-col rounded-md border border-line bg-white p-6 sm:w-[360px]"
    >
      <Stars rating={r.rating} />
      <blockquote className="mt-4 line-clamp-5 flex-1 text-[15px] leading-relaxed text-ink">{r.comment}</blockquote>
      <div className="mt-5 border-t border-line pt-4 text-sm">
        <p>
          <span className="font-semibold text-ink">{r.user_name}</span>
          {r.city && <span className="text-muted">, {r.city}</span>}
        </p>
        <Link
          to={`/product/${r.product_id}`}
          tabIndex={hidden ? -1 : undefined}
          className="mt-1 block truncate text-muted hover:text-rose hover:underline"
        >
          on {r.product_name}
        </Link>
      </div>
    </li>
  );
}

/** Real customer reviews from the database. Hidden until there are some, never fake ones. */
export function Testimonials() {
  const [reviews, setReviews] = useState([]);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get("/reviews/featured?limit=12", { auth: false })
      .then((data) => !cancelled && setReviews(data))
      .catch(() => {});      // the home page works fine without this section
    return () => { cancelled = true; };
  }, []);

  if (reviews.length === 0) return null;

  // With only a few reviews a moving strip looks sparse, so they sit still in a row
  const moving = reviews.length >= 4;

  return (
    <section className="mt-20 bg-mist py-14 sm:py-16 lg:mt-28" aria-labelledby="reviews-heading">
      <div className="mx-auto flex max-w-7xl items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div>
          <h2 id="reviews-heading" className="text-3xl text-ink sm:text-4xl">What customers say</h2>
          <p className="mt-2 text-muted">Real reviews from people who bought from us.</p>
        </div>
        {moving && (
          <button
            type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}
            className="motion-reduce:hidden inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-ink/25 px-3.5 py-2 text-sm font-semibold text-ink hover:bg-white"
          >
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>

      {moving ? (
        <div className="reviews-marquee mt-8 overflow-x-auto motion-reduce:overflow-x-auto" data-paused={paused || undefined}>
          <ul
            className="reviews-track flex w-max gap-5 px-4 sm:px-6 lg:px-8"
            style={{ "--marquee-duration": `${reviews.length * 11}s` }}
          >
            {reviews.map((r) => <Card key={r.id} r={r} />)}
            {reviews.map((r) => <Card key={`copy-${r.id}`} r={r} hidden />)}
          </ul>
        </div>
      ) : (
        <ul className="mx-auto mt-8 flex max-w-7xl flex-wrap gap-5 px-4 sm:px-6 lg:px-8">
          {reviews.map((r) => <Card key={r.id} r={r} />)}
        </ul>
      )}
    </section>
  );
}