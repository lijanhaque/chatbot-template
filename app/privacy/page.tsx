import Link from "next/link"

import { VertixLogo } from "@/components/vertix-logo"

export const metadata = {
  title: "Privacy Policy | Vertix",
  description: "How Vertix handles and protects your data.",
}

export default function PrivacyPolicyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Last updated: December 31, 2026
        </p>
      </header>

      <div className="mt-10 space-y-8 text-sm leading-7 text-muted-foreground">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Information we collect
          </h2>
          <p>
            We collect the information you provide when you create an account,
            including your name, email address, and authentication details. We
            also process conversation content, usage data, and technical data
            such as device and browser information necessary to operate our
            services.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            How we use your information
          </h2>
          <p>
            We use your information to provide and maintain the Vertix
            experience, authenticate you, process requests, improve our
            products, and communicate important service updates. We do not sell
            your personal information.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Cookies and storage
          </h2>
          <p>
            We use cookies and local storage to keep you signed in, remember
            preferences, and understand how the product is used. You can manage
            cookies through your browser settings, though some features may
            require essential storage.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Sharing and third parties
          </h2>
          <p>
            We share information only with service providers that help us operate
            the platform, such as hosting, authentication, and model providers,
            or when required by law. Third-party services may process data under
            their own policies.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Retention and security
          </h2>
          <p>
            We retain information for as long as needed to provide the service
            or as required by law. We use reasonable technical and organizational
            measures to protect your data, but no method of transmission or
            storage is completely secure.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Your choices
          </h2>
          <p>
            You may access, update, or delete your account information through
            your account settings or by contacting us. You may also request
            information about how your data is processed where applicable law
            provides that right.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Contact
          </h2>
          <p>
            Questions about this Privacy Policy can be sent to{" "}
            <a
              href="mailto:privacy@vertix.example"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              privacy@vertix.example
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  )
}