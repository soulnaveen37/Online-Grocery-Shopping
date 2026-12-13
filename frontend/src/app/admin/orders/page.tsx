"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import StatusBadge from "@/components/orders/StatusBadge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrders, useUpdateOrderStatus } from "@/hooks/queries";
import { STATUS_LABEL, formatDate, formatINR, nextStatuses } from "@/lib/format";
import { ApiError } from "@/lib/api";
import type { AdminOrderSummary, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILTERS: (OrderStatus | "ALL")[] = ["ALL", "PLACED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

function StatusMenu({ order }: { order: AdminOrderSummary }) {
  const update = useUpdateOrderStatus();
  const options = nextStatuses(order.status);
  if (options.length === 0) return <StatusBadge status={order.status} />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex items-center gap-1 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/30" aria-label={`Change status of ${order.orderNumber}`}>
        <StatusBadge status={order.status} />
        <ChevronDown className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        {options.map((s) => (
          <DropdownMenuItem
            key={s}
            variant={s === "CANCELLED" ? "destructive" : "default"}
            onSelect={() =>
              update.mutate(
                { id: order.id, status: s },
                {
                  onSuccess: () => toast.success(`${order.orderNumber} → ${STATUS_LABEL[s]}`),
                  onError: (e) => toast.error(e instanceof ApiError ? e.message : "Update failed"),
                },
              )
            }
          >
            {STATUS_LABEL[s]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function OrdersContent() {
  const initialQ = useSearchParams().get("q") ?? "";
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const [q, setQ] = useState(initialQ);
  const [page, setPage] = useState(0);
  const { data, isLoading } = useAdminOrders({ status: status === "ALL" ? undefined : status, q: q || undefined, page });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Orders</h1>
        <p className="text-sm text-muted-foreground">{data ? `${data.totalElements} orders` : "Loading…"}</p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
          <div className="flex w-max gap-1 rounded-xl bg-muted p-1">
            {FILTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setStatus(s); setPage(0); }}
                className={cn("relative h-9 rounded-lg px-3 text-sm font-semibold", status === s ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {status === s && <motion.span layoutId="order-filter" className="absolute inset-0 rounded-lg bg-background shadow-sm" />}
                <span className="relative">{s === "ALL" ? "All" : STATUS_LABEL[s]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(0); }}
            placeholder="Order # or customer email"
            aria-label="Search orders"
            className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : data && data.content.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">No orders match these filters.</p>
      ) : (
        <ul className="space-y-3">
          {data?.content.map((o, i) => (
            <motion.li
              key={o.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex -space-x-3">
                {o.previewImages.slice(0, 3).map((src, j) => (
                  <span key={j} className="relative size-11 overflow-hidden rounded-lg border-2 border-background bg-muted">
                    <Image src={src} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{o.orderNumber}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {o.customerName} · {o.customerEmail}
                </p>
                <p className="text-xs text-muted-foreground">{formatDate(o.createdAt, true)} · {o.itemCount} items</p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="font-extrabold tabular-nums">{formatINR(o.total)}</span>
                <StatusMenu order={o} />
              </div>
            </motion.li>
          ))}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="icon-xl" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
          <span className="text-sm font-semibold">Page {page + 1} of {data.totalPages}</span>
          <Button variant="outline" size="icon-xl" disabled={page >= data.totalPages - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight /></Button>
        </div>
      )}
    </div>
  );
}

export default function AdminOrders() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <OrdersContent />
    </Suspense>
  );
}
