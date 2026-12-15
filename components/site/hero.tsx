"use client"

import dynamic from "next/dynamic"
import { motion } from "framer-motion"
import type { ReactNode } from "react"
import { profile } from "@/lib/data"

const Mercury = dynamic(() => import("@/components/mercury"), { ssr: false })

const ease = [0.22, 1, 0.36, 1] as const

export default function Hero() {
  return (
    <section className="relative h-[100svh] min-h-[620px] w-full overflow-hidden bg-[#040a1a]">
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 2.2, ease }}
      >
        <Mercury className="absolute inset-0 h-full w-full touch-pan-y" />
      </motion.div>

      {/* readability gradient on the text side + fade into the page */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040a1a]/70 via-transparent to-transparent md:from-[#040a1a]/60" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />

      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-20 md:px-10 md:pb-24">
        <motion.p
          className="eyebrow mb-6 flex items-center gap-3"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease, delay: 0.5 }}
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[hsl(219_100%_78%)] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[hsl(219_100%_80%)]" />
          </span>
          {profile.role} · {profile.company}
        </motion.p>

        <h1 className="font-serif text-[clamp(4rem,13vw,11.5rem)] leading-[0.82] tracking-[-0.02em] drop-shadow-[0_6px_30px_rgba(2,6,20,0.7)]">
          <Line delay={0.6}>Aarti</Line>
          <Line delay={0.75}>
            <span className="chrome-text italic pr-[0.08em]">Itikirala</span>
          </Line>
        </h1>

        <motion.div
          className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease, delay: 1.05 }}
        >
          <p className="max-w-md text-lg leading-relaxed text-white/75">{profile.tagline}</p>
          <div className="hidden items-center gap-6 font-mono text-[11px] uppercase tracking-[0.2em] text-white/50 md:flex">
            <span>Roll through beads</span>
            <span className="h-px w-6 bg-white/25" />
            <span>Hold to gather</span>
            <span className="h-px w-6 bg-white/25" />
            <span>Release to scatter</span>
          </div>
        </motion.div>
      </div>

      <motion.div
        className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 1 }}
      >
        <div className="flex h-9 w-5 justify-center rounded-full border border-white/25 pt-2">
          <span className="block h-1.5 w-1 rounded-full bg-white/70" style={{ animation: "scroll-dot 1.8s ease-in-out infinite" }} />
        </div>
      </motion.div>
    </section>
  )
}

function Line({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <motion.span
        className="block"
        initial={{ y: "105%" }}
        animate={{ y: 0 }}
        transition={{ duration: 1.2, ease, delay }}
      >
        {children}
      </motion.span>
    </span>
  )
}
