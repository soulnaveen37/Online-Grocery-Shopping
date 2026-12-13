"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { ChevronRight, PackageX, RotateCcw, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useRef, useState } from "react";
import QuantityStepper from "@/components/cart/QuantityStepper";
import ProductCard from "@/components/shop/ProductCard";
import EmptyState from "@/components/cart/EmptyState";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { useAddToCartAction } from "@/components/shop/useAddToCartAction";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProduct } from "@/hooks/queries";
import { discountPercent, formatINR } from "@/lib/format";
import { ApiError } from "@/lib/api";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: p, isLoading, error } = useProduct(slug);
  const [qty, setQty] = useState(1);
  const imgRef = useRef<HTMLDivElement>(null);
  const { run, isPending } = useAddToCartAction();

  if (isLoading)
    return (
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 md:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-48" />
        </div>
      </div>
    );

  if (error || !p)
    return (
      <EmptyState
        icon={PackageX}
        title={error instanceof ApiError && error.status === 404 ? "Product not found" : "Couldn't load this product"}
        description="It may have been removed or is temporarily unavailable."
        action={{ label: "Back to shop", href: "/shop" }}
      />
    );

  const off = discountPercent(p.price, p.mrp);
  const out = p.stock <= 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/shop" className="hover:text-primary">Shop</Link>
        <ChevronRight className="size-4" />
        <Link href={`/shop?category=${p.category.slug}`} className="hover:text-primary">{p.category.name}</Link>
        <ChevronRight className="size-4" />
        <span className="truncate text-foreground">{p.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative aspect-square overflow-hidden rounded-3xl bg-muted shadow-sm"
        >
          <motion.div ref={imgRef} className="absolute inset-0" whileHover={{ scale: 1.08 }} transition={{ duration: 0.6 }}>
            <Image src={p.imageUrl} alt={p.name} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </motion.div>
          {off > 0 && (
            <motion.span
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: -8 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 12 }}
              className="absolute left-4 top-4 grid size-16 place-items-center rounded-full bg-primary text-center text-sm font-extrabold leading-tight text-primary-foreground shadow-lg"
            >
              {off}%<br />OFF
            </motion.span>
          )}
        </motion.div>

        <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}>
          {[
            <Link key="c" href={`/shop?category=${p.category.slug}`} className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
              {p.category.name}
            </Link>,
            <h1 key="n" className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{p.name}</h1>,
            <p key="u" className="mt-1 text-muted-foreground">{p.unit}</p>,
            <div key="p" className="mt-5 flex items-end gap-3">
              <span className="text-3xl font-extrabold tabular-nums">{formatINR(p.price)}</span>
              {off > 0 && (
                <>
                  <span className="pb-1 text-lg text-muted-foreground line-through tabular-nums">{formatINR(p.mrp)}</span>
                  <span className="mb-1 rounded-md bg-green-100 px-2 py-0.5 text-sm font-bold text-green-700">Save {formatINR(p.mrp - p.price)}</span>
                </>
              )}
            </div>,
            <p key="t" className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>,
            <p key="s" className={`mt-4 text-sm font-semibold ${out ? "text-destructive" : p.stock <= 5 ? "text-orange-600" : "text-green-600"}`}>
              {out ? "Out of stock" : p.stock <= 5 ? `Hurry, only ${p.stock} left!` : "In stock"}
            </p>,
            <div key="a" className="mt-6 flex flex-wrap items-center gap-3">
              <QuantityStepper value={qty} max={Math.max(1, p.stock)} onChange={(q) => setQty(Math.max(1, q))} />
              <Button size="xl" className="h-12 flex-1 text-base shadow-lg shadow-primary/30 sm:flex-none sm:px-8" disabled={out || isPending} onClick={() => run(p, qty, imgRef.current)}>
                <ShoppingBag /> Add to cart · {formatINR(p.price * qty)}
              </Button>
            </div>,
            <p key="d" className="mt-8 leading-relaxed text-foreground/80">{p.description}</p>,
            <div key="f" className="mt-8 grid grid-cols-3 gap-3">
              {[
                { icon: Truck, label: "30-min delivery" },
                { icon: RotateCcw, label: "Easy returns" },
                { icon: ShieldCheck, label: "Quality assured" },
              ].map((f) => (
                <div key={f.label} className="flex flex-col items-center gap-2 rounded-2xl border border-border p-3 text-center text-xs font-semibold">
                  <f.icon className="size-5 text-primary" />
                  {f.label}
                </div>
              ))}
            </div>,
          ].map((el, i) => (
            <motion.div key={i} variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
              {el}
            </motion.div>
          ))}
        </motion.div>
      </div>

      {p.related && p.related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-extrabold tracking-tight">You may also like</h2>
          <Stagger className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {p.related.map((r) => (
              <StaggerItem key={r.id} className="h-full">
                <ProductCard product={r} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}
    </div>
  );
}
