"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminMessages, useMarkMessageRead } from "@/hooks/queries";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function AdminMessages() {
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading } = useAdminMessages(page);
  const markRead = useMarkMessageRead();

  const toggle = (id: number, read: boolean) => {
    setOpenId(openId === id ? null : id);
    if (!read) markRead.mutate(id);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Messages</h1>
        <p className="text-sm text-muted-foreground">Customer enquiries from the contact form.</p>
      </div>
      {isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !data || data.content.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">No messages yet.</p>
      ) : (
        <ul className="space-y-3">
          {data.content.map((m, i) => (
            <motion.li key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className={cn("overflow-hidden rounded-2xl border bg-card shadow-sm", m.read ? "border-border" : "border-primary/40")}>
              <button type="button" onClick={() => toggle(m.id, m.read)} aria-expanded={openId === m.id} className="flex w-full items-center gap-3 p-4 text-left">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", m.read ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground")}>
                  {m.read ? <MailOpen className="size-5" /> : <Mail className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate", !m.read && "font-bold")}>{m.subject}</span>
                  <span className="block truncate text-sm text-muted-foreground">{m.name} · {m.email}</span>
                </span>
                <span className="hidden text-xs text-muted-foreground sm:block">{formatDate(m.createdAt, true)}</span>
                <motion.span animate={{ rotate: openId === m.id ? 180 : 0 }}><ChevronDown className="size-5 text-muted-foreground" /></motion.span>
              </button>
              <AnimatePresence initial={false}>
                {openId === m.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="border-t border-border px-4 pb-4 pt-3 text-sm">
                      <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                      <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="mt-3 inline-block font-bold text-primary">Reply by email →</a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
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
