"use client";

import { animate, motion, useInView, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const EASE = [0.22, 1, 0.36, 1];

/** Fades + lifts its children in when scrolled into view (once). */
export function Reveal({ children, delay = 0, y = 28, x = 0, className, as = "div", amount = 0.2 }) {
  const Comp = motion[as] ?? motion.div;
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </Comp>
  );
}

/** Parent that staggers <StaggerItem> children as the group enters the viewport. */
export function Stagger({ children, className, stagger = 0.08, delay = 0 }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.12 }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 32, scale: 0.98 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Headline that reveals word by word, like a classic editorial title sequence. */
export function SplitWords({ text, className, delay = 0, italicWords = [] }) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
          <motion.span
            className={`inline-block ${italicWords.includes(i) ? "italic text-clay" : ""}`}
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: delay + i * 0.07 }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Image that drifts slower than the page for a parallax depth effect. */
export function Parallax({ children, className, offset = 60 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);
  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ""}`}>
      <motion.div style={{ y }} className="h-[calc(100%+120px)] -mt-[60px] w-full">
        {children}
      </motion.div>
    </div>
  );
}

/** Animated number that counts up when visible. */
export function CountUp({ value = 0, format = (v) => Math.round(v).toLocaleString("en-IN"), duration = 1.6, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [display, setDisplay] = useState(() => format(0));

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, Number(value) || 0, {
      duration, ease: EASE, onUpdate: (v) => setDisplay(format(v)),
    });
    return () => controls.stop();
    // format is intentionally not a dependency: inline formatters would restart the animation on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value, duration]);

  return <span ref={ref} className={className}>{display}</span>;
}

export { motion, EASE };
