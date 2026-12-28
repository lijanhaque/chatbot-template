export const githubPluginIds = [
  "github-issues",
  "github-pull-requests",
  "github-repositories",
] as const

export const googlePluginIds = ["google-docs", "google-sheets"] as const

export const googleMcpPluginIds = ["gmail", "google-drive"] as const

export const notionPluginIds = ["notion"] as const

export const slackPluginIds = ["slack"] as const

export const figmaPluginIds = ["figma"] as const

export const pluginIds = [
  ...githubPluginIds,
  ...googlePluginIds,
  ...googleMcpPluginIds,
  ...notionPluginIds,
  ...slackPluginIds,
  ...figmaPluginIds,
] as const

export type PluginId = (typeof pluginIds)[number]
