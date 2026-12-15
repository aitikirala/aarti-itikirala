"use client"

import { usePathname } from "next/navigation"

/** Slow, blurred navy pools + film grain behind every inner page. */
export default function AmbientBackground() {
  const pathname = usePathname()
  if (pathname === "/") return null

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <div
        className="absolute -left-[10vw] -top-[15vh] h-[60vh] w-[60vw] rounded-full opacity-60 blur-[100px]"
        style={{
          background: "radial-gradient(circle, hsl(222 80% 32%) 0%, transparent 65%)",
          animation: "drift 26s ease-in-out infinite",
        }}
      />
      <div
        className="absolute -right-[15vw] top-[25vh] h-[70vh] w-[55vw] rounded-full opacity-50 blur-[110px]"
        style={{
          background: "radial-gradient(circle, hsl(219 90% 45%) 0%, transparent 60%)",
          animation: "drift 32s ease-in-out infinite reverse",
        }}
      />
      <div
        className="absolute bottom-[-25vh] left-[20vw] h-[55vh] w-[50vw] rounded-full opacity-40 blur-[120px]"
        style={{
          background: "radial-gradient(circle, hsl(228 70% 28%) 0%, transparent 65%)",
          animation: "drift 38s ease-in-out infinite",
        }}
      />
      {/* fine grid */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(219 80% 80%) 1px, transparent 1px), linear-gradient(90deg, hsl(219 80% 80%) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 0%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 0%, transparent 70%)",
        }}
      />
      <Grain />
    </div>
  )
}

export function Grain() {
  return (
    <svg className="absolute inset-0 h-full w-full opacity-[0.07] mix-blend-overlay">
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  )
}
