import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ANNOUNCEMENTS } from "@/lib/homeContent";

const INTERVAL_MS = 4000;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Top bar that shows one message at a time. It pauses on hover and keyboard focus,
 *  and stays on the first message for people who asked for less motion. */
export function AnnouncementBar() {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reduced || ANNOUNCEMENTS.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % ANNOUNCEMENTS.length), INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused, reduced]);

  const current = ANNOUNCEMENTS[reduced ? 0 : index];

  return (
    <div
      className="bg-ink text-center text-[13px] font-medium text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <p aria-live="off" className="h-9 leading-9">
        <Link
          key={current.text}
          to={current.to}
          className="announce-in inline-block px-4 hover:underline focus-visible:outline-white"
        >
          {current.text}
        </Link>
      </p>
    </div>
  );
}
