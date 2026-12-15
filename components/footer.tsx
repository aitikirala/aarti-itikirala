import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowUpRight, FileText, Github, Linkedin } from "lucide-react"
import { profile } from "@/lib/data"
import { ResumeButton } from "@/components/resume-viewer"

export default function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="relative mt-24 border-t border-white/[0.07]">
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow mb-4">Say hello</p>
            <h2 className="font-serif text-5xl leading-[0.95] tracking-tight md:text-7xl">
              Let&apos;s build something
              <br />
              <span className="chrome-text italic">fluid.</span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <FooterLink href={profile.linkedin} icon={<Linkedin className="h-4 w-4" />} label="LinkedIn" />
            <FooterLink href={profile.github} icon={<Github className="h-4 w-4" />} label="GitHub" />
            <ResumeButton className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-sm transition-all hover:border-white/25 hover:bg-white/[0.08]">
              <FileText className="h-4 w-4" /> Resume
              <ArrowUpRight className="h-3.5 w-3.5 opacity-50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
            </ResumeButton>
          </div>
        </div>
        <div className="mt-16 flex flex-col justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
          <span>© {year} Aarti Itikirala</span>
          <span>Designed &amp; built with Next.js + WebGL</span>
        </div>
      </div>
    </footer>
  )
}

function FooterLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-sm transition-all hover:border-white/25 hover:bg-white/[0.08]"
    >
      {icon} {label}
      <ArrowUpRight className="h-3.5 w-3.5 opacity-50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
    </Link>
  )
}
