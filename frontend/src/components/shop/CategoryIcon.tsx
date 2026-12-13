import {
  Apple,
  Beef,
  Candy,
  Carrot,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Egg,
  Fish,
  Leaf,
  Milk,
  Package,
  Sandwich,
  Soup,
  SprayCan,
  Wheat,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Apple, Beef, Candy, Carrot, Coffee, Cookie, Croissant, CupSoda, Egg, Fish, Leaf, Milk, Package, Sandwich, Soup, SprayCan, Wheat,
};

/** Category icon by lucide name from the API; falls back to a package icon. */
export default function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className={className} aria-hidden />;
}

/** Soft tint per category slug for tiles. */
export const CATEGORY_TINT: Record<string, string> = {
  fruits: "from-rose-100 to-orange-50 text-rose-600",
  vegetables: "from-lime-100 to-emerald-50 text-emerald-700",
  "dairy-eggs": "from-sky-100 to-blue-50 text-sky-700",
  bakery: "from-amber-100 to-yellow-50 text-amber-700",
  beverages: "from-cyan-100 to-teal-50 text-teal-700",
  snacks: "from-orange-100 to-amber-50 text-orange-700",
  staples: "from-yellow-100 to-stone-50 text-yellow-800",
  household: "from-violet-100 to-fuchsia-50 text-violet-700",
};
