import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Logo({ className, href = "/", light = false }: { className?: string; href?: string; light?: boolean }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2 font-heading text-xl font-extrabold tracking-tight", className)}>
      <span className={cn("grid size-9 place-items-center rounded-xl shadow-md transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105", light ? "bg-white text-primary shadow-black/10" : "bg-primary text-primary-foreground shadow-primary/30")}>
        <ShoppingBasket className="size-5" />
      </span>
      <span className={light ? "text-white" : undefined}>
        Fresh<span className={light ? "text-white/80" : "text-primary"}>Cart</span>
      </span>
    </Link>
  );
}
