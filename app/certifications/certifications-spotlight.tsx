"use client"

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import type { PointerEvent } from "react"
import type { Cert } from "@/lib/data"
import { Reveal } from "@/components/site/motion"

export default function CertificationsSpotlight({ certs }: { certs: Cert[] }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-6 sm:grid-cols-2 lg:grid-cols-4">
      {certs.map((c, i) => (
        <Reveal key={c.title} delay={i * 0.08} className="h-full">
          <CertCard cert={c} />
        </Reveal>
      ))}
    </div>
  )
}

function CertCard({ cert }: { cert: Cert }) {
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const rx = useSpring(useTransform(my, [0, 1], [10, -10]), { stiffness: 200, damping: 20 })
  const ry = useSpring(useTransform(mx, [0, 1], [-12, 12]), { stiffness: 200, damping: 20 })
  const glare = useTransform(
    [mx, my],
    ([x, y]: number[]) =>
      `radial-gradient(380px circle at ${x * 100}% ${y * 100}%, rgba(200,220,255,0.22), transparent 55%)`
  )

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width)
    my.set((e.clientY - r.top) / r.height)
  }
  const onLeave = () => {
    mx.set(0.5)
    my.set(0.5)
  }

  return (
    <div className="h-full" style={{ perspective: 1000 }}>
      <motion.a
        href={cert.href}
        target={cert.href ? "_blank" : undefined}
        rel={cert.href ? "noopener noreferrer" : undefined}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="glass group relative block h-full overflow-hidden rounded-3xl p-8"
        aria-label={cert.href ? `View credential: ${cert.title}` : cert.title}
      >
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: glare }} />
        <div className="relative flex aspect-square items-center justify-center" style={{ transform: "translateZ(50px)" }}>
          <div className="absolute inset-[18%] rounded-full bg-[hsl(219_100%_70%/0.25)] blur-3xl transition-opacity duration-500 group-hover:opacity-100 md:opacity-60" />
          <img
            src={cert.image}
            alt={`${cert.title} badge`}
            className="relative h-[78%] w-[78%] object-contain drop-shadow-[0_25px_35px_rgba(0,0,0,0.55)] transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="relative mt-6" style={{ transform: "translateZ(30px)" }}>
          <p className="eyebrow">{cert.issuer}</p>
          <div className="mt-3 flex items-start justify-between gap-3">
            <h2 className="text-xl font-medium leading-snug tracking-tight">{cert.title}</h2>
            {cert.href && <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-white/40 transition-all duration-300 group-hover:rotate-45 group-hover:text-white" />}
          </div>
          {cert.issued && (
            <p className="mt-4 font-mono text-xs uppercase tracking-wider text-white/40">Issued {cert.issued}</p>
          )}
        </div>
      </motion.a>
    </div>
  )
}
