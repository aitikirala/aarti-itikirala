"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { ResumeButton } from "@/components/resume-viewer"

const navItems = [
  { name: "Home", path: "/" },
  { name: "Work", path: "/work" },
  { name: "Projects", path: "/projects" },
  { name: "Education", path: "/education" },
  { name: "Certs", path: "/certifications" },
]

export default function Header() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-4 sm:pt-5">
      <motion.nav
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className={cn(
          "glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1.5 text-[13px] transition-[background,box-shadow] duration-500",
          scrolled && "shadow-[0_10px_40px_-10px_rgba(0,0,0,0.9)]"
        )}
        aria-label="Primary"
      >
        {navItems.map(({ name, path }) => {
          const active = path === "/" ? pathname === "/" : pathname.startsWith(path)
          return (
            <Link
              key={path}
              href={path}
              className={cn(
                "relative rounded-full px-3 py-1.5 transition-colors sm:px-4",
                active ? "text-[hsl(224_70%_6%)]" : "text-[hsl(219_30%_75%)] hover:text-white"
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 -z-10 rounded-full"
                  style={{
                    background: "linear-gradient(180deg, #f2f6ff 0%, #b9c9ef 55%, #8ea6dc 100%)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 4px 18px -4px rgba(143,180,255,0.55)",
                  }}
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative font-medium">{name}</span>
            </Link>
          )
        })}
        <span className="mx-1 hidden h-4 w-px bg-white/10 sm:block" />
        <ResumeButton className="hidden rounded-full px-4 py-1.5 font-medium text-[hsl(219_30%_75%)] transition-colors hover:text-white sm:inline-flex" />
      </motion.nav>
    </header>
  )
}
