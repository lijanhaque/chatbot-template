"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { authClient } from "@/lib/auth-client"

type AuthProviderAvailability = {
  google: boolean
  github: boolean
}

type SignInProvider = "google" | "github"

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
    <main className="flex min-h-full items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-7 shadow-sm">
        <div className="mb-7">
          <Link
            href="/"
            className="text-sm font-semibold text-muted-foreground"
          >
            Vertix
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isSignup
              ? "Create an account to save your conversations."
              : "Sign in to continue to your conversations."}
          </p>
        </div>

        {enabledProviders.length > 0 && (
          <>
            <div className="space-y-2">
              {enabledProviders.map((provider) => (
                <button
                  key={provider}
                  type="button"
                  disabled={isPending}
                  onClick={() => handleSocialSignIn(provider)}
                  className="flex h-10 w-full items-center justify-center rounded-xl border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
                >
                  Continue with {provider === "google" ? "Google" : "GitHub"}
                </button>
              ))}
            </div>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or continue with email
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {isSignup && (
            <label className="block space-y-1.5 text-sm font-medium">
              Name
              <input
                autoComplete="name"
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-10 w-full rounded-xl border bg-background px-3 font-normal transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              />
            </label>
          )}
          <label className="block space-y-1.5 text-sm font-medium">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={320}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-10 w-full rounded-xl border bg-background px-3 font-normal transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Password
            <input
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={8}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-10 w-full rounded-xl border bg-background px-3 font-normal transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="flex h-10 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
          >
            {isPending
              ? "Please wait..."
              : isSignup
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        {!isSignup && (
          <div className="mt-4 flex flex-col items-center gap-2 text-sm">
            <Link
              href="/forgot-password"
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isSignup ? "Already have an account?" : "New to Vertix?"}{" "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  )
}
