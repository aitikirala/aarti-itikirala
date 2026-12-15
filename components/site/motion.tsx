"use client"

import { motion, useReducedMotion } from "framer-motion"
import { useCallback, type CSSProperties, type ElementType, type PointerEvent, type ReactNode } from "react"
import { cn } from "@/lib/utils"

const ease = [0.22, 1, 0.36, 1] as const

/** Fades + lifts its children into view once, as they scroll in. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : y, filter: reduce ? "none" : "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, ease, delay }}
    >
      {children}
    </motion.div>
  )
}

/** Card whose border and surface catch a chrome glint that tracks the cursor. */
export function ShineCard({
  children,
  className,
  as,
  style,
  ...rest
}: {
  children: ReactNode
  className?: string
  as?: ElementType
  style?: CSSProperties
  [key: string]: unknown
}) {
  const Comp = (as ?? "div") as ElementType
  const onMove = useCallback((e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty("--mx", `${e.clientX - r.left}px`)
    el.style.setProperty("--my", `${e.clientY - r.top}px`)
  }, [])
  return (
    <Comp
      onPointerMove={onMove}
      className={cn("shine-card glass rounded-3xl", className)}
      style={style}
      {...rest}
    >
      {children}
    </Comp>
  )
}

export function PageHeader({
  index,
  eyebrow,
  title,
  accent,
  intro,
}: {
  index: string
  eyebrow: string
  title: string
  accent: string
  intro?: string
}) {
  return (
    <header className="mx-auto max-w-6xl px-6 pb-12 pt-36 md:pb-16 md:pt-44">
      <Reveal>
        <p className="eyebrow mb-6 flex items-center gap-3">
          <span className="text-white/40">{index}</span>
          <span className="h-px w-10 bg-white/20" />
          {eyebrow}
        </p>
      </Reveal>
      <Reveal delay={0.08}>
        <h1 className="font-serif text-6xl leading-[0.9] tracking-tight md:text-8xl">
          {title} <span className="chrome-text italic">{accent}</span>
        </h1>
      </Reveal>
      {intro && (
        <Reveal delay={0.16}>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground">{intro}</p>
        </Reveal>
      )}
    </header>
  )
}
