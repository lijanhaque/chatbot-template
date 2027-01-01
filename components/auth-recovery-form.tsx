"use client"

import * as React from "react"
import Link from "next/link"

import { authClient } from "@/lib/auth/auth-client"

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState("")
  const [sent, setSent] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsPending(true)

    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      })

      if (result.error) {
        setError(
          result.error.message ?? "Unable to request a password reset email."
        )
        return
      }

      setSent(true)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to request a password reset email. Please try again."
      )
    } finally {
      setIsPending(false)
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm rounded-3xl border bg-card p-7 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-muted-foreground">
          Vertix
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Forgot your password?
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your email and we&apos;ll send a link to reset your password.
        </p>

        {sent ? (
          <p role="status" className="mt-6 text-sm text-muted-foreground">
            If an account exists for this email, a password reset link will be
            sent.
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-1.5 text-sm font-medium">
              Email
              <input
                type="email"
                autoComplete="email"
                maxLength={320}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
              {isPending ? "Please wait..." : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}

export function ResetPasswordForm({
  token,
  invalidToken,
}: {
  token?: string
  invalidToken: boolean
}) {
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [error, setError] = React.useState("")
  const [updated, setUpdated] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    if (!token) {
      setError("This reset link is invalid or has expired.")
      return
    }

    setIsPending(true)
    try {
      const result = await authClient.resetPassword({
        newPassword: password,
        token,
      })

      if (result.error) {
        setError(result.error.message ?? "Unable to reset your password.")
        return
      }

      setUpdated(true)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to reset your password. Please try again."
      )
    } finally {
      setIsPending(false)
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm rounded-3xl border bg-card p-7 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-muted-foreground">
          Vertix
        </Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Reset your password
        </h1>

        {updated ? (
          <>
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              Your password has been updated. Sign in with your new password.
            </p>
            <Link
              href="/login"
              className="mt-6 flex h-10 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Go to sign in
            </Link>
          </>
        ) : invalidToken || !token ? (
          <>
            <p role="alert" className="mt-3 text-sm text-muted-foreground">
              This password reset link is invalid or has expired.
            </p>
            <Link
              href="/forgot-password"
              className="mt-6 flex h-10 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Request another link
            </Link>
          </>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-1.5 text-sm font-medium">
              New password
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-10 w-full rounded-xl border bg-background px-3 font-normal transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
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
              {isPending ? "Please wait..." : "Update password"}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}
