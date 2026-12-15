import type { Metadata } from "next"
import { Award, GraduationCap, Sparkles } from "lucide-react"
import { PageHeader, Reveal, ShineCard } from "@/components/site/motion"
import { education } from "@/lib/data"

export const metadata: Metadata = {
  title: "Education — Aarti Itikirala",
  description: "Educational background of Aarti Itikirala",
}

export default function EducationPage() {
  return (
    <>
      <PageHeader index="03" eyebrow="Education" title="Where I" accent="learned." />

      <div className="mx-auto max-w-6xl space-y-6 px-6">
        <Reveal>
          <ShineCard className="overflow-hidden p-8 md:p-12">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/15 to-white/0">
                  <GraduationCap className="h-6 w-6 text-[hsl(219_100%_85%)]" />
                </div>
                <h2 className="font-serif text-4xl leading-[1.05] tracking-tight md:text-6xl">{education.school}</h2>
                <p className="mt-4 text-lg text-white/70">
                  {education.degree} <span className="text-white/30">·</span> Minor in {education.minor}
                </p>
              </div>
              <span className="chrome-text shrink-0 font-serif text-5xl md:text-6xl">{education.years}</span>
            </div>
          </ShineCard>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-5">
          <Reveal className="md:col-span-3">
            <ShineCard className="h-full p-8 md:p-10">
              <p className="eyebrow mb-6">Key coursework</p>
              <div className="flex flex-wrap gap-2">
                {education.courses.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white/80 transition-colors hover:border-white/30 hover:bg-white/[0.08]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </ShineCard>
          </Reveal>

          <Reveal delay={0.08} className="md:col-span-2">
            <ShineCard className="h-full p-8 md:p-10">
              <p className="eyebrow mb-6">Highlights</p>
              <ul className="space-y-5">
                {education.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-3">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(219_100%_80%)]" />
                    <span className="text-white/85">{h}</span>
                  </li>
                ))}
              </ul>
              <p className="eyebrow mb-4 mt-10">Activities</p>
              <div className="flex flex-wrap gap-2">
                {education.activities.map((a) => (
                  <span key={a} className="tag">
                    {a}
                  </span>
                ))}
              </div>
            </ShineCard>
          </Reveal>
        </div>

        <Reveal>
          <ShineCard className="p-8 md:p-12">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-[hsl(219_100%_80%)]" />
              <p className="eyebrow">Capstone &amp; apprenticeship</p>
            </div>
            <p className="mt-6 max-w-3xl font-serif text-3xl italic leading-tight md:text-4xl">
              &ldquo;{education.capstone.title}&rdquo;
            </p>
            <p className="mt-6 max-w-3xl leading-relaxed text-white/70">{education.capstone.body}</p>
          </ShineCard>
        </Reveal>
      </div>
    </>
  )
}
