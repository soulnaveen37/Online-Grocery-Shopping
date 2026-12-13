"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import CartLines from "./CartLines";
import CartSummary from "./CartSummary";
import EmptyState from "./EmptyState";
import { useAppDispatch, useAppSelector } from "@/store";
import { setCartOpen } from "@/store/uiSlice";
import { useCart } from "@/hooks/queries";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

/** Slide-in cart: right drawer on desktop, bottom sheet on phones. */
export default function CartSheet() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.cartOpen);
  const authStatus = useAppSelector((s) => s.auth.status);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const { data: cart, isLoading } = useCart(authStatus === "authenticated");
  const close = () => dispatch(setCartOpen(false));

  return (
    <Sheet open={open} onOpenChange={(o) => dispatch(setCartOpen(o))}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className={cn("flex flex-col gap-0 p-0", isDesktop ? "w-full sm:max-w-md" : "max-h-[88svh] rounded-t-3xl")}
      >
        {!isDesktop && <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-border" aria-hidden />}
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="flex items-center gap-2 text-lg font-extrabold">
            <ShoppingBag className="size-5 text-primary" /> Your cart
            {cart && cart.itemCount > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">{cart.itemCount}</span>}
          </SheetTitle>
          <SheetDescription className="sr-only">Items in your shopping cart</SheetDescription>
        </SheetHeader>

        {authStatus === "anonymous" ? (
          <EmptyState icon={ShoppingBag} title="Sign in to start shopping" description="Your cart is saved to your account so it follows you on every device." action={{ label: "Sign in", href: "/login" }} onAction={close} />
        ) : isLoading || authStatus === "unknown" ? (
          <div className="space-y-4 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-20 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-9 w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Fresh fruits, crunchy snacks and daily staples are just a tap away." action={{ label: "Start shopping", href: "/shop" }} onAction={close} />
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              <CartLines items={cart.items} onNavigate={close} />
            </div>
            <SheetFooter className="gap-3 border-t border-border bg-muted/30 px-5 py-4">
              <CartSummary cart={cart} />
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="outline" size="xl" onClick={close}>
                  <Link href="/cart">View cart</Link>
                </Button>
                <Button asChild size="xl" onClick={close}>
                  <Link href="/checkout">
                    Checkout <ArrowRight />
                  </Link>
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
