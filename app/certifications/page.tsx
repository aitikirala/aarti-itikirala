import type { Metadata } from "next"
import { PageHeader } from "@/components/site/motion"
import CertificationsSpotlight from "./certifications-spotlight"
import { certs } from "@/lib/data"

export const metadata: Metadata = {
  title: "Certifications — Aarti Itikirala",
  description: "Certifications earned by Aarti Itikirala",
}

export default function CertificationsPage() {
  return (
    <>
      <PageHeader
        index="04"
        eyebrow="Certifications"
        title="Credentials,"
        accent="verified."
        intro="Click a badge to view the credential."
      />
      <CertificationsSpotlight certs={certs} />
    </>
  )
}
