"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, SearchX, X } from "lucide-react";
import { Suspense } from "react";
import ProductCard, { ProductCardSkeleton } from "@/components/shop/ProductCard";
import CategoryIcon from "@/components/shop/CategoryIcon";
import EmptyState from "@/components/cart/EmptyState";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories, useProducts } from "@/hooks/queries";
import type { ProductSort } from "@/lib/types";
import { cn } from "@/lib/utils";

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest first" },
];

function ShopContent() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = params.get("q") ?? undefined;
  const category = params.get("category") ?? undefined;
  const featured = params.get("featured") === "true" || undefined;
  const sort = (params.get("sort") as ProductSort) ?? "relevance";
  const page = Math.max(0, Number(params.get("page") ?? 0) || 0);

  const { data: categories } = useCategories();
  const { data, isLoading, isFetching, isError, refetch } = useProducts({ q, category, featured, sort, page, size: 12 });

  const setParam = (updates: Record<string, string | undefined>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    if (!("page" in updates)) sp.delete("page");
    router.push(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: "page" in updates });
  };

  const activeCategory = categories?.find((c) => c.slug === category);
  const title = q ? `Results for “${q}”` : featured ? "Today's offers" : activeCategory?.name ?? "All products";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <motion.h1 key={title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {title}
          </motion.h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data ? `${data.totalElements} product${data.totalElements === 1 ? "" : "s"}` : "Loading products…"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(q || featured) && (
            <Button variant="outline" size="xl" onClick={() => setParam({ q: undefined, featured: undefined })}>
              <X /> Clear
            </Button>
          )}
          <Select value={sort} onValueChange={(v) => setParam({ sort: v === "relevance" ? undefined : v })}>
            <SelectTrigger className="h-11 w-full min-w-48 rounded-xl data-[size=default]:h-11 sm:w-52" aria-label="Sort products">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Category chips with a sliding active indicator */}
      <div className="-mx-4 mt-6 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2">
          {[{ slug: undefined, name: "All", icon: "Package" }, ...(categories ?? [])].map((c) => {
            const active = (c.slug ?? undefined) === category;
            return (
              <button
                key={c.slug ?? "all"}
                type="button"
                onClick={() => setParam({ category: c.slug })}
                className={cn(
                  "relative flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
                  active ? "border-transparent text-primary-foreground" : "border-border bg-background text-foreground/80 hover:border-primary/40 hover:text-primary",
                )}
                aria-pressed={active}
              >
                {active && <motion.span layoutId="cat-chip" className="absolute inset-0 -z-0 rounded-full bg-primary shadow-md shadow-primary/30" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                <span className="relative flex items-center gap-2">
                  <CategoryIcon name={c.icon} className="size-4" />
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={cn("mt-6 transition-opacity", isFetching && !isLoading && "opacity-60")}>
        {isError ? (
          <EmptyState icon={SearchX} title="Couldn't load products" description="Check your connection and try again." />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : data && data.content.length === 0 ? (
          <EmptyState icon={SearchX} title="No products found" description="Try a different search or browse another category." action={{ label: "Browse all products", href: "/shop" }} />
        ) : (
          <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {data?.content.map((p, i) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: Math.min(i, 8) * 0.035, type: "spring", stiffness: 300, damping: 28 }}
                  className="h-full"
                >
                  <ProductCard product={p} priority={i < 4} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
          <Button variant="outline" size="icon-xl" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          {Array.from({ length: data.totalPages }).map((_, i) => (
            <Button
              key={i}
              variant={i === page ? "default" : "ghost"}
              size="icon-xl"
              onClick={() => setParam({ page: String(i) })}
              aria-current={i === page ? "page" : undefined}
              className="hidden sm:inline-flex"
            >
              {i + 1}
            </Button>
          ))}
          <span className="px-3 text-sm font-semibold sm:hidden">
            {page + 1} / {data.totalPages}
          </span>
          <Button variant="outline" size="icon-xl" disabled={page >= data.totalPages - 1} onClick={() => setParam({ page: String(page + 1) })} aria-label="Next page">
            <ChevronRight />
          </Button>
        </nav>
      )}
      {isError && (
        <div className="mt-4 flex justify-center">
          <Button onClick={() => refetch()} size="xl">Retry</Button>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl" />}>
      <ShopContent />
    </Suspense>
  );
}
