"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Friendly empty state with a bobbing icon. */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
  onAction?: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center px-6 py-14 text-center">
      <motion.div
        animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="grid size-20 place-items-center rounded-3xl bg-accent text-primary"
      >
        <Icon className="size-9" />
      </motion.div>
      <h3 className="mt-5 text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>
      {action && (
        <Button asChild size="xl" className="mt-6" onClick={onAction}>
          <Link href={action.href}>{action.label}</Link>
        </Button>
      )}
    </motion.div>
  );
}
