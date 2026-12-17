import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Stars({ value, className }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("h-4 w-4", n <= Math.round(value) ? "fill-gold text-gold" : "text-line")} />
      ))}
    </span>
  );
}

function ReviewForm({ productId, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) { setError("Choose a star rating"); return; }
    setBusy(true);
    setError("");
    try {
      await api.post(`/products/${productId}/reviews`, { rating, comment: comment.trim() || null });
      toast.success("Thanks for your review");
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-md border border-line bg-mist p-5">
      <p className="font-sans font-bold text-ink">Write a review</p>
      <div className="mt-3 flex gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => { setRating(n); setError(""); }}
            className="cursor-pointer rounded p-0.5"
          >
            <Star className={cn("h-7 w-7", n <= rating ? "fill-gold text-gold" : "text-ink/25")} aria-hidden="true" />
          </button>
        ))}
      </div>
      <label htmlFor="review-comment" className="mt-4 block text-sm font-semibold text-ink">
        Your comments (optional)
      </label>
      <textarea
        id="review-comment" rows={3} maxLength={500} value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was the fit, fabric or finish?"
        className="mt-1.5 w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none focus:ring-2 focus:ring-rose/30"
      />
      {error && <p className="mt-2 text-sm text-rose" role="alert">{error}</p>}
      <Button type="submit" className="mt-4" loading={busy}>Post review</Button>
    </form>
  );
}

/** The review list, plus the form when this customer has bought the product. */
export function Reviews({ productId, onChanged }) {
  const { user } = useAuth();
  const location = useLocation();
  const [reviews, setReviews] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setReviews(await api.get(`/products/${productId}/reviews`));
      setStatus(user ? await api.get(`/products/${productId}/review-status`) : null);
    } catch (err) {
      setError(err.message);
    }
  }, [productId, user]);

  useEffect(() => { setReviews(null); load(); }, [load]);

  const afterChange = async () => { await load(); onChanged?.(); };

  const remove = async (id) => {
    try {
      await api.del(`/reviews/${id}`);
      toast.success("Review deleted");
      afterChange();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-28">
      <h2 id="reviews-title" className="text-3xl text-ink">Customer reviews</h2>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {error ? (
            <p className="text-muted">{error}</p>
          ) : reviews === null ? (
            <p className="text-muted">Loading reviews</p>
          ) : reviews.length === 0 ? (
            <p className="text-muted">No reviews yet. Reviews can be written by customers who have bought this product.</p>
          ) : (
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars value={r.rating} />
                    <span className="sr-only">{r.rating} out of 5</span>
                    <span className="font-semibold text-ink">{r.user_name}</span>
                    <span className="text-sm text-muted">{formatDate(r.created_at)}</span>
                    {r.is_mine && (
                      <button
                        type="button" onClick={() => remove(r.id)}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1 text-sm text-muted hover:text-rose"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                      </button>
                    )}
                  </div>
                  {r.comment && <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-ink/90">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {!user ? (
            <p className="rounded-md border border-line bg-mist p-5 text-[15px] text-muted">
              <Link to="/login" state={{ from: location.pathname }} className="font-semibold text-rose hover:underline">
                Sign in
              </Link>{" "}
              to see if you can review this product.
            </p>
          ) : status?.can_review ? (
            <ReviewForm productId={productId} onDone={afterChange} />
          ) : status ? (
            <p className="rounded-md border border-line bg-mist p-5 text-[15px] text-muted">
              {status.has_reviewed ? "You have already reviewed this product." : status.reason || "Only customers who bought this product can review it."}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}