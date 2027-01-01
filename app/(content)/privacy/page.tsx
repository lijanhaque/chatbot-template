import type { Metadata } from "next"

import { ContentPageLayout } from "@/components/content-page-layout"

export const metadata: Metadata = {
  title: "Privacy Policy | Vertix",
  description:
    "Learn what information Vertix collects, how it is used, and how to manage your Google connections and data.",
}

const sectionClass = "space-y-3 scroll-mt-8"
const headingClass = "text-xl font-semibold tracking-tight text-foreground"
const paragraphClass = "text-sm leading-7 text-muted-foreground"

export default function PrivacyPolicyPage() {
  return (
    <ContentPageLayout>
      <article className="max-w-3xl">
        <header className="border-b pb-7">
          <p className="text-sm font-medium text-primary">Privacy</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Effective date: January 1, 2027
          </p>
          <p className="mt-5 text-sm leading-7 text-muted-foreground">
            This policy explains how Vertix, operated from Bangladesh, handles
            information when you use the Vertix website and services. It
            includes specific disclosures for Google API data.
          </p>
        </header>

        <div className="mt-9 space-y-10">
          <section id="information" className={sectionClass}>
            <h2 className={headingClass}>Information Vertix handles</h2>
            <p className={paragraphClass}>
              Depending on the features you use, Vertix may handle account
              details such as your name and email address; chat prompts,
              responses, project instructions, and uploaded source files; and
              technical information such as browser, device, IP address, and
              sign-in activity. If you subscribe, Vertix receives subscription
              and billing-status details from its payment processor; full card
              details are handled by that processor.
            </p>
            <p className={paragraphClass}>
              When you connect a third-party service, Vertix also stores
              connection details needed to provide that integration. For Google
              connections, this includes the connected account email and an
              encrypted refresh token.
            </p>
          </section>

          <section id="google-api-data" className={sectionClass}>
            <h2 className={headingClass}>Google API data and Limited Use</h2>
            <p className={paragraphClass}>
              Google sign-in uses Google account information, including your
              email address and basic profile details, to identify your
              account. If you separately connect Google tools, the permissions
              requested allow Vertix to work with Google Docs and Sheets, or
              Gmail and Google Drive. The specific Google consent screen lists
              the permissions requested for that connection.
            </p>
            <p className={paragraphClass}>
              Vertix accesses Google content when you choose a connected tool
              for a task. Docs and Sheets tools can read content and perform
              supported create, append, or update actions; Gmail and Drive tools
              can search and work with messages and files under the permissions
              you grant. Gmail access includes reading, composing, modifying
              messages, and basic settings; Drive access includes reading files
              and access to files created or opened with the app. Requests to
              Gmail and Drive require your approval in the tool flow. Google
              may also require a separate confirmation.
            </p>
            <p className={paragraphClass}>
              To produce an answer or complete the action you requested, the
              relevant Google content may be sent to the AI model provider
              selected for that chat and to Google APIs or Google&apos;s
              Gmail/Drive services. Tool results may be saved as part of your
              conversation history. Vertix does not sell Google user data, use
              it for advertising, or use it to train generalized AI or machine
              learning models. Service providers may process Google data only
              to provide the feature you requested and may not use it for
              advertising or generalized model training. Google data is used
              only for user-facing features you request, consistent with the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Google API Services User Data Policy, including its Limited Use
                requirements
              </a>
              .
            </p>
            <p className={paragraphClass}>
                Vertix personnel and service providers are not permitted to read
                Google data unless you explicitly ask for help with specific
                content, access is necessary to investigate a security issue or
                abuse, or access is required by law.
            </p>
            <p className={paragraphClass}>
              Vertix stores Google refresh tokens encrypted using
              AES-256-GCM. When you disconnect a Google integration, Vertix
              removes its stored authorization and asks Google to revoke it. If
              remote revocation fails, remove Vertix in your Google Account
              security settings. Disconnecting does not delete information
              already included in saved chats; delete those conversations
              separately.
            </p>
          </section>

          <section id="use" className={sectionClass}>
            <h2 className={headingClass}>How information is used</h2>
            <p className={paragraphClass}>
              Vertix uses information to provide chat, projects, file handling,
              connected tools, account security, usage limits, billing, and
              support; to troubleshoot and protect the service; and to meet
              legal obligations. Chat content is sent to the model provider
              selected for your request so it can generate a response. Provider
              processing is also subject to that provider&apos;s own terms and
              privacy information.
            </p>
          </section>

          <section id="sharing" className={sectionClass}>
            <h2 className={headingClass}>When information is shared</h2>
            <p className={paragraphClass}>
              Vertix shares only the information needed with service providers
              that support hosting, database and file storage, authentication,
              email, payments, rate limiting, AI inference, and integrations
              you choose. Information may also be disclosed when required by
              law or necessary to protect users and the service. Vertix does
              not sell personal information.
            </p>
          </section>

          <section id="cookies" className={sectionClass}>
            <h2 className={headingClass}>Cookies, local storage, and ads</h2>
            <p className={paragraphClass}>
              Essential cookies keep you signed in and protect account
              sessions. Browser storage may remember display preferences. You
              can manage cookies in your browser, though disabling essential
              cookies may prevent sign-in or other features from working.
            </p>
            <p className={paragraphClass}>
              Vertix does not currently have third-party advertising or
              analytics services configured. If that changes, this policy will
              be updated and any required choices or notices will be provided.
            </p>
          </section>

          <section id="retention" className={sectionClass}>
            <h2 className={headingClass}>Storage, retention, and deletion</h2>
            <p className={paragraphClass}>
              Conversations remain in your account until you delete them.
              Project files and sources remain until you remove them or the
              project. Google authorization details remain while the connection
              is active. Vertix keeps other information for as long as needed
              to provide the service, address security or billing matters, or
              comply with law.
            </p>
            <p className={paragraphClass}>
              You can delete individual conversations and project sources in
              Vertix. To request access to, correction of, or deletion of
              account information, email{" "}
              <a
                href="mailto:floorapp355@gmail.com"
                className="font-medium text-foreground underline underline-offset-4"
              >
                floorapp355@gmail.com
              </a>
              . We may retain information where the law requires or permits it.
            </p>
          </section>

          <section id="security" className={sectionClass}>
            <h2 className={headingClass}>Security</h2>
            <p className={paragraphClass}>
              Vertix uses administrative and technical measures designed to
              protect information. Google refresh tokens are encrypted before
              storage. No internet transmission or storage system can be
              guaranteed completely secure.
            </p>
          </section>

          <section id="children" className={sectionClass}>
            <h2 className={headingClass}>Children</h2>
            <p className={paragraphClass}>
              Vertix is not directed to children under 13, and children under
              13 may not use the service. If you believe a child has provided
              personal information, contact us so we can review the request.
            </p>
          </section>

          <section id="changes" className={sectionClass}>
            <h2 className={headingClass}>Changes and contact</h2>
            <p className={paragraphClass}>
              We may update this policy when the service or its data practices
              change. The effective date above shows when the latest version
              took effect. Questions or privacy requests can be sent to{" "}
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
