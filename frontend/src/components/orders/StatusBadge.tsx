import { STATUS_LABEL } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES: Record<OrderStatus, string> = {
  PLACED: "bg-blue-50 text-blue-700 ring-blue-600/20",
  PACKED: "bg-amber-50 text-amber-800 ring-amber-600/20",
  OUT_FOR_DELIVERY: "bg-orange-50 text-orange-700 ring-orange-600/20",
  DELIVERED: "bg-green-50 text-green-700 ring-green-600/20",
  CANCELLED: "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
};

export default function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset", STYLES[status], className)}>
      <span className={cn("size-1.5 rounded-full bg-current", status === "OUT_FOR_DELIVERY" && "animate-pulse")} />
      {STATUS_LABEL[status]}
    </span>
  );
}
