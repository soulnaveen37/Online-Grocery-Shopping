import type { OrderStatus } from "./types";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** ₹1,234.5 → "₹1,234.50"; whole rupees drop the decimals. */
export function formatINR(value: number) {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? inr.format(rounded).replace(/\.00$/, "")
    : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(rounded);
}

/** Whole-number % off MRP, 0 when no discount. */
export function discountPercent(price: number, mrp: number) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatDate(iso: string, withTime = false) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: "Placed",
  PACKED: "Packed",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const STATUS_FLOW: OrderStatus[] = ["PLACED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];

/** Admin-allowed next statuses (mirrors backend rules). */
export function nextStatuses(status: OrderStatus): OrderStatus[] {
  switch (status) {
    case "PLACED":
      return ["PACKED", "CANCELLED"];
    case "PACKED":
      return ["OUT_FOR_DELIVERY", "CANCELLED"];
    case "OUT_FOR_DELIVERY":
      return ["DELIVERED"];
    default:
      return [];
  }
}

export const FREE_DELIVERY_THRESHOLD = 499;
