import { getSession } from "@/lib/auth/session"
import {
  hasBlobCredentials,
  isOwnedBlobPathname,
  readBlob,
} from "@/lib/integrations/blob"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ pathname: string[] }> }
) {
  const session = await getSession(request.headers)
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 })
  }

  if (!hasBlobCredentials()) {
    return Response.json(
      { error: "Vercel Blob is not configured on this server." },
      { status: 503 }
    )
  }

  const { pathname: segments } = await params
  const pathname = segments.join("/")
  if (segments.length < 2 || !isOwnedBlobPathname(pathname, session.user.id)) {
    return Response.json({ error: "File not found." }, { status: 404 })
  }

  try {
    const blob = await readBlob(pathname)
    if (!blob) {
      return Response.json({ error: "File not found." }, { status: 404 })
    }

    const inlineImageTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ])
    const filename = (segments.at(-1) ?? "download").replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    )
    return new Response(Uint8Array.from(blob.bytes), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": inlineImageTypes.has(blob.contentType)
          ? "inline"
          : `attachment; filename="${filename || "download"}"`,
        "Content-Type": blob.contentType,
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    console.error("Vercel Blob read failed:", error)
    return Response.json(
      { error: "Unable to retrieve the file." },
      { status: 502 }
    )
  }
}
