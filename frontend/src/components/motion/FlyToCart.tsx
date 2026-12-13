"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useAppDispatch } from "@/store";
import { bumpCart } from "@/store/uiSlice";

type Flight = { id: number; src: string; from: DOMRect; to: DOMRect };

const EVENT = "fc:fly-to-cart";

/** Trigger the fly-to-cart animation from an image element. */
export function flyToCart(img: HTMLElement | null, src: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { img, src } }));
}

/** Visible cart target: header button on desktop, bottom-nav button on mobile. */
function findTarget(): DOMRect | null {
  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]"));
  const visible = targets.find((t) => t.offsetParent !== null && t.getBoundingClientRect().width > 0);
  return visible ? visible.getBoundingClientRect() : null;
}

/** Renders flying thumbnails; mount once in the shop layout. */
export function FlyToCartLayer() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const dispatch = useAppDispatch();

  useEffect(() => {
    let id = 0;
    const onFly = (e: Event) => {
      const { img, src } = (e as CustomEvent<{ img: HTMLElement | null; src: string }>).detail;
      const to = findTarget();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!img || !to || reduce) {
        dispatch(bumpCart());
        return;
      }
      setFlights((f) => [...f, { id: ++id, src, from: img.getBoundingClientRect(), to }]);
    };
    window.addEventListener(EVENT, onFly);
    return () => window.removeEventListener(EVENT, onFly);
  }, [dispatch]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[70]" aria-hidden>
      <AnimatePresence>
        {flights.map((f) => {
          const size = Math.min(f.from.width, f.from.height, 140);
          const startX = f.from.left + f.from.width / 2 - size / 2;
          const startY = f.from.top + f.from.height / 2 - size / 2;
          const endX = f.to.left + f.to.width / 2 - size / 2;
          const endY = f.to.top + f.to.height / 2 - size / 2;
          return (
            <motion.img
              key={f.id}
              src={f.src}
              alt=""
              className="absolute rounded-2xl object-cover shadow-2xl ring-4 ring-white"
              style={{ width: size, height: size, left: 0, top: 0 }}
              initial={{ x: startX, y: startY, scale: 1, opacity: 1, rotate: 0 }}
              animate={{
                x: [startX, (startX + endX) / 2, endX],
                y: [startY, Math.min(startY, endY) - 120, endY],
                scale: [1, 0.7, 0.12],
                rotate: [0, -12, 8],
                opacity: [1, 1, 0.6],
              }}
              transition={{ duration: 0.8, ease: [0.45, 0, 0.2, 1], times: [0, 0.45, 1] }}
              onAnimationComplete={() => {
                dispatch(bumpCart());
                setFlights((all) => all.filter((x) => x.id !== f.id));
              }}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
