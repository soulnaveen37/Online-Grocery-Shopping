"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { LayoutDashboard, Mail, Menu, Package, ShoppingCart, Store, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import Logo from "@/components/layout/Logo";
import { RequireAdmin } from "@/components/auth/RequireAuth";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/users", label: "Customers & admins", icon: Users },
  { href: "/admin/messages", label: "Messages", icon: Mail },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  return (
    <nav className="flex flex-col gap-1" aria-label="Admin">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          onClick={onNavigate}
          className={cn("relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors", active(n.href) ? "text-primary" : "text-foreground/70 hover:bg-muted")}
        >
          {active(n.href) && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <n.icon className="relative size-5" />
          <span className="relative">{n.label}</span>
        </Link>
      ))}
      <Link href="/" onClick={onNavigate} className="mt-4 flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-muted">
        <Store className="size-5" /> Back to store
      </Link>
    </nav>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <RequireAdmin>
      <div className="flex min-h-svh bg-muted/30">
        <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-8 border-r border-border bg-background p-5 lg:flex">
          <Logo href="/admin" />
          <NavList />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
            <Button variant="ghost" size="icon-xl" onClick={() => setOpen(true)} aria-label="Open admin menu">
              <Menu />
            </Button>
            <Logo href="/admin" />
          </header>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent side="left" className="w-72 p-5">
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              <Logo href="/admin" className="mb-6" />
              <NavList onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <motion.main key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 p-4 sm:p-8">
            {children}
          </motion.main>
        </div>
      </div>
    </RequireAdmin>
  );
}
