import { del, get, put, type PutBlobResult } from "@vercel/blob"

function getBlobAuthOptions() {
  const isVercelDeployment =
    process.env.VERCEL_ENV === "production" ||
    process.env.VERCEL_ENV === "preview"
  const hasOidcCredentials =
    Boolean(process.env.VERCEL_OIDC_TOKEN) && Boolean(process.env.BLOB_STORE_ID)

  if (isVercelDeployment && hasOidcCredentials) {
    return {}
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (token) {
    return { token }
  }

  if (hasOidcCredentials) {
    return {}
  }

  throw new Error("Vercel Blob credentials are not configured.")
}

export function hasBlobCredentials() {
  return (
    Boolean(process.env.BLOB_READ_WRITE_TOKEN) ||
    (Boolean(process.env.VERCEL_OIDC_TOKEN) && Boolean(process.env.BLOB_STORE_ID))
  )
}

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
    ...getBlobAuthOptions(),
  })
  return { blob, access: "private" }
}

export async function deleteBlob(urlOrPathname: string | string[]) {
  await del(urlOrPathname, getBlobAuthOptions())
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
    const result = await get(pathname, {
      access,
      ...getBlobAuthOptions(),
    })
    if (!result || result.statusCode !== 200) continue
    const bytes = new Uint8Array(await new Response(result.stream).arrayBuffer())
    return { bytes, contentType: result.blob.contentType }
  }
  return null
}
