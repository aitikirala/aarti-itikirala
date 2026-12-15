"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Download, X } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

export function ResumeViewer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[hsl(224_80%_3%/0.75)] p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Resume"
        >
          <motion.div
            className="glass relative flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl"
            initial={{ y: 30, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <p className="eyebrow">Resume</p>
                <h2 className="font-serif text-2xl">Aarti Itikirala</h2>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/resume.pdf"
                  download
                  className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-sm transition-colors hover:bg-white/[0.12]"
                >
                  <Download className="h-4 w-4" /> Download
                </a>
                <button
                  onClick={onClose}
                  className="rounded-full p-2 transition-colors hover:bg-white/10"
                  aria-label="Close resume viewer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <object data="/resume.pdf" type="application/pdf" className="h-full w-full flex-1 bg-white/5">
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <p className="mb-4 text-muted-foreground">Your browser can&apos;t display the PDF inline.</p>
                <a href="/resume.pdf" download className="rounded-full bg-primary px-5 py-2 text-primary-foreground">
                  Download instead
                </a>
              </div>
            </object>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}

export function ResumeButton({ className, children }: { className?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} aria-haspopup="dialog">
        {children ?? "Resume"}
      </button>
      <ResumeViewer open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export default ResumeViewer
