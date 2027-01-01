import "server-only"

import { parseOffice } from "officeparser"

const MAX_EXTRACTED_CHARACTERS = 500_000
const TEXT_EXTENSIONS = new Set(["txt", "md", "markdown", "csv", "json"])

function getOfficeFileType(extension: string) {
  switch (extension) {
    case "docx":
    case "pptx":
    case "xlsx":
    case "pdf":
      return extension
    default:
      throw new Error(`Unsupported project source format: ${extension}`)
  }
}

async function extractOfficeText(
  bytes: Uint8Array,
  extension: string,
  useOcr = false
) {
  const document = await parseOffice(bytes, {
    fileType: getOfficeFileType(extension),
    extractAttachments: useOcr,
    ocr: useOcr,
    includeRawContent: false,
  })
  const conversion = await document.to(
    "text",
    useOcr
      ? { includeImages: "ocr-text-only" }
      : extension === "pdf"
        ? { includeImages: false }
        : undefined
  )
  return typeof conversion.value === "string"
    ? conversion.value
    : new TextDecoder().decode(conversion.value)
}

export async function extractProjectSourceText(file: File, extension: string) {
  let text: string

  if (TEXT_EXTENSIONS.has(extension)) {
    text = await file.text()
  } else {
    const bytes = new Uint8Array(await file.arrayBuffer())
    text = await extractOfficeText(bytes, extension)
    if (extension === "pdf" && !text.trim()) {
      text = await extractOfficeText(bytes, extension, true)
    }
  }

  const normalized = text.replace(/\u0000/g, "").trim()
  if (!normalized) return ""
  return normalized.slice(0, MAX_EXTRACTED_CHARACTERS)
}
