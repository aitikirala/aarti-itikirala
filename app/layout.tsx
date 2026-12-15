import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google"
import "@/app/globals.css"
import Header from "@/components/header"
import Footer from "@/components/footer"
import AmbientBackground from "@/components/ambient-background"

const sans = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" })
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" })
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Aarti Itikirala",
  description: "Aarti Itikirala — software engineer building AI agents, cloud pipelines and developer tools.",
}

export const viewport: Viewport = {
  themeColor: "#040a1a",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body className="min-h-[100dvh] bg-background font-sans antialiased">
        <AmbientBackground />
        <Header />
        <main className="relative">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
