import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { BRAND } from '../../config/brand'
import { useAuth } from './useAuth'

type AuthMode = 'login' | 'register'

interface FormErrors {
  email?: string
  password?: string
  displayName?: string
}

function validate(
  mode: AuthMode,
  email: string,
  password: string,
  displayName: string,
): FormErrors {
  const errors: FormErrors = {}

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  }
  if (
    mode === 'register' &&
    (displayName.trim().length < 2 || displayName.trim().length > 80)
  ) {
    errors.displayName = 'Display name must be between 2 and 80 characters.'
  }

  return errors
}

export function AuthPanel() {
  const {
    user,
    isRestoring,
    isAuthPanelOpen,
    login,
    register,
    logout,
    openAuthPanel,
    closeAuthPanel,
  } = useAuth()
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [requestError, setRequestError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(mode, email, password, displayName)
    setErrors(nextErrors)
    setRequestError(null)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password })
      } else {
        await register({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
        })
      }
      setPassword('')
      closeAuthPanel()
    } catch (error) {
      setRequestError(
        error instanceof ApiError
          ? error.message
          : 'Authentication could not be completed. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (user !== null) {
    return (
      <div className="absolute top-4 left-4 z-30 flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/92 px-3 py-2 shadow-xl backdrop-blur">
        <span className="max-w-36 truncate text-xs text-slate-200">
          {user.displayName}
        </span>
        <button
          className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/5 hover:text-white"
          onClick={logout}
          type="button"
        >
          Log out
        </button>
      </div>
    )
  }

  return (
    <>
      <button
        className="absolute top-4 left-4 z-30 rounded-xl border border-white/15 bg-slate-950/92 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur hover:bg-slate-900"
        disabled={isRestoring}
        onClick={openAuthPanel}
        type="button"
      >
        {isRestoring ? 'Restoring account…' : 'Sign in'}
      </button>

      {isAuthPanelOpen && (
        <div
          aria-label="Account"
          aria-modal="true"
          className="absolute inset-0 z-50 grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-950 p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">
                  {BRAND.fullName}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-white">
                  {mode === 'login' ? 'Welcome back' : 'Create an account'}
                </h2>
                <p className="mt-2 max-w-xs text-xs leading-5 text-slate-400">
                  {mode === 'login'
                    ? 'Sign in to save favourite spots and manage your private locations.'
                    : `Create your ${BRAND.shortName} account.`}
                </p>
              </div>
              <button
                aria-label="Close account panel"
                className="rounded-full border border-white/10 px-3 py-2 text-sm text-slate-400 hover:text-white"
                onClick={closeAuthPanel}
                type="button"
              >
                ×
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-900 p-1">
              {(['login', 'register'] as const).map((nextMode) => (
                <button
                  aria-label={
                    nextMode === 'login'
                      ? 'Show login form'
                      : 'Show registration form'
                  }
                  aria-pressed={mode === nextMode}
                  className={`rounded-lg px-3 py-2 text-xs font-medium ${
                    mode === nextMode
                      ? 'bg-cyan-300 text-slate-950'
                      : 'text-slate-400'
                  }`}
                  key={nextMode}
                  onClick={() => {
                    setMode(nextMode)
                    setErrors({})
                    setRequestError(null)
                  }}
                  type="button"
                >
                  {nextMode === 'login' ? 'Log in' : 'Register'}
                </button>
              ))}
            </div>

            <form
              className="mt-5 space-y-4"
              noValidate
              onSubmit={(event) => void handleSubmit(event)}
            >
              {mode === 'register' && (
                <label className="block text-xs text-slate-300">
                  Display name
                  <input
                    aria-describedby={
                      errors.displayName === undefined
                        ? undefined
                        : 'display-name-error'
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
                    disabled={isSubmitting}
                    onChange={(event) => setDisplayName(event.target.value)}
                    value={displayName}
                  />
                  {errors.displayName !== undefined && (
                    <span className="mt-1 block text-rose-300" id="display-name-error">
                      {errors.displayName}
                    </span>
                  )}
                </label>
              )}

              <label className="block text-xs text-slate-300">
                Email
                <input
                  aria-describedby={
                    errors.email === undefined ? undefined : 'email-error'
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
                  disabled={isSubmitting}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  value={email}
                />
                {errors.email !== undefined && (
                  <span className="mt-1 block text-rose-300" id="email-error">
                    {errors.email}
                  </span>
                )}
              </label>

              <label className="block text-xs text-slate-300">
                Password
                <input
                  aria-describedby={
                    errors.password === undefined ? undefined : 'password-error'
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
                  disabled={isSubmitting}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  value={password}
                />
                {errors.password !== undefined && (
                  <span className="mt-1 block text-rose-300" id="password-error">
                    {errors.password}
                  </span>
                )}
              </label>

              {requestError !== null && (
                <p className="rounded-xl border border-rose-300/20 bg-rose-400/10 p-3 text-xs text-rose-200" role="alert">
                  {requestError}
                </p>
              )}

              <button
                className="w-full rounded-xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Log in'
                    : 'Create account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
