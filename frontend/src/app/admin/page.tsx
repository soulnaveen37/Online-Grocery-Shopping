"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { AlertTriangle, IndianRupee, Package, ShoppingCart, Users } from "lucide-react";
import { CountUp, Stagger, StaggerItem } from "@/components/motion/primitives";
import StatusBadge from "@/components/orders/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminStats } from "@/hooks/queries";
import { STATUS_LABEL, formatDate, formatINR } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

function RevenueChart({ data }: { data: { date: string; revenue: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  return (
    <div className="flex h-56 items-end gap-2 sm:gap-4">
      {data.map((d, i) => {
        const h = (d.revenue / max) * 100;
        return (
          <div key={d.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span className="text-[10px] font-bold tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:text-xs">{formatINR(d.revenue)}</span>
            <motion.div
              className="w-full max-w-12 rounded-t-xl bg-gradient-to-t from-primary to-amber-400 shadow-md shadow-primary/20"
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(h, 2)}%` }}
              transition={{ delay: 0.2 + i * 0.07, type: "spring", stiffness: 120, damping: 18 }}
            />
            <span className="text-[10px] font-semibold text-muted-foreground sm:text-xs">{new Date(d.date).toLocaleDateString("en-IN", { weekday: "short" })}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminDashboard() {
  const { data, isLoading } = useAdminStats();

  if (isLoading || !data)
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );

  const cards = [
    { label: "Revenue", value: data.revenue, icon: IndianRupee, fmt: (n: number) => formatINR(Math.round(n)), tint: "bg-orange-100 text-orange-700" },
    { label: "Orders", value: data.orders, icon: ShoppingCart, tint: "bg-blue-100 text-blue-700" },
    { label: "Customers", value: data.customers, icon: Users, tint: "bg-violet-100 text-violet-700" },
    { label: "Products", value: data.products, icon: Package, tint: "bg-emerald-100 text-emerald-700" },
  ];
  const statusTotal = Object.values(data.ordersByStatus).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Store performance at a glance.</p>
      </div>

      <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <StaggerItem key={c.label}>
            <motion.div whileHover={{ y: -4 }} className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
              <span className={`grid size-10 place-items-center rounded-xl ${c.tint}`}><c.icon className="size-5" /></span>
              <p className="mt-4 text-xs font-semibold text-muted-foreground sm:text-sm">{c.label}</p>
              <p className="text-xl font-extrabold tabular-nums sm:text-3xl">
                <CountUp to={c.value} format={c.fmt} />
              </p>
            </motion.div>
          </StaggerItem>
        ))}
      </Stagger>

      {data.lowStock > 0 && (
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="size-5 shrink-0" />
          <span><b>{data.lowStock}</b> product{data.lowStock === 1 ? " is" : "s are"} running low on stock.</span>
          <Link href="/admin/products" className="ml-auto font-bold underline">Review</Link>
        </motion.div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="font-extrabold">Revenue · last 7 days</h2>
          <p className="mb-6 text-sm text-muted-foreground">Excludes cancelled orders</p>
          <RevenueChart data={data.revenueLast7Days} />
        </section>
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 font-extrabold">Orders by status</h2>
          <ul className="space-y-4">
            {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s, i) => (
              <li key={s}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-semibold">{STATUS_LABEL[s]}</span>
                  <span className="tabular-nums text-muted-foreground">{data.ordersByStatus[s] ?? 0}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    initial={{ width: 0 }}
                    animate={{ width: `${((data.ordersByStatus[s] ?? 0) / statusTotal) * 100}%` }}
                    transition={{ delay: 0.3 + i * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-extrabold">Recent orders</h2>
          <Link href="/admin/orders" className="text-sm font-bold text-primary">View all</Link>
        </div>
        {data.recentOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recentOrders.map((o, i) => (
              <motion.li key={o.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                <Link href={`/admin/orders?q=${o.orderNumber}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-primary">
                  <span className="font-bold">{o.orderNumber}</span>
                  <StatusBadge status={o.status} />
                  <span className="text-sm text-muted-foreground">{formatDate(o.createdAt, true)}</span>
                  <span className="ml-auto font-bold tabular-nums">{formatINR(o.total)}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
