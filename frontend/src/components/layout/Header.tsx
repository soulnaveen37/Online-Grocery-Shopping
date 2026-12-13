"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { LayoutDashboard, LogOut, Package, Search, UserRound } from "lucide-react";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import Logo from "./Logo";
import CartButton from "./CartButton";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppSelector } from "@/store";
import { useLogout } from "@/hooks/queries";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/shop?featured=true", label: "Offers" },
  { href: "/contact", label: "Contact" },
];

/** Re-mounts the input when the URL query changes so it shows the current search. */
function SearchBox(props: { className?: string; autoFocus?: boolean }) {
  const params = useSearchParams();
  const current = params.get("q") ?? "";
  return <SearchInput key={current} initial={current} {...props} />;
}

function SearchInput({ className, autoFocus, initial }: { className?: string; autoFocus?: boolean; initial: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    router.push(`/shop${sp.size ? `?${sp}` : ""}`);
  };

  return (
    <form onSubmit={submit} role="search" className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        type="search"
        placeholder="Search milk, apples, atta…"
        aria-label="Search products"
        className="h-11 w-full rounded-xl border border-input bg-muted/60 pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/15"
      />
    </form>
  );
}

function AccountMenu() {
  const { user, status } = useAppSelector((s) => s.auth);
  const logout = useLogout();
  const router = useRouter();

  if (status === "unknown") return <div className="size-11 animate-pulse rounded-full bg-muted" />;
  if (!user)
    return (
      <Button asChild variant="ghost" size="xl" className="hidden sm:inline-flex">
        <Link href="/login">
          <UserRound /> Sign in
        </Link>
      </Button>
    );

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none ring-primary/40 focus-visible:ring-4" aria-label="Account menu">
        <Avatar className="size-11 border-2 border-primary/20">
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
          <AvatarFallback className="bg-secondary font-bold text-secondary-foreground">{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <p className="font-semibold">{user.name}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/orders">
            <Package /> My orders
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserRound /> Account
          </Link>
        </DropdownMenuItem>
        {user.role === "ADMIN" && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <LayoutDashboard /> Admin dashboard
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() =>
            logout.mutate(undefined, {
              onSuccess: () => {
                toast.success("Signed out");
                router.push("/");
              },
            })
          }
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavLinks() {
  const pathname = usePathname();
  const params = useSearchParams();
  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (query) return pathname === path && params.toString() === query;
    if (path === "/shop") return pathname.startsWith("/shop") && !params.get("featured");
    return pathname === path;
  };
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={cn(
            "relative rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
            isActive(l.href) ? "text-primary" : "text-foreground/70 hover:text-foreground",
          )}
        >
          {isActive(l.href) && (
            <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-lg bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
          )}
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "no-print sticky top-0 z-40 border-b transition-all duration-300",
        scrolled ? "border-border bg-background/85 shadow-sm backdrop-blur-xl" : "border-transparent bg-background",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-[72px] sm:gap-5 sm:px-6">
        <Logo />
        <Suspense fallback={null}>
          <NavLinks />
        </Suspense>
        <Suspense fallback={<div className="hidden flex-1 md:block" />}>
          <SearchBox className="ml-auto hidden max-w-md flex-1 md:block" />
        </Suspense>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <AccountMenu />
          <CartButton className="hidden md:inline-flex" />
        </div>
      </div>
      {/* Mobile search row */}
      <div className="px-4 pb-3 md:hidden">
        <Suspense fallback={<div className="h-11" />}>
          <SearchBox />
        </Suspense>
      </div>
    </header>
  );
}
