import type { Metadata } from "next"
import { headers } from "next/headers"

import { PricingPlans } from "@/components/pricing-plans"
import { getAccountUsage } from "@/lib/billing/account"
import { getSession } from "@/lib/auth/session"
import { getMissingStripeCheckoutConfig } from "@/lib/billing/stripe"

export const metadata: Metadata = {
  title: "Plans | Vertix",
  description: "Compare Vertix plans, usage limits, and paid features.",
}

export default async function PricingPage() {
  const session = await getSession(await headers())
  const usage = session ? await getAccountUsage(session.user.id) : null

  return (
    <PricingPlans
      currentPlan={usage?.plan ?? "free"}
      isAuthenticated={Boolean(session)}
      canManageBilling={usage?.canManageBilling ?? false}
      missingCheckoutConfig={getMissingStripeCheckoutConfig()}
    />
  )
}
