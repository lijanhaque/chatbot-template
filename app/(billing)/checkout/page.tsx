import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"
import { notFound } from "next/navigation"

import { Checkout } from "@/components/checkout"
import { VertixLogo } from "@/components/vertix-logo"
import { PLAN_CONFIG, isPaidPlanId } from "@/lib/billing/plans"
import { getSession } from "@/lib/auth/session"
import { getMissingStripeCheckoutConfig } from "@/lib/billing/stripe"

export const metadata: Metadata = {
  title: "Checkout | Vertix",
  description: "Complete your Vertix plan subscription.",
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string | string[] }>
}) {
  const params = await searchParams
  const plan = typeof params.plan === "string" ? params.plan : ""
  if (!isPaidPlanId(plan)) notFound()

  const session = await getSession(await headers())
  const planName = PLAN_CONFIG[plan].name
  const missingCheckoutConfig = getMissingStripeCheckoutConfig()

  return (
    <main className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-5 sm:px-8">
      <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b py-3">
        <VertixLogo className="gap-2" dotClassName="size-8 text-sm" />
        <Link
          href="/pricing"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Back to plans
        </Link>
      </header>

      <section className="flex flex-1 items-start justify-center py-8 sm:py-12">
        <div className="w-full max-w-3xl">
          <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
            <p className="text-sm font-medium text-muted-foreground">
              Secure subscription
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Choose {planName}
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Monthly billing at{" "}
              <span className="font-medium text-foreground">
                ${(PLAN_CONFIG[plan].priceCents / 100).toFixed(0)} USD
              </span>
              . You can manage or cancel your subscription from billing
              settings.
            </p>

            <div className="mt-7 border-t pt-6">
              {!session ? (
                <div>
                  <p className="text-sm text-muted-foreground">
                    Sign in to connect this subscription to your Vertix account.
                  </p>
                  <Link
                    href="/login"
                    className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Sign in to continue
                  </Link>
                </div>
              ) : missingCheckoutConfig.length > 0 ? (
                <p
                  role="status"
                  className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6 text-muted-foreground"
                >
                  Checkout is unavailable. Add these environment variables and
                  restart the app: {missingCheckoutConfig.join(", ")}.
                </p>
              ) : (
                <Checkout plan={plan} />
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
