"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck, ShoppingBag } from "lucide-react";
import CartLines from "@/components/cart/CartLines";
import CartSummary from "@/components/cart/CartSummary";
import EmptyState from "@/components/cart/EmptyState";
import RequireAuth from "@/components/auth/RequireAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/hooks/queries";

function CartContent() {
  const { data: cart, isLoading } = useCart();
  if (isLoading) return <Skeleton className="h-96 rounded-3xl" />;
  if (!cart || cart.items.length === 0)
    return <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Add a few things you love and they'll show up here." action={{ label: "Start shopping", href: "/shop" }} />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="rounded-3xl border border-border bg-card px-4 shadow-sm sm:px-6">
        <CartLines items={cart.items} />
      </div>
      <aside className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-24">
        <h2 className="text-lg font-extrabold">Order summary</h2>
        <CartSummary cart={cart} />
        <Button asChild size="xl" className="h-12 w-full text-base">
          <Link href="/checkout">
            Proceed to checkout <ArrowRight />
          </Link>
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-4" /> Secure checkout · Demo payments
        </p>
      </aside>
    </div>
  );
}

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">Shopping cart</h1>
      <RequireAuth>
        <CartContent />
      </RequireAuth>
    </div>
  );
}
