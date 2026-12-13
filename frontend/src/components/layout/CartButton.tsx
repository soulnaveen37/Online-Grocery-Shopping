"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import { ShoppingBag } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { openCart } from "@/store/uiSlice";
import { useCart } from "@/hooks/queries";
import { cn } from "@/lib/utils";

/** Cart icon with a spring "bump" whenever something is added. */
export default function CartButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const dispatch = useAppDispatch();
  const authed = useAppSelector((s) => s.auth.status === "authenticated");
  const bump = useAppSelector((s) => s.ui.cartBump);
  const { data: cart } = useCart(authed);
  const count = cart?.itemCount ?? 0;
  const [scope, animate] = useAnimate();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    animate(scope.current, { scale: [1, 1.35, 0.9, 1.08, 1], rotate: [0, -14, 10, -4, 0] }, { duration: 0.6 });
  }, [bump, animate, scope]);

  return (
    <button
      type="button"
      onClick={() => dispatch(openCart())}
      data-cart-target
      aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
      className={cn(
        "relative inline-flex items-center gap-2 rounded-xl font-semibold transition-colors",
        compact ? "size-11 justify-center" : "h-11 bg-primary px-4 text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90",
        className,
      )}
    >
      <span ref={scope} className="inline-flex">
        <ShoppingBag className="size-5" />
      </span>
      {!compact && <span className="hidden sm:inline">Cart</span>}
      <AnimatePresence>
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.4, y: -6, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            className={cn(
              "absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold leading-5",
              compact ? "bg-primary text-primary-foreground" : "bg-foreground text-background",
            )}
          >
            {count > 99 ? "99+" : count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
