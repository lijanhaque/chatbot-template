import type { Metadata } from "next"
import Link from "next/link"
import { headers } from "next/headers"

import { Check, CircleHelp } from "@/components/coolicons"
import { VertixLogo } from "@/components/vertix-logo"
import { getSession } from "@/lib/auth/session"
import {
  verifyCheckoutSession,
  type CheckoutVerification,
} from "@/lib/billing/stripe-checkout"

export const metadata: Metadata = {
  title: "Checkout status | Vertix",
  description: "Review the status of your Vertix subscription checkout.",
}

function CheckoutStatus({
  result,
  refreshHref,
}: {
  result: CheckoutVerification
  refreshHref: string
}) {
  const isVerified = result.status === "verified"
  const heading =
    result.status === "verified"
      ? result.activated
        ? "Your plan is ready"
        : "Payment confirmed"
      : result.status === "pending"
        ? "Payment is processing"
        : "Checkout needs attention"
  const message =
    result.status === "verified"
      ? result.activated
        ? `Your ${result.plan === "pro" ? "Pro" : "Max"} subscription is active.`
        : "Stripe confirmed your payment. Your plan will unlock as soon as the billing update is received."
      : result.status === "pending"
        ? "Stripe is still confirming your payment. Refresh this page shortly to check again."
        : result.message

  return (
    <section
      aria-live={result.status === "pending" ? "polite" : undefined}
      className="w-full max-w-2xl rounded-2xl border bg-card p-5 shadow-sm sm:p-8"
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
            isVerified
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : result.status === "pending"
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                : "bg-destructive/10 text-destructive"
          }`}
        >
          {isVerified ? (
            <Check className="size-5" />
          ) : (
            <CircleHelp className="size-5" />
          )}
        </span>
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {isVerified
              ? result.activated
                ? "Subscription active"
                : "Payment verified"
              : result.status === "pending"
                ? "Confirmation in progress"
                : "Verification failed"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-3 max-w-prose text-sm leading-6 text-muted-foreground">
            {message}
          </p>
        </div>
      </div>

      <div className="mt-7 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:flex-wrap">
        {result.status === "pending" && (
          <a
            href={refreshHref}
            className="inline-flex h-11 items-center justify-center rounded-xl border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Refresh status
          </a>
        )}
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Open chat
        </Link>
        <Link
          href="/settings"
          className="inline-flex h-11 items-center justify-center rounded-xl border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Billing settings
        </Link>
        {result.status === "error" && (
          <Link
            href="/pricing"
            className="inline-flex h-11 items-center justify-center rounded-xl border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Return to Pricing
          </Link>
        )}
      </div>
    </section>
  )
}

export default async function BillingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string | string[] }>
}) {
  const session = await getSession(await headers())
  const params = await searchParams
  const sessionId =
    typeof params.session_id === "string" ? params.session_id : ""
  const refreshHref = `/billing/success?session_id=${encodeURIComponent(sessionId)}`

  let result: CheckoutVerification
  if (!session) {
    result = {
      status: "error",
      message: "Sign in to verify this checkout against your Vertix account.",
    }
  } else {
    result = await verifyCheckoutSession(sessionId, session.user.id)
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-5 sm:px-8">
      <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b py-3">
        <VertixLogo className="gap-2" dotClassName="size-8 text-sm" />
        <Link
          href="/pricing"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          View plans
        </Link>
      </header>
      <div className="flex flex-1 items-center justify-center py-8 sm:py-12">
        <CheckoutStatus result={result} refreshHref={refreshHref} />
      </div>
    </main>
  )
}
