import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowUpRight, Github } from "lucide-react"
import { PageHeader, Reveal, ShineCard } from "@/components/site/motion"
import { projects } from "@/lib/data"

export const metadata: Metadata = {
  title: "Projects — Aarti Itikirala",
  description: "Projects built by Aarti Itikirala",
}

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        index="02"
        eyebrow="Projects"
        title="Things I've"
        accent="made."
        intro="Side projects and coursework that grew legs — photography, computer vision, campus marketplaces and AI travel planning."
      />
      <div className="mx-auto grid max-w-6xl gap-6 px-6 md:grid-cols-2">
        {projects.map((p, i) => (
          <Reveal key={p.name} delay={(i % 2) * 0.1} className={i % 2 === 1 ? "md:mt-24" : ""}>
            <ShineCard className="group overflow-hidden">
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={p.image}
                  alt={`${p.name} screenshot`}
                  className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[hsl(224_60%_8%)] via-transparent to-transparent" />
                <span className="absolute left-5 top-5 rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] tracking-wider text-white/80 backdrop-blur">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="p-7 md:p-9">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-serif text-4xl tracking-tight">{p.name}</h2>
                  <div className="flex shrink-0 gap-2">
                    <IconLink href={p.github} label={`${p.name} on GitHub`}>
                      <Github className="h-4 w-4" />
                    </IconLink>
                    {p.live && (
                      <IconLink href={p.live} label={`${p.name} live site`}>
                        <ArrowUpRight className="h-4 w-4" />
                      </IconLink>
                    )}
                  </div>
                </div>
                <p className="mt-4 leading-relaxed text-white/70">{p.description}</p>
                <div className="mt-7 flex flex-wrap gap-2">
                  {p.tags.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </ShineCard>
          </Reveal>
        ))}
      </div>
    </>
  )
}

function IconLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 transition-all duration-300 hover:border-white hover:bg-white hover:text-[hsl(224_70%_6%)]"
    >
      {children}
    </Link>
  )
}
