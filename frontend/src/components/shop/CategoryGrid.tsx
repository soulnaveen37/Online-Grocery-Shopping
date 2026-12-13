"use client";

import Link from "next/link";
import { motion } from "motion/react";
import CategoryIcon, { CATEGORY_TINT } from "./CategoryIcon";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { useCategories } from "@/hooks/queries";
import { cn } from "@/lib/utils";

export default function CategoryGrid() {
  const { data, isLoading } = useCategories();

  if (isLoading)
    return (
      <div className="grid grid-cols-4 gap-3 sm:gap-4 lg:grid-cols-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );

  return (
    <Stagger className="grid grid-cols-4 gap-3 sm:gap-4 lg:grid-cols-8" gap={0.05}>
      {data?.map((c) => (
        <StaggerItem key={c.id}>
          <Link href={`/shop?category=${c.slug}`} className="group block">
            <motion.div
              whileHover="hover"
              className={cn(
                "flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-b p-2 text-center shadow-sm ring-1 ring-black/5 transition-shadow group-hover:shadow-lg",
                CATEGORY_TINT[c.slug] ?? "from-orange-100 to-amber-50 text-orange-700",
              )}
            >
              <motion.span
                variants={{ hover: { rotate: [0, -12, 10, -6, 0], scale: 1.15, y: -4 } }}
                transition={{ duration: 0.6 }}
                className="grid size-12 place-items-center rounded-2xl bg-white/80 shadow-sm sm:size-14"
              >
                <CategoryIcon name={c.icon} className="size-6 sm:size-7" />
              </motion.span>
              <span className="text-[11px] font-bold leading-tight text-foreground sm:text-sm">{c.name}</span>
              <span className="hidden text-[11px] text-muted-foreground sm:block">{c.productCount} items</span>
            </motion.div>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
