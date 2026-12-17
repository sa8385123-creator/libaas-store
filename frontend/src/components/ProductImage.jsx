import { useState } from "react";
import { Baby, Gem, Shirt } from "lucide-react";
import { imageUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Pattern } from "@/components/Pattern";

const TONES = {
  men: { bg: "bg-ink", fg: "text-white", pattern: "text-white/12", Icon: Shirt },
  women: { bg: "bg-rose", fg: "text-white", pattern: "text-white/15", Icon: Shirt },
  children: { bg: "bg-gold", fg: "text-ink", pattern: "text-ink/12", Icon: Baby },
  jewellery: { bg: "bg-teal-deep", fg: "text-gold", pattern: "text-gold/20", Icon: Gem },
};

/**
 * Shows the product photo. If there is no real photo yet (or it fails to load),
 * a branded placeholder is drawn instead so the shop never looks broken.
 */
export function ProductImage({ src, name, department, className, iconSize = "h-10 w-10" }) {
  const [failed, setFailed] = useState(false);
  const isPlaceholderUrl = !src || src.includes("placehold.co");
  const url = isPlaceholderUrl ? null : imageUrl(src);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  const tone = TONES[department] ?? TONES.men;
  const { Icon } = tone;
  return (
    <div role="img" aria-label={name} className={cn("relative h-full w-full overflow-hidden", tone.bg, className)}>
      <Pattern className={tone.pattern} />
      <div className={cn("relative flex h-full w-full items-center justify-center", tone.fg)}>
        <Icon className={cn(iconSize, "opacity-90")} strokeWidth={1.25} aria-hidden="true" />
      </div>
    </div>
  );
}
