"use client";

import { motion } from "motion/react";
import { Clock, Leaf, Truck } from "lucide-react";
import type { ReactNode } from "react";
import Logo from "@/components/layout/Logo";

/** Split-screen layout for sign-in / sign-up: animated brand panel + form. */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-orange-500 to-amber-400 p-12 text-primary-foreground lg:flex lg:flex-col">
        <Logo light />
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            aria-hidden
            className="absolute rounded-full bg-white/10"
            style={{ width: 160 + i * 120, height: 160 + i * 120, right: -40 - i * 60, top: 80 + i * 90 }}
            animate={{ y: [0, -20 - i * 8, 0], x: [0, 10, 0] }}
            transition={{ duration: 6 + i * 2, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
        <div className="relative mt-auto max-w-md">
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-4xl font-extrabold leading-tight">
            Your neighbourhood grocery store, now in your pocket.
          </motion.h2>
          <motion.ul initial="h" animate="s" variants={{ h: {}, s: { transition: { staggerChildren: 0.12, delayChildren: 0.4 } } }} className="mt-8 space-y-3 text-white/90">
            {[
              { icon: Truck, t: "Delivery in 30 minutes" },
              { icon: Leaf, t: "Fresh from local farms" },
              { icon: Clock, t: "Open 7am to 11pm, every day" },
            ].map((f) => (
              <motion.li key={f.t} variants={{ h: { opacity: 0, x: -16 }, s: { opacity: 1, x: 0 } }} className="flex items-center gap-3 font-semibold">
                <span className="grid size-9 place-items-center rounded-xl bg-white/20"><f.icon className="size-5" /></span>
                {f.t}
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </div>

      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Logo className="lg:hidden" />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto my-auto w-full max-w-sm py-10"
        >
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
