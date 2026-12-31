"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type AuthProviderAvailability = {
  google: boolean
  github: boolean
}

type SignInProvider = "google" | "github"

type Provider = {
  id: SignInProvider
  name: string
  enabled: boolean
}

const providers: Provider[] = [
  { id: "google", name: "Google", enabled: true },
  { id: "github", name: "GitHub", enabled: false },
]

const SLIVER =
  "before:absolute before:inset-0 before:rounded-[22.5px] before:content-[''] before:origin-center " +
  "before:bg-[linear-gradient(115deg,transparent_0%,rgba(255,255,255,0.18)_25%,transparent_50%,transparent_75%,rgba(255,255,255,0.10)_100%)] " +
  "before:animate-[sliver_8s_linear_infinite]"

const GOOGLE_G_PATH =
  "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"

const GITHUB_PATH =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"

function BrandGlyph({
  path,
  size = 17,
  stroke = false,
}: {
  path: string
  size?: number
  stroke?: boolean
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      height={size}
      width={size}
      fill="none"
      focusable="false"
    >
      {stroke ? (
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d={path} />
      )}
    </svg>
  )
}

function GoogleIcon({ size = 17 }: { size?: number }) {
  return (
    <span className="flex shrink-0 items-center" style={{ height: size, width: size }}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        height={size}
        width={size}
        focusable="false"
      >
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.86c2.26-2.09 3.56-5.17 3.56-8.89z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.96-1.08 7.94-2.89l-3.86-3.02c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.95H1.28v3.09A12 12 0 0 0 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.28a12 12 0 0 0 0 10.76l3.99-3.09z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.69 1.28 6.62l3.99 3.09C6.22 6.86 8.87 4.75 12 4.75z"
        />
      </svg>
    </span>
  )
}

function GithubIcon({ size = 17 }: { size?: number }) {
  return <BrandGlyph path={GITHUB_PATH} size={size} />
}

function getPasswordStrength(password: string) {
  let score = 0

  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  if (score <= 2) return { label: "Weak", level: 1 }
  if (score <= 4) return { label: "Fair", level: 2 }
  return { label: "Strong", level: 3 }
}

