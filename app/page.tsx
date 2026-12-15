import Link from "next/link"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import Hero from "@/components/site/hero"
import { Reveal, ShineCard } from "@/components/site/motion"
import { certs, education, jobs, projects, skills } from "@/lib/data"

export default function Home() {
  return (
    <>
      <Hero />

      <div className="relative bg-background">
        {/* ---------- intro ---------- */}
        <section className="mx-auto max-w-6xl px-6 pt-28 md:pt-40">
          <Reveal>
            <p className="eyebrow mb-8">About</p>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="max-w-4xl text-3xl font-light leading-[1.25] tracking-tight text-white/90 md:text-5xl">
              I&apos;m a software engineer who turns messy workflows into{" "}
              <span className="font-serif italic chrome-text">quiet, reliable systems</span> — AI agents that talk to
              real tools, cloud pipelines that just run, and the interfaces people actually enjoy using.
            </p>
          </Reveal>

          <div className="mt-20 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.07] md:grid-cols-4">
            {[
              { k: "5", v: "AI agents shipped to production at JPMorgan Chase" },
              { k: "76%", v: "less manual intervention from serverless pipelines" },
              { k: "15+", v: "engineers enabled through AI demos & sessions" },
              { k: String(certs.length), v: "industry certifications across AWS & Oracle" },
            ].map((s, i) => (
              <Reveal key={s.v} delay={i * 0.06} className="bg-background">
                <div className="h-full p-6 md:p-8">
                  <div className="chrome-text font-serif text-6xl md:text-7xl">{s.k}</div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.v}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------- experience ---------- */}
        <section className="mx-auto max-w-6xl px-6 pt-32 md:pt-44">
          <SectionHead index="01" title="Experience" href="/work" cta="Full timeline" />
          <ul className="border-t border-white/[0.08]">
            {jobs.map((j, i) => (
              <Reveal key={j.company} delay={i * 0.06}>
                <li>
                  <Link
                    href="/work"
                    className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-white/[0.08] py-7 transition-colors md:grid-cols-[1.3fr_1fr_auto] md:py-9"
                  >
                    <span className="font-serif text-3xl tracking-tight transition-transform duration-500 group-hover:translate-x-2 md:text-5xl">
                      {j.company}
                    </span>
                    <span className="hidden text-muted-foreground md:block">{j.title}</span>
                    <span className="flex items-center gap-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                      <span className="hidden sm:inline">{j.date}</span>
                      <ArrowUpRight className="h-5 w-5 text-white/40 transition-all duration-300 group-hover:rotate-45 group-hover:text-white" />
                    </span>
                  </Link>
                </li>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* ---------- projects ---------- */}
        <section className="mx-auto max-w-6xl px-6 pt-32 md:pt-44">
          <SectionHead index="02" title="Selected projects" href="/projects" cta="All projects" />
          <div className="grid gap-5 md:grid-cols-2">
            {projects.map((p, i) => (
              <Reveal key={p.name} delay={(i % 2) * 0.08}>
                <ShineCard className="group h-full overflow-hidden">
                  <Link href={p.live ?? p.github} target="_blank" rel="noreferrer" className="block">
                    <div className="relative aspect-[16/10] overflow-hidden">
                      <img
                        src={p.image}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[hsl(224_70%_6%)] via-[hsl(224_70%_6%/0.2)] to-transparent" />
                    </div>
                    <div className="-mt-16 relative p-6 md:p-8">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="font-serif text-3xl tracking-tight md:text-4xl">{p.name}</h3>
                        <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 transition-all duration-300 group-hover:border-white/40 group-hover:bg-white group-hover:text-[hsl(224_70%_6%)]">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-3 line-clamp-2 text-muted-foreground">{p.description}</p>
                    </div>
                  </Link>
                </ShineCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------- toolkit marquee ---------- */}
        <section className="pt-32 md:pt-44">
          <div className="mx-auto max-w-6xl px-6">
            <p className="eyebrow mb-8">Toolkit</p>
          </div>
          <div className="relative overflow-hidden border-y border-white/[0.07] py-8 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
            <div className="animate-marquee flex w-max gap-12 whitespace-nowrap">
              {[...skills, ...skills].map((s, i) => (
                <span key={i} className="flex items-center gap-12 font-serif text-4xl text-white/80 md:text-6xl">
                  <span className={i % 3 === 1 ? "chrome-text italic" : ""}>{s}</span>
                  <span className="inline-block h-3 w-3 rounded-full bg-gradient-to-br from-white to-[hsl(219_60%_45%)] shadow-[0_0_12px_hsl(219_100%_70%/0.6)]" />
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- more ---------- */}
        <section className="mx-auto max-w-6xl px-6 pt-32 md:pt-44">
          <div className="grid gap-5 md:grid-cols-2">
            <Reveal>
              <Link href="/education" className="group block h-full">
              <ShineCard className="h-full p-8 md:p-10">
                <p className="eyebrow mb-10">03 — Education</p>
                <h3 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl">{education.school}</h3>
                <p className="mt-3 text-muted-foreground">
                  {education.degree} · Minor in {education.minor} · {education.years}
                </p>
                <Arrow />
              </ShineCard>
              </Link>
            </Reveal>
            <Reveal delay={0.08}>
              <Link href="/certifications" className="group block h-full">
              <ShineCard className="h-full p-8 md:p-10">
                <p className="eyebrow mb-10">04 — Certifications</p>
                <div className="flex -space-x-4">
                  {certs.map((c) => (
                    <img
                      key={c.title}
                      src={c.image}
                      alt=""
                      className="h-24 w-24 rounded-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:-translate-y-1 md:h-28 md:w-28"
                    />
                  ))}
                </div>
                <p className="mt-6 text-muted-foreground">AWS Solutions Architect, ML Engineer & Data Engineer, plus Oracle Java SE 11.</p>
                <Arrow />
              </ShineCard>
              </Link>
            </Reveal>
          </div>
        </section>
      </div>
    </>
  )
}

function SectionHead({ index, title, href, cta }: { index: string; title: string; href: string; cta: string }) {
  return (
    <Reveal>
      <div className="mb-10 flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-4">{index}</p>
          <h2 className="font-serif text-5xl tracking-tight md:text-7xl">{title}</h2>
        </div>
        <Link
          href={href}
          className="group mb-2 hidden items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-white sm:inline-flex"
        >
          {cta}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </Reveal>
  )
}

function Arrow() {
  return (
    <span className="mt-10 inline-flex items-center gap-2 text-sm text-white/70 transition-colors group-hover:text-white">
      Explore <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
    </span>
  )
}
