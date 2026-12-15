import type { Metadata } from "next"
import { PageHeader } from "@/components/site/motion"
import WorkTimeline from "@/components/site/work-timeline"
import { jobs } from "@/lib/data"

export const metadata: Metadata = {
  title: "Work — Aarti Itikirala",
  description: "Professional experience of Aarti Itikirala",
}

export default function WorkPage() {
  return (
    <>
      <PageHeader
        index="01"
        eyebrow="Experience"
        title="Where I've"
        accent="worked."
        intro="From enterprise integrations to cross-cloud AI pipelines to production agents — a few years of shipping things that quietly save people time."
      />
      <WorkTimeline jobs={jobs} />
    </>
  )
}
