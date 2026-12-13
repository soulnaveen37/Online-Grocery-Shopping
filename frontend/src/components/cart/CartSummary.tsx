"use client";

import { motion } from "motion/react";
import { Truck } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/primitives";
import { FREE_DELIVERY_THRESHOLD, formatINR } from "@/lib/format";
import type { Cart } from "@/lib/types";

export default function CartSummary({ cart }: { cart: Cart }) {
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - cart.subtotal);
  const progress = Math.min(1, cart.subtotal / FREE_DELIVERY_THRESHOLD);

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-accent/70 p-3">
        <p className="flex items-center gap-2 text-xs font-semibold text-accent-foreground">
          <Truck className="size-4" />
          {remaining > 0 ? <>Add {formatINR(remaining)} more for <b>free delivery</b></> : <>You&apos;ve unlocked <b>free delivery</b> 🎉</>}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
          <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${progress * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
      </div>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <dt>Subtotal ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})</dt>
          <dd className="tabular-nums text-foreground"><AnimatedNumber value={cart.subtotal} format={formatINR} /></dd>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <dt>Delivery</dt>
          <dd className="tabular-nums text-foreground">{cart.deliveryFee === 0 ? <span className="font-semibold text-green-600">FREE</span> : formatINR(cart.deliveryFee)}</dd>
        </div>
        <div className="flex justify-between border-t border-dashed border-border pt-3 text-base font-extrabold">
          <dt>Total</dt>
          <dd className="tabular-nums"><AnimatedNumber value={cart.total} format={formatINR} /></dd>
        </div>
      </dl>
    </div>
  );
}
