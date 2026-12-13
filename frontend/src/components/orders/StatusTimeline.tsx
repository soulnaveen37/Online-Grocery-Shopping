"use client";

import { motion } from "motion/react";
import { Bike, Check, ClipboardCheck, Home, Package, XCircle } from "lucide-react";
import { STATUS_FLOW, STATUS_LABEL, formatDate } from "@/lib/format";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS = { PLACED: ClipboardCheck, PACKED: Package, OUT_FOR_DELIVERY: Bike, DELIVERED: Home } as const;

/** Vertical timeline that fills step by step up to the current status. */
export default function StatusTimeline({ order }: { order: Order }) {
  if (order.status === "CANCELLED") {
    const at = order.statusHistory.find((h) => h.status === "CANCELLED")?.at ?? order.updatedAt;
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-3 rounded-2xl bg-zinc-100 p-4">
        <XCircle className="size-8 text-zinc-500" />
        <div>
          <p className="font-bold">Order cancelled</p>
          <p className="text-sm text-muted-foreground">{formatDate(at, true)} · Any stock has been returned.</p>
        </div>
      </motion.div>
    );
  }

  const current = STATUS_FLOW.indexOf(order.status);
  const when = (s: string) => order.statusHistory.find((h) => h.status === s)?.at;

  return (
    <ol className="relative">
      {STATUS_FLOW.map((s, i) => {
        const done = i <= current;
        const Icon = ICONS[s as keyof typeof ICONS];
        const at = when(s);
        return (
          <li key={s} className="relative flex gap-4 pb-7 last:pb-0">
            {i < STATUS_FLOW.length - 1 && (
              <span className="absolute left-5 top-10 h-[calc(100%-2.5rem)] w-0.5 bg-muted" aria-hidden>
                <motion.span
                  className="absolute inset-x-0 top-0 bg-primary"
                  initial={{ height: 0 }}
                  animate={{ height: i < current ? "100%" : "0%" }}
                  transition={{ delay: 0.3 + i * 0.35, duration: 0.4 }}
                />
              </span>
            )}
            <motion.span
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15 + i * 0.35, type: "spring", stiffness: 300, damping: 18 }}
              className={cn(
                "relative z-10 grid size-10 shrink-0 place-items-center rounded-full",
                done ? "bg-primary text-primary-foreground shadow-md shadow-primary/30" : "bg-muted text-muted-foreground",
              )}
            >
              {done && i < current ? <Check className="size-5" /> : <Icon className="size-5" />}
              {i === current && order.status !== "DELIVERED" && <span className="absolute inset-0 animate-ping rounded-full bg-primary/30" />}
            </motion.span>
            <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.35 }} className="pt-1.5">
              <p className={cn("font-bold", !done && "text-muted-foreground")}>{STATUS_LABEL[s]}</p>
              <p className="text-xs text-muted-foreground">{at ? formatDate(at, true) : i === current + 1 ? "Up next" : "Pending"}</p>
            </motion.div>
          </li>
        );
      })}
    </ol>
  );
}
