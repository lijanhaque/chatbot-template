import "server-only"

type AuthEmail = {
  to: string
  subject: string
  preview: string
  action: string
  url: string
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

export async function sendAuthEmail({
  to,
  subject,
  preview,
  action,
  url,
}: AuthEmail) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.AUTH_EMAIL_FROM?.trim()

  if (!apiKey || !from) {
    throw new Error(
      "RESEND_API_KEY and AUTH_EMAIL_FROM are required to send authentication emails."
    )
  }

  const safePreview = escapeHtml(preview)
  const safeAction = escapeHtml(action)
  const safeUrl = escapeHtml(url)
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text: `${preview}\n\n${action}: ${url}\n\nIf you did not request this, you can ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827"><p>${safePreview}</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#111827;color:#fff;text-decoration:none">${safeAction}</a></p><p>If you did not request this, you can ignore this email.</p></div>`,
    }),
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    throw new Error(
      `Resend failed to send an authentication email (HTTP ${response.status}).`
    )
  }
}
