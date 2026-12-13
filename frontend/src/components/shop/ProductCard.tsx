"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { useRef } from "react";
import QuantityStepper from "@/components/cart/QuantityStepper";
import { useAddToCartAction } from "./useAddToCartAction";
import { useCart, useUpdateCartItem } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { discountPercent, formatINR } from "@/lib/format";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const imgRef = useRef<HTMLDivElement>(null);
  const { run } = useAddToCartAction();
  const authed = useAppSelector((s) => s.auth.status === "authenticated");
  const { data: cart } = useCart(authed);
  const update = useUpdateCartItem();
  const inCart = cart?.items.find((i) => i.productId === product.id);
  const off = discountPercent(product.price, product.mrp);
  const out = product.stock <= 0;
  const low = !out && product.stock <= 5;

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow hover:shadow-xl hover:shadow-primary/10"
    >
      <Link href={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-muted" aria-label={product.name}>
        <div ref={imgRef} className="absolute inset-0">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 50vw"
            className={cn("object-cover transition-transform duration-700 ease-out group-hover:scale-110", out && "grayscale")}
          />
        </div>
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
          {off > 0 && <span className="rounded-lg bg-primary px-2 py-1 text-[11px] font-extrabold text-primary-foreground shadow">{off}% OFF</span>}
          {low && <span className="rounded-lg bg-background/90 px-2 py-1 text-[11px] font-bold text-destructive shadow backdrop-blur">Only {product.stock} left</span>}
        </div>
        {out && (
          <div className="absolute inset-0 grid place-items-center bg-background/50 backdrop-blur-[1px]">
            <span className="rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background">Out of stock</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{product.category.name}</p>
        <Link href={`/product/${product.slug}`} className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug hover:text-primary sm:text-[15px]">
          {product.name}
        </Link>
        <p className="mt-0.5 text-xs text-muted-foreground">{product.unit}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="leading-tight">
            <p className="text-base font-extrabold tabular-nums sm:text-lg">{formatINR(product.price)}</p>
            {off > 0 && <p className="text-xs text-muted-foreground line-through tabular-nums">{formatINR(product.mrp)}</p>}
          </div>
          {inCart ? (
            <QuantityStepper
              size="sm"
              value={inCart.quantity}
              max={product.stock}
              removeAtOne
              onChange={(q) => update.mutate({ productId: product.id, quantity: q })}
              className="border-primary/40"
            />
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              disabled={out}
              onClick={() => run(product, 1, imgRef.current)}
              className="inline-flex h-10 items-center gap-1 rounded-xl border-2 border-primary bg-primary/5 px-3 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:pointer-events-none disabled:opacity-40"
              aria-label={`Add ${product.name} to cart`}
            >
              <Plus className="size-4" strokeWidth={3} /> Add
            </motion.button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative aspect-square overflow-hidden bg-muted">
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      </div>
      <div className="space-y-2 p-4">
        <div className="h-3 w-1/3 rounded bg-muted" />
        <div className="h-4 w-4/5 rounded bg-muted" />
        <div className="h-3 w-1/4 rounded bg-muted" />
        <div className="flex items-end justify-between pt-3">
          <div className="h-6 w-16 rounded bg-muted" />
          <div className="h-10 w-20 rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}
