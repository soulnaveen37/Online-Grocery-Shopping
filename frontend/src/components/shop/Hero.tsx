"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Clock, Sparkles, Truck } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/queries";

const headline = ["Fresh", "groceries,", "delivered", "in", "minutes."];

/** Floating bubble positions for produce images around the hero. */
const bubbles = [
  { className: "left-[6%] top-[8%] size-28 sm:size-36", depth: 60, delay: 0 },
  { className: "right-[4%] top-[2%] size-24 sm:size-32", depth: -40, delay: 0.4 },
  { className: "left-[18%] bottom-[4%] size-20 sm:size-28", depth: 80, delay: 0.8 },
  { className: "right-[2%] bottom-[6%] size-28 sm:size-36", depth: -70, delay: 0.2 },
  { className: "left-[30%] top-[28%] size-36 sm:size-48", depth: 30, delay: 0.6 },
];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const { data } = useProducts({ featured: true, size: 5 });
  const imgs = data?.content.slice(0, 5) ?? [];

  return (
    <section ref={ref} className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_80%_20%,oklch(0.93_0.07_60),transparent),radial-gradient(50%_50%_at_10%_90%,oklch(0.95_0.05_80),transparent)]" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-8 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pb-20 md:pt-14">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.05 }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/80 px-3 py-1.5 text-xs font-bold text-primary shadow-sm backdrop-blur"
          >
            <Sparkles className="size-3.5" /> Flat 20% off your first order
          </motion.span>

          <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            {headline.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
                <motion.span
                  className={`inline-block ${w.startsWith("delivered") ? "text-primary" : ""}`}
                  initial={{ y: "110%", rotate: 4 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ delay: 0.15 + i * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                >
                  {w}&nbsp;
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg"
          >
            Farm-fresh fruits, crisp vegetables, dairy and pantry staples — hand-picked and at your door in under 30 minutes.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.75 } } }}
            className="mt-8 flex flex-wrap gap-3"
          >
            {[
              <Button key="a" asChild size="xl" className="h-12 px-6 text-base shadow-lg shadow-primary/30">
                <Link href="/shop">
                  Shop now <ArrowRight />
                </Link>
              </Button>,
              <Button key="b" asChild size="xl" variant="outline" className="h-12 bg-background/70 px-6 text-base">
                <Link href="/shop?featured=true">Today&apos;s offers</Link>
              </Button>,
            ].map((b, i) => (
              <motion.div key={i} variants={{ hidden: { opacity: 0, scale: 0.8, y: 10 }, show: { opacity: 1, scale: 1, y: 0 } }}>
                {b}
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-foreground/80"
          >
            <span className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-accent text-primary"><Clock className="size-4" /></span>30-min delivery</span>
            <span className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-accent text-primary"><Truck className="size-4" /></span>Free over ₹499</span>
          </motion.div>
        </div>

        {/* Floating produce collage */}
        <div className="relative mx-auto aspect-square w-full max-w-[520px]">
          <motion.div
            aria-hidden
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-[12%] rounded-full bg-gradient-to-br from-primary/25 via-orange-200/50 to-amber-100"
          />
          <motion.div
            aria-hidden
            animate={{ rotate: 360 }}
            transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
            className="absolute inset-[4%] rounded-full border-2 border-dashed border-primary/25"
          />
          {bubbles.map((b, i) => (
            <Bubble key={i} {...b} index={i} progress={scrollYProgress} src={imgs[i]?.imageUrl} alt={imgs[i]?.name ?? ""} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Bubble({
  className,
  depth,
  delay,
  index,
  progress,
  src,
  alt,
}: {
  className: string;
  depth: number;
  delay: number;
  index: number;
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  src?: string;
  alt: string;
}) {
  const y = useTransform(progress, [0, 1], [0, depth * 3]);
  return (
    <motion.div style={{ y }} className={`absolute ${className}`}>
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, y: [0, -12, 0] }}
        transition={{
          scale: { delay: 0.5 + delay, type: "spring", stiffness: 200, damping: 14 },
          opacity: { delay: 0.5 + delay },
          y: { delay: 1.2 + delay, duration: 3.2 + index * 0.4, repeat: Infinity, ease: "easeInOut" },
        }}
        className="relative size-full overflow-hidden rounded-full border-4 border-background bg-muted shadow-xl shadow-orange-900/10"
      >
        {src && <Image src={src} alt={alt} fill sizes="208px" className="object-cover" priority={index < 2} />}
      </motion.div>
    </motion.div>
  );
}
