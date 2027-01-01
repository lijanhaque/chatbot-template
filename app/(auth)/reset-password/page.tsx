import { ResetPasswordForm } from "@/components/auth-recovery-form"

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[]
    error?: string | string[]
  }>
}) {
  const params = await searchParams
  const token = typeof params.token === "string" ? params.token : undefined
  const error = typeof params.error === "string" ? params.error : undefined

  return (
    <ResetPasswordForm token={token} invalidToken={error === "INVALID_TOKEN"} />
  )
}
