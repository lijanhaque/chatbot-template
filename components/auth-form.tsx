"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { BrandIcon, type BrandName } from "@/components/brand-icon"
import { authClient } from "@/lib/auth-client"

type AuthProviderAvailability = {
  google: boolean
  github: boolean
}

type SignInProvider = "google" | "github"

const featuredIntegrations = [
  { brand: "github", name: "GitHub" },
  { brand: "gmail", name: "Gmail" },
  { brand: "slack", name: "Slack" },
  { brand: "notion", name: "Notion" },
  { brand: "figma", name: "Figma" },
] satisfies { brand: BrandName; name: string }[]

export function AuthForm({
  mode,
  providers,
}: {
  mode: "login" | "signup"
  providers: AuthProviderAvailability
}) {
  const router = useRouter()
  const isSignup = mode === "signup"
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState("")
  const [isPending, setIsPending] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsPending(true)

    try {
      const emailAddress = email.trim()
      const result = isSignup
        ? await authClient.signUp.email({
            name: name.trim(),
            email: emailAddress,
            password,
            callbackURL: "/",
          })
        : await authClient.signIn.email({
            email: emailAddress,
            password,
          })

      if (result.error) {
        setError(result.error.message ?? "Authentication failed.")
        return
      }

      router.replace("/")
      router.refresh()
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Authentication failed. Please try again."
      )
    } finally {
      setIsPending(false)
    }
  }

  async function handleSocialSignIn(provider: SignInProvider) {
    setError("")
    setIsPending(true)

    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/",
      })

      if (result.error) {
        setError(result.error.message ?? "Authentication failed.")
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Authentication failed. Please try again."
      )
    } finally {
      setIsPending(false)
    }
  }

  const enabledProviders = (["google", "github"] as const).filter(
    (provider) => providers[provider]
  )

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-muted/40 p-3 sm:p-6">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border bg-card shadow-[0_28px_90px_-40px_rgba(16,42,54,0.28)] lg:min-h-[min(740px,calc(100svh-3rem))] lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="relative isolate flex min-h-[330px] flex-col overflow-hidden bg-[#142d3b] p-6 text-white sm:p-9 lg:min-h-0 lg:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 -right-36 -z-10 size-[26rem] rounded-full border border-white/[0.08]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 -z-10 size-[18rem] rounded-full border border-[#bcebd2]/15"
          />

          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#bcebd2]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#bcebd2] text-sm font-extrabold text-[#142d3b]">
              V
            </span>
            <span className="text-base font-semibold tracking-tight">
              Vertix
            </span>
          </Link>

          <div className="relative mt-10 lg:mt-auto">
            <h2 className="max-w-lg text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
              Your tools, part of the same conversation.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/70 sm:text-base">
              Bring the context from your messages, documents, and projects
              together so you can keep moving without switching gears.
            </p>

            <div className="mt-8">
              <p className="text-xs font-medium text-white/55">
                Works with the apps you already use
              </p>
              <div className="relative mt-3 max-w-sm">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-5 top-1/2 h-px -translate-y-1/2 bg-white/15"
                />
                <ul
                  aria-label="Available integrations"
                  className="relative flex items-center justify-between gap-2"
                >
                  {featuredIntegrations.map((integration) => (
                    <li
                      key={integration.brand}
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-sm"
                    >
                      <BrandIcon
                        brand={integration.brand}
                        size={19}
                        title={integration.name}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <p className="mt-6 hidden text-xs text-white/45 lg:block">
            One workspace for the work that spans your tools.
          </p>
        </aside>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-[410px]">
            <div className="mb-8 sm:mb-10">
              <h1 className="text-3xl font-semibold tracking-tight">
                {isSignup ? "Create your account" : "Welcome back"}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {isSignup
                  ? "Start a workspace for your conversations and connected tools."
                  : "Sign in to pick up where your conversations left off."}
              </p>
            </div>

            {enabledProviders.length > 0 && (
              <>
                <div className="grid gap-3">
                  {enabledProviders.map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSocialSignIn(provider)}
                      className="flex h-12 items-center justify-center gap-2.5 rounded-xl border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
                    >
                      <BrandIcon brand={provider} size={18} />
                      <span>
                        Continue with{" "}
                        {provider === "google" ? "Google" : "GitHub"}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="my-7 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  or use your email
                  <span className="h-px flex-1 bg-border" />
                </div>
              </>
            )}

            <form
              className="space-y-5"
              onSubmit={handleSubmit}
              aria-busy={isPending}
            >
              {isSignup && (
                <label
                  htmlFor="auth-name"
                  className="block space-y-2 text-sm font-medium"
                >
                  Name
                  <input
                    id="auth-name"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="h-12 w-full rounded-xl border bg-background px-3.5 font-normal transition outline-none placeholder:text-muted-foreground/60 focus-visible:ring-3 focus-visible:ring-ring/30"
                  />
                </label>
              )}
              <label
                htmlFor="auth-email"
                className="block space-y-2 text-sm font-medium"
              >
                Email
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={320}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-12 w-full rounded-xl border bg-background px-3.5 font-normal transition outline-none placeholder:text-muted-foreground/60 focus-visible:ring-3 focus-visible:ring-ring/30"
                />
              </label>
              <div>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <label
                    htmlFor="auth-password"
                    className="text-sm font-medium"
                  >
                    Password
                  </label>
                  {!isSignup && (
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isSignup ? "new-password" : "current-password"
                    }
                    minLength={8}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-12 w-full rounded-xl border bg-background px-3.5 pr-16 font-normal transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute inset-y-0 right-3 rounded-md px-2 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {isSignup && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Use at least 8 characters.
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#173a47] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#214b5a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:bg-primary dark:text-primary-foreground dark:hover:opacity-90"
              >
                {isPending
                  ? "Please wait..."
                  : isSignup
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-muted-foreground">
              {isSignup ? "Already have an account?" : "New to Vertix?"}{" "}
              <Link
                href={isSignup ? "/login" : "/signup"}
                className="font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {isSignup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
