import {
  Utensils,
  Car,
  ShoppingCart,
  PartyPopper,
  Home,
  Package,
  Coffee,
  Gamepad2,
  Plane,
  Pill,
  Shirt,
  Clapperboard,
  Banknote,
  Dumbbell,
  Lightbulb,
  BookOpen,
  Hotel,
  Ticket,
  Gift,
  HeartPulse,
  Fuel,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

export const LUCIDE_PREFIX = "lucide:";

// Bộ icon "đơn nét" (line) cho danh mục — key lưu dưới dạng "lucide:<key>"
export const CATEGORY_LUCIDE_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  cart: ShoppingCart,
  party: PartyPopper,
  home: Home,
  package: Package,
  coffee: Coffee,
  game: Gamepad2,
  plane: Plane,
  pill: Pill,
  shirt: Shirt,
  film: Clapperboard,
  money: Banknote,
  gym: Dumbbell,
  bulb: Lightbulb,
  book: BookOpen,
  hotel: Hotel,
  ticket: Ticket,
  gift: Gift,
  health: HeartPulse,
  fuel: Fuel,
  phone: Smartphone,
};

export const CATEGORY_LUCIDE_KEYS = Object.keys(CATEGORY_LUCIDE_ICONS);

export function isLucideIcon(icon?: string | null): boolean {
  return !!icon && icon.startsWith(LUCIDE_PREFIX);
}

interface CategoryIconProps {
  icon?: string | null;
  size?: number;
  className?: string;
}

/**
 * Hiển thị icon danh mục: nếu là "lucide:<key>" thì vẽ icon line Lucide,
 * ngược lại hiển thị emoji / ký tự như cũ.
 */
export function CategoryIcon({ icon, size = 20, className }: CategoryIconProps) {
  if (isLucideIcon(icon)) {
    const key = icon!.slice(LUCIDE_PREFIX.length);
    const Ico = CATEGORY_LUCIDE_ICONS[key];
    if (Ico) return <Ico size={size} className={className} />;
  }
  return (
    <span className={className} style={{ fontSize: size * 0.95, lineHeight: 1 }}>
      {icon || "📦"}
    </span>
  );
}
