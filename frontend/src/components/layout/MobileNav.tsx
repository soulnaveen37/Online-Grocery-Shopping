"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Home, Package, Store, UserRound } from "lucide-react";
import CartButton from "./CartButton";
import { useAppSelector } from "@/store";
import { cn } from "@/lib/utils";

/** Bottom tab bar for phones. */
export default function MobileNav() {
  const pathname = usePathname();
  const authed = useAppSelector((s) => s.auth.status === "authenticated");
  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/shop", label: "Shop", icon: Store },
    { href: "/orders", label: "Orders", icon: Package },
    { href: authed ? "/account" : "/login", label: authed ? "Account" : "Sign in", icon: UserRound },
  ];
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav
      aria-label="Mobile"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 items-center">
        {items.slice(0, 2).map((it) => (
          <NavItem key={it.href} {...it} active={active(it.href)} />
        ))}
        <li className="flex justify-center">
          <CartButton className="-mt-6 size-14 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/40" compact />
        </li>
        {items.slice(2).map((it) => (
          <NavItem key={it.href} {...it} active={active(it.href)} />
        ))}
      </ul>
    </nav>
  );
}

function NavItem({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", active ? "text-primary" : "text-muted-foreground")}
      >
        {active && <motion.span layoutId="mobile-tab" className="absolute top-0 h-1 w-8 rounded-b-full bg-primary" />}
        <Icon className="size-5" />
        {label}
      </Link>
    </li>
  );
}
