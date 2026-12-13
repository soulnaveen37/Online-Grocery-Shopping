"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, BadgePercent, Leaf, ShieldCheck, Timer } from "lucide-react";
import Hero from "@/components/shop/Hero";
import CategoryGrid from "@/components/shop/CategoryGrid";
import ProductCard, { ProductCardSkeleton } from "@/components/shop/ProductCard";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/queries";

function SectionTitle({ title, subtitle, href }: { title: string; subtitle: string; href?: string }) {
  return (
    <Reveal className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">{subtitle}</p>
      </div>
      {href && (
        <Link href={href} className="group hidden shrink-0 items-center gap-1 text-sm font-bold text-primary sm:flex">
          View all <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}

export default function HomePage() {
  const featured = useProducts({ featured: true, size: 8 });
  const fresh = useProducts({ sort: "newest", size: 8 });

  return (
    <>
      <Hero />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <SectionTitle title="Shop by category" subtitle="Everything you need, neatly sorted." href="/shop" />
        <CategoryGrid />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <SectionTitle title="Today's best deals" subtitle="Hand-picked offers, refreshed daily." href="/shop?featured=true" />
        <ProductRow loading={featured.isLoading} products={featured.data?.content} />
      </section>

      {/* Offer banner */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-orange-500 to-amber-400 p-8 text-primary-foreground shadow-xl shadow-primary/25 sm:p-12">
            <motion.div
              aria-hidden
              animate={{ rotate: 360 }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              className="absolute -right-24 -top-24 size-80 rounded-full border-[40px] border-white/10"
            />
            <motion.div
              aria-hidden
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -bottom-16 right-24 size-48 rounded-full bg-white/10"
            />
            <div className="relative max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
                <BadgePercent className="size-4" /> Weekend special
              </span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Free delivery on every order above ₹499</h2>
              <p className="mt-2 text-white/85">Stock up on staples and save more — no coupon needed.</p>
              <Button asChild size="xl" variant="secondary" className="mt-6 bg-white text-primary hover:bg-white/90">
                <Link href="/shop">
                  Start saving <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <SectionTitle title="Fresh arrivals" subtitle="Just landed on our shelves." href="/shop?sort=newest" />
        <ProductRow loading={fresh.isLoading} products={fresh.data?.content} />
      </section>

      {/* Why us */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Stagger className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Timer, title: "Delivery in 30 minutes", text: "Dark stores near you mean your order leaves within minutes." },
            { icon: Leaf, title: "Farm-fresh quality", text: "Sourced daily from local farms and trusted brands." },
            { icon: ShieldCheck, title: "Secure & easy returns", text: "Not happy? We'll replace or refund, no questions asked." },
          ].map((f) => (
            <StaggerItem key={f.title}>
              <motion.div whileHover={{ y: -4 }} className="h-full rounded-2xl border border-border bg-card p-6 shadow-sm">
                <span className="grid size-12 place-items-center rounded-xl bg-accent text-primary">
                  <f.icon className="size-6" />
                </span>
                <h3 className="mt-4 font-bold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </>
  );
}

function ProductRow({ loading, products }: { loading: boolean; products?: import("@/lib/types").Product[] }) {
  if (loading)
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  return (
    <Stagger className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products?.map((p, i) => (
        <StaggerItem key={p.id} className="h-full">
          <ProductCard product={p} priority={i < 2} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}
