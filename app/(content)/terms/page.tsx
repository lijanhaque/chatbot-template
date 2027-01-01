import type { Metadata } from "next"
import Link from "next/link"

import { ContentPageLayout } from "@/components/content-page-layout"

export const metadata: Metadata = {
  title: "Terms and Conditions | Vertix",
  description:
    "Read the terms for using Vertix, including subscriptions, AI responses, and connected services.",
}

const sectionClass = "space-y-3"
const headingClass = "text-xl font-semibold tracking-tight text-foreground"
const paragraphClass = "text-sm leading-7 text-muted-foreground"

export default function TermsPage() {
  return (
    <ContentPageLayout>
      <article className="max-w-3xl">
        <header className="border-b pb-7">
          <p className="text-sm font-medium text-primary">Terms</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Terms and Conditions
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Effective date: January 1, 2027
          </p>
          <p className="mt-5 text-sm leading-7 text-muted-foreground">
            These terms apply to your use of Vertix, operated from Bangladesh.
            By using Vertix, you agree to them. If you do not agree, do not use
            the service.
          </p>
        </header>

        <div className="mt-9 space-y-10">
          <section className={sectionClass}>
            <h2 className={headingClass}>Accounts and eligibility</h2>
            <p className={paragraphClass}>
              You must provide accurate account information, keep your sign-in
              credentials secure, and be legally able to use the service. You
              are responsible for activity under your account and should tell
              us promptly if you suspect unauthorized access. Vertix is not
              intended for children under 13.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>The service and AI responses</h2>
            <p className={paragraphClass}>
              Vertix provides AI chat, projects, source-file handling, and
              optional integrations. Features may depend on your plan,
              configuration, and third-party availability. AI-generated
              responses can be wrong, incomplete, or out of date. Review them
              before relying on them; they are not professional, legal,
              medical, or financial advice.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Your content</h2>
            <p className={paragraphClass}>
              You retain your rights to content you submit. You give Vertix
              permission to host, process, and transmit that content only as
              needed to operate the features you use, provide responses, keep
              your saved conversations and projects, protect the service, and
              comply with law. Do not submit content you do not have the right
              to use.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Connected services and Google data</h2>
            <p className={paragraphClass}>
              You choose whether to connect third-party accounts and are
              responsible for granting only the access you intend. Use of those
              accounts remains subject to their providers&apos; terms. Vertix
              handles Google API data as described in the{" "}
              <Link
                href="/privacy#google-api-data"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              , including the Google API Services User Data Policy and Limited
              Use requirements. You can disconnect Google in the workspace or
              revoke access from your Google Account settings.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Acceptable use</h2>
            <p className={paragraphClass}>
              Do not use Vertix to break the law, violate another person&apos;s
              rights, interfere with the service, bypass access controls, or
              create or distribute harmful or deceptive material. Do not use
              integrations to access data or take actions without permission.
              We may restrict access when reasonably needed to address abuse,
              security risks, or legal requirements.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Plans, billing, and cancellation</h2>
            <p className={paragraphClass}>
              Paid plan prices and included limits are shown on the{" "}
              <Link
                href="/pricing"
                className="font-medium text-foreground underline underline-offset-4"
              >
                plans page
              </Link>{" "}
              and at checkout. Subscriptions are billed monthly in USD through
              Stripe and renew until canceled. You can manage or cancel a
              subscription through the billing portal where available.
              Contact support with billing questions, including refund
              requests; refunds are handled in accordance with applicable law
              and any purchase terms made available to you. Payment information
              is handled by Stripe under its own terms.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Availability and termination</h2>
            <p className={paragraphClass}>
              We may change, suspend, or discontinue a feature. You may stop
              using Vertix at any time. We may suspend or end access if these
              terms are materially breached, needed to protect the service, or
              required by law. Data handling after use ends is described in the{" "}
              <Link
                href="/privacy"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Disclaimers and liability</h2>
            <p className={paragraphClass}>
              To the extent permitted by applicable law, Vertix is provided
              without guarantees that it will be uninterrupted, available, or
              error-free. Nothing in these terms excludes rights or remedies
              that cannot lawfully be excluded. To the extent permitted by law,
              Vertix is not liable for indirect or consequential loss arising
              from use of the service.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Governing law and updates</h2>
            <p className={paragraphClass}>
              These terms are governed by the laws of Bangladesh, subject to
              any mandatory consumer protections that apply to you. We may
              update these terms as the service changes. The effective date
              above identifies the latest version; continued use after an
              update means you accept the updated terms where permitted by law.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Contact</h2>
            <p className={paragraphClass}>
              Questions about these terms can be sent to{" "}
              <a
                href="mailto:floorapp355@gmail.com"
                className="font-medium text-foreground underline underline-offset-4"
              >
                floorapp355@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </ContentPageLayout>
  )
}
