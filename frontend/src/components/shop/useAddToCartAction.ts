"use client";

import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAddToCart } from "@/hooks/queries";
import { useAppSelector } from "@/store";
import { flyToCart } from "@/components/motion/FlyToCart";
import { ApiError } from "@/lib/api";
import type { Product } from "@/lib/types";

/** Add-to-cart with auth redirect, fly animation and toasts. */
export function useAddToCartAction() {
  const add = useAddToCart();
  const status = useAppSelector((s) => s.auth.status);
  const router = useRouter();
  const pathname = usePathname();

  const run = (product: Product, quantity: number, imgEl: HTMLElement | null) => {
    if (status !== "authenticated") {
      toast.info("Sign in to add items to your cart");
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    flyToCart(imgEl, product.imageUrl);
    add.mutate(
      { product, quantity },
      {
        onSuccess: () => toast.success(`${product.name} added`, { description: `${quantity} × ${product.unit}`, duration: 1800 }),
        onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't add to cart"),
      },
    );
  };

  return { run, isPending: add.isPending };
}
