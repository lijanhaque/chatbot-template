import type { Metadata } from "next"
import Link from "next/link"

import { ContentPageLayout } from "@/components/content-page-layout"

export const metadata: Metadata = {
  title: "About Vertix",
  description:
    "Learn how Vertix brings AI chat, project sources, and optional tools together.",
}

const waysToWork = [
  {
    title: "Keep context close",
    description:
      "Group related chats, instructions, and source files in Projects. Return to the material behind a conversation instead of starting from scratch.",
  },
  {
    title: "Choose the tools",
    description:
      "Connect services such as Google Docs and Sheets, Gmail, Drive, GitHub, Notion, Slack, or Figma when a task calls for them. Availability depends on your plan and each integration's setup.",
  },
  {
    title: "Review the next step",
    description:
      "Use Vertix to explore a question, work with project material, or prepare an action. Some connected-tool actions ask for approval before they run.",
  },
]

export default function AboutPage() {
  return (
    <ContentPageLayout>
      <article>
        <header className="max-w-4xl pb-12 sm:pb-16">
          <p className="text-sm font-medium text-primary">About Vertix</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            AI chat, organized around your work.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Vertix brings conversations, project sources, and optional connected
            tools into one workspace. Start with a question, keep useful context
            together, and decide when to take the next step.
          </p>
        </header>

        <section
          aria-label="How Vertix works"
          className="grid border-y md:grid-cols-3 md:divide-x"
        >
          {waysToWork.map((item) => (
            <article
              key={item.title}
              className="py-6 md:px-6 md:first:pl-0 md:last:pr-0"
            >
              <h2 className="text-lg font-semibold tracking-tight">
                {item.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {item.description}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-12 grid gap-6 border-b pb-12 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,0.65fr)] sm:gap-12">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              A workspace, not a promise of perfect answers
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
              AI responses can be incomplete or incorrect. Check important
              details before relying on them, especially for decisions that
              require professional advice. Connected services are optional and
              remain subject to their own terms.
            </p>
          </div>
          <aside className="border-l-2 border-primary/60 pl-5">
            <h2 className="text-sm font-semibold">Run by Vertix</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              Vertix is operated from Bangladesh. For product, privacy, or
              account questions, contact{" "}
              <a
                href="mailto:floorapp355@gmail.com"
                className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                floorapp355@gmail.com
              </a>
              .
            </p>
            <p className="mt-3 text-sm leading-7">
              <Link
                href="/privacy"
                className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                Read how Vertix handles data
              </Link>
            </p>
          </aside>
        </section>
      </article>
    </ContentPageLayout>
  )
}
