"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { toast } from "sonner";
import QuantityStepper from "./QuantityStepper";
import { useRemoveCartItem, useUpdateCartItem } from "@/hooks/queries";
import { formatINR } from "@/lib/format";
import type { CartItem } from "@/lib/types";
import { ApiError } from "@/lib/api";

export default function CartLines({ items, onNavigate }: { items: CartItem[]; onNavigate?: () => void }) {
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();
  const onError = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "Couldn't update cart");

  return (
    <ul className="divide-y divide-border">
      <AnimatePresence initial={false}>
        {items.map((it) => (
          <motion.li
            key={it.productId}
            layout
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60, height: 0, paddingTop: 0, paddingBottom: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="flex gap-3 overflow-hidden py-4"
          >
            <Link href={`/product/${it.slug}`} onClick={onNavigate} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
              <Image src={it.imageUrl} alt={it.name} fill sizes="80px" className="object-cover" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/product/${it.slug}`} onClick={onNavigate} className="line-clamp-2 text-sm font-semibold hover:text-primary">
                    {it.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{it.unit} · {formatINR(it.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remove.mutate(it.productId, { onError })}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Remove ${it.name}`}
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-auto flex items-center justify-between pt-2">
                <QuantityStepper
                  size="sm"
                  value={it.quantity}
                  max={it.stock}
                  removeAtOne
                  onChange={(q) => update.mutate({ productId: it.productId, quantity: q }, { onError })}
                />
                <span className="font-bold tabular-nums">{formatINR(it.lineTotal)}</span>
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
