"use client"

import { motion, useScroll, useSpring } from "framer-motion"
import { useRef } from "react"
import type { Job } from "@/lib/data"
import { Reveal, ShineCard } from "@/components/site/motion"

export default function WorkTimeline({ jobs }: { jobs: Job[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })

  return (
    <div ref={ref} className="relative mx-auto max-w-6xl px-6">
      {/* rail */}
      <div className="absolute bottom-0 left-6 top-0 w-px bg-white/10 md:left-[calc(25%+1.5rem)]" />
      <motion.div
        className="absolute left-6 top-0 w-px origin-top md:left-[calc(25%+1.5rem)]"
        style={{
          scaleY: fill,
          height: "100%",
          background: "linear-gradient(180deg, #f2f6ff, #8fb4ff 40%, #2e4f9e)",
          boxShadow: "0 0 12px 1px rgba(143,180,255,0.6)",
        }}
      />

      <ol className="space-y-16 md:space-y-24">
        {jobs.map((job, i) => (
          <li key={job.company + job.title} className="relative grid gap-6 pl-10 md:grid-cols-[25%_1fr] md:gap-12 md:pl-0">
            {/* bead */}
            <span
              className="absolute left-0 top-2 h-3 w-3 -translate-x-1/2 rounded-full md:left-[25%] md:top-3"
              style={{
                marginLeft: 0,
                background: "radial-gradient(circle at 35% 30%, #ffffff, #9db6f0 45%, #1f3a7a 100%)",
                boxShadow: "0 0 0 4px hsl(224 70% 5%), 0 0 18px rgba(143,180,255,0.7)",
              }}
            />
            <Reveal className="md:pr-10 md:text-right">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[hsl(219_60%_72%)]">{job.date}</p>
              <p className="mt-3 font-serif text-3xl leading-tight md:text-4xl">{job.company}</p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-white/30">
                {String(jobs.length - i).padStart(2, "0")} / {String(jobs.length).padStart(2, "0")}
              </p>
            </Reveal>
            <Reveal delay={0.08} className="md:pl-6">
              <ShineCard className="p-7 md:p-9">
                <h2 className="text-2xl font-medium tracking-tight md:text-3xl">{job.title}</h2>
                <ul className="mt-6 space-y-4">
                  {job.points.map((pt) => (
                    <li key={pt} className="flex gap-4 leading-relaxed text-white/75">
                      <span className="mt-[0.7em] h-1 w-1 shrink-0 rounded-full bg-[hsl(219_100%_80%)]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-2">
                  {job.tags.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
              </ShineCard>
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  )
}
