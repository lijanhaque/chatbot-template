import { get, put, type PutBlobResult } from "@vercel/blob"

/**
 * Stores a file in Vercel Blob under `<userId>/...`.
 *
 * Files are private by default and must be served through the authenticated
 * owner-authorized proxy.
 */
export async function putUserFile(
  userId: string,
  pathnameSuffix: string,
  body: File,
  contentType: string
): Promise<{ blob: PutBlobResult; access: "private" }> {
  const pathname = `${userId}/${pathnameSuffix}`
  const blob = await put(pathname, body, {
    access: "private",
    contentType,
    addRandomSuffix: true,
  })
  return { blob, access: "private" }
}

const FILES_ROUTE_PREFIX = "/api/files/"

/** Same-origin path that streams a private blob to its authenticated owner. */
export function fileProxyPath(pathname: string) {
  return `${FILES_ROUTE_PREFIX}${pathname
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`
}

/** Extracts the blob pathname from a /api/files/... URL, or null. */
export function pathnameFromFileProxyUrl(url: string) {
  try {
    const parsed = new URL(url, "http://localhost")
    if (!parsed.pathname.startsWith(FILES_ROUTE_PREFIX)) return null
    const rest = parsed.pathname.slice(FILES_ROUTE_PREFIX.length)
    if (!rest) return null
    return rest
      .split("/")
      .map((segment) => decodeURIComponent(segment))
      .join("/")
  } catch {
    return null
  }
}

export function isFileProxyUrl(url: string) {
  return pathnameFromFileProxyUrl(url) !== null
}

export function isOwnedBlobPathname(pathname: string, userId: string) {
  const segments = pathname.split("/")
  return (
    segments[0] === userId &&
    segments.length > 1 &&
    segments.every(
      (segment) =>
        segment.length > 0 &&
        segment !== "." &&
        segment !== ".." &&
        !segment.includes("\\") &&
        !segment.includes("\0")
    )
  )
}

/**
 * Reads a blob's bytes server-side, trying private access first and then
 * public for files created before private storage was enabled.
 */
export async function readBlob(
  pathname: string
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  for (const access of ["private", "public"] as const) {
    const result = await get(pathname, { access })
    if (!result || result.statusCode !== 200) continue
    const bytes = new Uint8Array(await new Response(result.stream).arrayBuffer())
    return { bytes, contentType: result.blob.contentType }
  }
  return null
}