export function AuthForm({
  mode,
  providers: availableProviders,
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
  const [activeProvider, setActiveProvider] =
    React.useState<SignInProvider | null>(null)
  const [agreedProviders, setAgreedProviders] = React.useState<
    Record<SignInProvider, boolean>
  >({ google: true, github: false })

  const enabledProviders = providers.filter((provider) => availableProviders[provider.id] && provider.enabled)

  const passwordStrength = getPasswordStrength(password)
  const isBusy = isPending || activeProvider !== null

  function getErrorMessage(caughtError: unknown) {
    return caughtError instanceof Error
      ? caughtError.message
      : "Something went wrong. Please try again."
  }

  function toggleProvider(provider: SignInProvider) {
    setAgreedProviders((current) => ({
      ...current,
      [provider]: !current[provider],
    }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isBusy) return

    setError("")
    setIsPending(true)

    try {
      const emailAddress = email.trim().toLowerCase()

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
      setError(getErrorMessage(caughtError))
    } finally {
      setIsPending(false)
    }
  }

  async function handleSocialSignIn(provider: SignInProvider) {
    if (isBusy) return

    if (!agreedProviders[provider]) {
      setError(
        "Please accept the Terms and Conditions and Privacy Policy before continuing."
      )
      return
    }

    setError("")
    setActiveProvider(provider)

    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/",
      })

      if (result.error) {
        setError(result.error.message ?? "Authentication failed.")
      }
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setActiveProvider(null)
    }
  }

  const allProvidersAgreed = enabledProviders.every(
    (provider) => agreedProviders[provider.id]
  )

  const inputClass =
    "h-12 w-full rounded-xl border border-white/10 bg-[#0d0f12]/80 px-4 text-sm text-[#f4f1ec] outline-none transition-all placeholder:text-neutral-500 hover:border-white/15 focus:border-[#c8b28a] focus:ring-4 focus:ring-[#c8b28a]/10 disabled:opacity-60"

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050506] px-4 py-12 text-[#efe9df] sm:px-6">
      {/* Deep black gradient field with a cold sheen, no saturated hues */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-72 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#c8b28a]/25 via-[#6d7280]/12 to-transparent blur-[140px]" />
        <div className="absolute -bottom-80 -left-40 h-[520px] w-[520px] rounded-full bg-[#3b4250]/20 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,transparent_0%,#050506_65%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-[430px]">
        {/* Wordmark */}
        <div className="mb-9 flex flex-col items-center">
          <Link
            href="/"
            aria-label="Vertix home"
            className="group inline-flex w-fit items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#c8b28a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050506]"
          >
            <span className="flex size-10 items-center justify-center rounded-lg border border-[#c8b28a]/35 bg-gradient-to-br from-[#c8b28a]/15 via-[#8a8f9b]/10 to-transparent text-sm font-semibold tracking-tight text-[#e8dcc4] transition-transform duration-500 group-hover:scale-105">
              V
            </span>
            <span className="text-[19px] font-semibold tracking-[-0.4px] text-[#f2ece1]">
              Vertix
            </span>
          </Link>
        </div>

        {/* Authentication card with moving sliver border */}
        <div className="relative">
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 rounded-[22.5px]",
              SLIVER
            )}
          />
          <section
            className="relative w-full rounded-[22.5px] border border-white/10 bg-gradient-to-b from-[#111318]/95 via-[#0c0e12]/95 to-[#090a0d]/95 p-6 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-9"
          >
            {/* Heading */}
            <div className="mb-8 text-center">
              <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl border border-[#c8b28a]/25 bg-[#c8b28a]/10 text-[#c8b28a]">
                {isSignup ? (
                  <Sparkles size={20} />
                ) : (
                  <LockKeyhole size={20} />
                )}
              </div>

              <h1 className="text-[26px] font-semibold tracking-[-0.8px] text-[#f4f0e8] sm:text-3xl">
                {isSignup ? "Create your account" : "Welcome back"}
              </h1>

              <p className="mt-2 text-sm leading-6 text-neutral-400">
                {isSignup
                  ? "Create your account and bring everything together."
                  : "Sign in to continue to your Vertix workspace."}
              </p>
            </div>

            {/* Social authentication */}
            {enabledProviders.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {enabledProviders.map((provider) => {
                    const socialClass = cn(
                      "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
                      agreedProviders[provider.id]
                        ? "border-[#c8b28a]/50 bg-[#c8b28a]/10 text-[#e8dcc4]"
                        : "border-white/10 bg-white/[0.03] text-[#e7e1d7] hover:border-white/20 hover:bg-white/[0.06]",
                      SLIVER
                    )

                    if (provider.id === "github") {
                      return (
                        <button
                          key={provider.id}
                          type="button"
                          disabled
                          className={cn(
                            socialClass,
                            "cursor-not-allowed opacity-40 hover:bg-white/[0.03] hover:text-[#e7e1d7] hover:border-white/10 active:scale-100"
                          )}
                        >
                          <GithubIcon size={17} />
                          <span>GitHub</span>
                        </button>
                      )
                    }

                    return (
                      <button
                        key={provider.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSocialSignIn(provider.id)}
                        aria-pressed={agreedProviders[provider.id]}
                        className={socialClass}
                      >
                        {activeProvider === provider.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <GoogleIcon size={17} />
                        )}

                        <span>{provider.name}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="my-7 flex items-center gap-4">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                    Or continue with email
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
              </>
            )}

            {/* Email form */}
            <form
              onSubmit={handleSubmit}
              className="space-y-5"
              aria-busy={isBusy}
            >
              {/* Name */}
              {isSignup && (
                <div className="space-y-2">
                  <label
                    htmlFor="auth-name"
                    className="text-[13px] font-medium text-neutral-300"
                  >
                    Full name
                  </label>

                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    placeholder="John Doe"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    disabled={isBusy}
                    className={cn(inputClass, "pl-4")}
                  />
                </div>
              )}

              {/* Email */}
              <div className="space-y-2">
                <label
                  htmlFor="auth-email"
                  className="text-[13px] font-medium text-neutral-300"
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-neutral-500" />

                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    maxLength={320}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={isBusy}
                    className={cn(inputClass, "pl-10 pr-4")}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-[13px] font-medium text-neutral-300"
                  >
                    Password
                  </label>

                  {!isSignup && (
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-[#c8b28a] transition-colors hover:text-[#e0cba0] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>

                <div className="relative">
                  <LockKeyhole className="absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-neutral-500" />

                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isSignup ? "new-password" : "current-password"
                    }
                    placeholder="Enter your password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={isBusy}
                    className={cn(inputClass, "pl-10 pr-12")}
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-500 transition-colors hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-[#c8b28a] dark:hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>

                {/* Password strength */}
                {isSignup && password.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            passwordStrength.level >= level
                              ? passwordStrength.level === 1
                                ? "bg-red-400/70"
                                : passwordStrength.level === 2
                                  ? "bg-[#c8a86a]"
                                  : "bg-[#9fb8a8]"
                              : "bg-white/10"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-xs text-neutral-400">
                      Password strength:{" "}
                      <span className="font-medium text-neutral-200">
                        {passwordStrength.label}
                      </span>
                    </p>
                  </div>
                )}

                {isSignup && !password && (
                  <p className="text-xs text-neutral-500">
                    Use at least 8 characters for your password.
                  </p>
                )}
              </div>

              {/* Legal consent */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.025] p-3.5">
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-neutral-400",
                    isBusy && "cursor-not-allowed opacity-60"
                  )}
                >
                  <input
                    type="radio"
                    name="accept-all"
                    checked={allProvidersAgreed}
                    disabled={isBusy}
                    onChange={() =>
                      setAgreedProviders({
                        google: allProvidersAgreed,
                        github: allProvidersAgreed,
                      })
                    }
                    className="mt-0.5 size-3.5 shrink-0 accent-[#c8b28a] disabled:opacity-50"
                  />
                  <span>
                    Accept all{" "}
                    <Link
                      href="/terms"
                      className="font-medium text-[#c8b28a] underline-offset-4 hover:underline"
                    >
                      Terms and Conditions
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/privacy"
                      className="font-medium text-[#c8b28a] underline-offset-4 hover:underline"
                    >
                      Privacy Policy
                    </Link>
                  </span>
                </label>

                {enabledProviders.length > 1 && (
                  <div className="space-y-2 border-t border-white/10 pt-3 text-xs text-neutral-400">
                    <p className="font-medium text-neutral-300">
                      Provider consent
                    </p>
                    {providers.map((provider) => (
                      <label
                        key={provider.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-2.5",
                          isBusy && "cursor-not-allowed opacity-60"
                        )}
                      >
                        <input
                          type="radio"
                          name={`accept-${provider.id}`}
                          checked={agreedProviders[provider.id]}
                          disabled={isBusy}
                          onChange={() => toggleProvider(provider.id)}
                          className="mt-0.5 size-3.5 shrink-0 accent-[#c8b28a] disabled:opacity-50"
                        />
                        <span>
                          I agree to the{" "}
                          <Link
                            href="/terms"
                            className="font-medium text-[#c8b28a] underline-offset-4 hover:underline"
                          >
                            Terms and Conditions
                          </Link>{" "}
                          and{" "}
                          <Link
                            href="/privacy"
                            className="font-medium text-[#c8b28a] underline-offset-4 hover:underline"
                          >
                            Privacy Policy
                          </Link>{" "}
                          for {provider.name}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3 text-sm text-red-300"
                >
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isBusy}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#e8dcc4] px-4 text-sm font-semibold text-[#0a0b0d] shadow-lg shadow-[#e8dcc4]/10 transition-all hover:bg-[#f0e6d2] hover:shadow-xl active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Please wait...
                  </>
                ) : (
                  <>
                    {isSignup ? "Create account" : "Sign in"}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-7 text-center">
              <p className="text-sm text-neutral-400">
                {isSignup
                  ? "Already have an account?"
                  : "Don't have an account?"}{" "}
                <Link
                  href={isSignup ? "/login" : "/signup"}
                  className="font-semibold text-[#e8dcc4] underline-offset-4 hover:underline"
                >
                  {isSignup ? "Sign in" : "Create account"}
                </Link>
              </p>
            </div>
          </section>
        </div>

        {/* Security footer */}
        <div className="mt-7 flex items-center justify-center gap-2 text-xs text-neutral-500">
          <ShieldCheck size={14} />
          <span>Secure authentication · Your data stays protected</span>
        </div>

        <p className="mt-3 text-center text-[11px] text-neutral-500">
          © 2026 Vertix. All rights reserved.
        </p>
      </div>
    </main>
  )
}