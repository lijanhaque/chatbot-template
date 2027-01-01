import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { AuthForm } from "@/components/auth-form"
import { getEnabledAuthProviders } from "@/lib/auth/auth-providers"
import { getSession } from "@/lib/auth/session"

export default async function SignupPage() {
  const session = await getSession(await headers())
  if (session) redirect("/")

  return <AuthForm mode="signup" providers={getEnabledAuthProviders()} />
}
