import Link from "next/link"

import { VertixLogo } from "@/components/vertix-logo"

export const metadata = {
  title: "Terms and Conditions | Vertix",
  description: "The terms that govern your use of Vertix.",
}

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <Link
        href="/"
        className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline"
      >
        ← Back to Vertix
      </Link>

      <header className="mt-10">
        <VertixLogo />
        <h1 className="mt-8 text-3xl font-semibold tracking-tight sm:text-4xl">
          Terms and Conditions
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Last updated: December 31, 2026
        </p>
      </header>

      <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Acceptance of terms
          </h2>
          <p>
            By accessing or using Vertix, you agree to these Terms and Conditions.
            If you do not agree, you must not use the service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Your account
          </h2>
          <p>
            You are responsible for keeping your credentials secure and for
            activity that occurs under your account. You must provide accurate
            information and notify us of any unauthorized access.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Acceptable use
          </h2>
          <p>
            You agree not to misuse the service, including attempting
            unauthorized access, violating applicable law, distributing harmful
            content, or interfering with the operation of the platform.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Service and third-party content
          </h2>
          <p>
            The service is provided as available and may change over time.
            Generated or model-provided content is provided for information and
            may be inaccurate; you are responsible for reviewing it before
            relying on it.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Payments and plans
          </h2>
          <p>
            Paid features are subject to the applicable plan terms and payment
            processor terms. Refunds are handled according to those terms and
            applicable law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Termination
          </h2>
          <p>
            We may suspend or terminate access where necessary to protect the
            service or comply with law. You may stop using the service or close
            your account at any time.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Limitation of liability
          </h2>
          <p>
            To the extent permitted by law, Vertix is provided as is and without
            warranties, and its liability is limited to the extent required by
            applicable law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Changes and contact
          </h2>
          <p>
            We may update these terms from time to time. Continued use after an
            update constitutes acceptance. Questions can be sent to{" "}
            <a
              href="mailto:legal@vertix.example"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              legal@vertix.example
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  )
}