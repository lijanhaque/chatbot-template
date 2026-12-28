import {
  siDiscord,
  siFigma,
  siGithub,
  siGmail,
  siGoogle,
  siGoogledocs,
  siGoogledrive,
  siGooglesheets,
  siJira,
  siNotion,
} from "simple-icons"
import type { SimpleIcon } from "simple-icons"

import { Slack } from "@/components/coolicons"

const simpleBrandIcons = {
  discord: siDiscord,
  figma: siFigma,
  github: siGithub,
  gmail: siGmail,
  google: siGoogle,
  "google-docs": siGoogledocs,
  "google-drive": siGoogledrive,
  "google-sheets": siGooglesheets,
  jira: siJira,
  notion: siNotion,
} satisfies Record<string, SimpleIcon>

export type BrandName = keyof typeof simpleBrandIcons | "slack"

export function BrandIcon({
  brand,
  size = 20,
  title,
  className,
}: {
  brand: BrandName
  size?: number
  title?: string
  className?: string
}) {
  if (brand === "slack") {
    return (
      <Slack
        aria-hidden={title ? undefined : true}
        aria-label={title}
        className={className}
        role={title ? "img" : undefined}
        style={{ color: "#4A154B", height: size, width: size }}
      />
    )
  }

  const icon = simpleBrandIcons[brand]

  return (
    <svg
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      fill={`#${icon.hex}`}
      height={size}
      role={title ? "img" : undefined}
      viewBox="0 0 24 24"
      width={size}
      focusable="false"
    >
      <path d={icon.path} />
    </svg>
  )
}
