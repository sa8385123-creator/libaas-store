/* Content for the home page. Edit the text and links here instead of in the components. */

/* Optional hero photos. Put the files in frontend/public/images and set the path,
   for example "/images/hero-women.jpg". Leave as null to show the pattern artwork.
   The photo is cut into the arch shape automatically. */
export const HERO_IMAGES = { left: null, middle: null, right: null };

/* Messages that rotate in the bar at the top of every page. */
export const ANNOUNCEMENTS = [
  { text: "Free delivery on orders over Rs. 5,000", to: "/shop" },
  { text: "Cash on delivery across Pakistan", to: "/shop" },
  { text: "New arrivals every week", to: "/shop" },
];

/* Shop by occasion.
   TODO: the backend cannot filter by occasion yet. Until it can (for example a
   ?occasion=wedding filter or an "occasion" tag on products), each card links to the
   closest working filter: the text search (?q=), which looks in product names and descriptions. */
export const OCCASIONS = [
  {
    key: "eid",
    label: "Eid",
    blurb: "Festive wear for the big day",
    to: "/shop?q=festive",
    bg: "bg-rose", fg: "text-white", sub: "text-white", pattern: "text-white/15",
  },
  {
    key: "wedding",
    label: "Wedding",
    blurb: "Embroidered pieces to celebrate in",
    to: "/shop?q=embroidered",
    bg: "bg-gold", fg: "text-ink", sub: "text-ink/85", pattern: "text-ink/12",
  },
  {
    key: "casual",
    label: "Casual",
    blurb: "Easy cotton for every day",
    to: "/shop?q=cotton",
    bg: "bg-ink", fg: "text-white", sub: "text-white/80", pattern: "text-white/12",
  },
  {
    key: "winter",
    label: "Winter",
    blurb: "Layers and cover-ups",
    to: "/shop?q=abaya",
    bg: "bg-teal-deep", fg: "text-white", sub: "text-white/80", pattern: "text-gold/25",
  },
];

/* TODO: these are PLACEHOLDER reviews so the section has something to show.
   Replace them with real customer reviews before launch, and set isPlaceholder to false
   (or delete the line) so the "Sample review" tag disappears. */
export const TESTIMONIALS = [
  {
    id: 1,
    name: "Sample customer",
    city: "Lahore",
    rating: 5,
    text: "Placeholder text: describe the fit, the fabric and how quickly the order arrived.",
    isPlaceholder: true,
  },
  {
    id: 2,
    name: "Sample customer",
    city: "Karachi",
    rating: 5,
    text: "Placeholder text: say what you bought and who it was for.",
    isPlaceholder: true,
  },
  {
    id: 3,
    name: "Sample customer",
    city: "Islamabad",
    rating: 4,
    text: "Placeholder text: mention how easy ordering and paying on delivery was.",
    isPlaceholder: true,
  },
];
