"use client";

import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** − qty + with the number flipping up/down on change. */
export default function QuantityStepper({
  value,
  max,
  onChange,
  size = "md",
  className,
  removeAtOne = false,
}: {
  value: number;
  max: number;
  onChange: (next: number) => void;
  size?: "sm" | "md";
  className?: string;
  /** Show a trash icon instead of minus when quantity is 1. */
  removeAtOne?: boolean;
}) {
  // Track the previous value in state (React's recommended pattern) to know the flip direction.
  const [prev, setPrev] = useState(value);
  const [dir, setDir] = useState(1);
  if (value !== prev) {
    setDir(value > prev ? 1 : -1);
    setPrev(value);
  }
  const btn = size === "sm" ? "size-9" : "size-11";
  const atMax = value >= max;

  return (
    <div className={cn("inline-flex items-center rounded-xl border border-border bg-background", className)}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className={cn(btn, "grid place-items-center rounded-l-xl text-foreground/70 transition hover:bg-accent hover:text-primary active:scale-90")}
        aria-label={removeAtOne && value === 1 ? "Remove item" : "Decrease quantity"}
      >
        {removeAtOne && value === 1 ? <Trash2 className="size-4" /> : <Minus className="size-4" />}
      </button>
      <span className={cn("relative grid h-full place-items-center overflow-hidden font-bold tabular-nums", size === "sm" ? "w-8 text-sm" : "w-10")} aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.span
            key={value}
            custom={dir}
            initial={{ y: dir * 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: dir * -18, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        onClick={() => !atMax && onChange(value + 1)}
        disabled={atMax}
        className={cn(btn, "grid place-items-center rounded-r-xl text-foreground/70 transition hover:bg-accent hover:text-primary active:scale-90 disabled:opacity-40")}
        aria-label="Increase quantity"
        title={atMax ? `Only ${max} in stock` : undefined}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
