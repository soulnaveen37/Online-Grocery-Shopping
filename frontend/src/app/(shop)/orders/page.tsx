"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import { useState } from "react";
import RequireAuth from "@/components/auth/RequireAuth";
import EmptyState from "@/components/cart/EmptyState";
import StatusBadge from "@/components/orders/StatusBadge";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders } from "@/hooks/queries";
import { formatDate, formatINR } from "@/lib/format";

function OrdersList() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useOrders(page);

  if (isLoading)
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  if (!data || data.content.length === 0)
    return <EmptyState icon={Package} title="No orders yet" description="When you place an order it'll show up here with live status." action={{ label: "Start shopping", href: "/shop" }} />;

  return (
    <>
      <Stagger className="space-y-3" key={page}>
        {data.content.map((o) => (
          <StaggerItem key={o.id}>
            <Link
              href={`/orders/${o.id}`}
              className="group flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg sm:flex-row sm:items-center sm:p-5"
            >
              <div className="flex -space-x-3">
                {o.previewImages.slice(0, 3).map((src, i) => (
                  <span key={i} className="relative size-14 overflow-hidden rounded-xl border-2 border-background bg-muted shadow-sm">
                    <Image src={src} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                ))}
                {o.itemCount > 3 && (
                  <span className="grid size-14 place-items-center rounded-xl border-2 border-background bg-accent text-sm font-bold text-accent-foreground">+{o.itemCount - 3}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{o.orderNumber}</p>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatDate(o.createdAt, true)} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-lg font-extrabold tabular-nums">{formatINR(o.total)}</span>
                <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </div>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
      {data.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button variant="outline" size="icon-xl" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <span className="text-sm font-semibold">
            Page {page + 1} of {data.totalPages}
          </span>
          <Button variant="outline" size="icon-xl" disabled={page >= data.totalPages - 1} onClick={() => setPage(page + 1)} aria-label="Next page">
            <ChevronRight />
          </Button>
        </div>
      )}
    </>
  );
}

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">My orders</h1>
      <RequireAuth>
        <OrdersList />
      </RequireAuth>
    </div>
  );
}
