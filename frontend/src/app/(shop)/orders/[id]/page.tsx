"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, Loader2, MapPin, PackageX, Printer, Receipt, XCircle } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import RequireAuth from "@/components/auth/RequireAuth";
import EmptyState from "@/components/cart/EmptyState";
import StatusBadge from "@/components/orders/StatusBadge";
import StatusTimeline from "@/components/orders/StatusTimeline";
import { AnimatedCheck, Confetti } from "@/components/motion/Celebrate";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCancelOrder, useOrder } from "@/hooks/queries";
import { formatDate, formatINR } from "@/lib/format";
import { ApiError } from "@/lib/api";

const PAYMENT_LABEL = { COD: "Cash on delivery", UPI: "UPI", CARD: "Card" } as const;

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const placed = useSearchParams().get("placed") === "1";
  const { data: order, isLoading, error } = useOrder(Number(id));
  const cancel = useCancelOrder();
  const [confirm, setConfirm] = useState(false);

  if (isLoading) return <Skeleton className="h-[520px] rounded-3xl" />;
  if (error || !order)
    return (
      <EmptyState
        icon={PackageX}
        title={error instanceof ApiError && error.status === 404 ? "Order not found" : "Couldn't load this order"}
        description="It may belong to another account or no longer exist."
        action={{ label: "Back to orders", href: "/orders" }}
      />
    );

  return (
    <div className="space-y-6">
      {placed && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="no-print relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-amber-400 p-8 text-center text-primary-foreground shadow-xl shadow-primary/25"
        >
          <Confetti />
          <div className="mx-auto w-fit text-white">
            <AnimatedCheck />
          </div>
          <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-4 text-2xl font-extrabold sm:text-3xl">
            Order placed successfully!
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-1 text-white/90">
            {order.orderNumber} · We&apos;re packing your groceries now.
          </motion.p>
        </motion.div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{order.orderNumber}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Placed on {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="no-print flex gap-2">
          <Button variant="outline" size="xl" onClick={() => window.print()}>
            <Printer /> Invoice
          </Button>
          {order.status === "PLACED" && (
            <Button variant="destructive" size="xl" onClick={() => setConfirm(true)}>
              <XCircle /> Cancel
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-extrabold"><Receipt className="size-5 text-primary" /> Items</h2>
            <ul className="divide-y divide-border">
              {order.items.map((it, i) => (
                <motion.li key={it.productId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 py-3">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                    <Image src={it.imageUrl} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{it.name}</span>
                    <span className="text-sm text-muted-foreground">{it.unit} · {it.quantity} × {formatINR(it.price)}</span>
                  </span>
                  <span className="font-bold tabular-nums">{formatINR(it.lineTotal)}</span>
                </motion.li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-dashed border-border pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatINR(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="tabular-nums">{order.deliveryFee === 0 ? "FREE" : formatINR(order.deliveryFee)}</dd></div>
              <div className="flex justify-between text-base font-extrabold"><dt>Total paid</dt><dd className="tabular-nums">{formatINR(order.total)}</dd></div>
            </dl>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="mb-5 font-extrabold">Order status</h2>
            <StatusTimeline order={order} />
          </section>
          <section className="space-y-4 rounded-3xl border border-border bg-card p-5 text-sm shadow-sm sm:p-6">
            <div>
              <h3 className="mb-1 flex items-center gap-2 font-bold"><MapPin className="size-4 text-primary" /> Delivery address</h3>
              <p>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}</p>
              <p>{order.address.city}, {order.address.state} {order.address.pincode}</p>
              <p className="text-muted-foreground">{order.phone}</p>
            </div>
            <div>
              <h3 className="mb-1 font-bold">Payment</h3>
              <p>{PAYMENT_LABEL[order.paymentMethod]}{order.paymentRef ? ` · ${order.paymentRef}` : ""}</p>
            </div>
          </section>
        </aside>
      </div>

      <Link href="/orders" className="no-print inline-flex items-center gap-1 text-sm font-bold text-primary">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this order?</DialogTitle>
            <DialogDescription>{order.orderNumber} will be cancelled and the items returned to stock. This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="xl">Keep order</Button>
            </DialogClose>
            <Button
              variant="destructive"
              size="xl"
              disabled={cancel.isPending}
              onClick={() =>
                cancel.mutate(order.id, {
                  onSuccess: () => {
                    toast.success("Order cancelled");
                    setConfirm(false);
                  },
                  onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't cancel"),
                })
              }
            >
              {cancel.isPending && <Loader2 className="animate-spin" />} Yes, cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function OrderPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <RequireAuth>
        <Suspense fallback={<Skeleton className="h-[520px] rounded-3xl" />}>
          <OrderDetail />
        </Suspense>
      </RequireAuth>
    </div>
  );
}
