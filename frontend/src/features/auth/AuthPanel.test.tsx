import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthContext'
import { AuthPanel } from './AuthPanel'
import { BRAND } from '../../config/brand'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function authenticationResponse(displayName = 'Hunter') {
  return {
    accessToken: 'signed-token',
    tokenType: 'Bearer',
    expiresIn: 3600,
    user: {
      id: 11,
      email: 'surfer@example.com',
      displayName,
    },
  }
}

describe('AuthPanel', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(authenticationResponse()),
    )
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('logs in, displays the authenticated user, and logs out', async () => {
    const user = userEvent.setup()
    render(
      <AuthProvider>
        <AuthPanel />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText(BRAND.fullName)).toBeInTheDocument()
    expect(
      screen.getByText(
        'Sign in to save favourite spots and manage your private locations.',
      ),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Email'), 'surfer@example.com')
    await user.type(screen.getByLabelText('Password'), 'secure-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('Hunter')).toBeInTheDocument()
    expect(localStorage.getItem('breakline-nz:access-token')).toBe('signed-token')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(localStorage.getItem('breakline-nz:access-token')).toBeNull()
  })

  it('shows client validation before submitting login', async () => {
    const user = userEvent.setup()
    render(
      <AuthProvider>
        <AuthPanel />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await user.type(screen.getByLabelText('Email'), 'invalid')
    await user.type(screen.getByLabelText('Password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(
      screen.getByText('Password must be at least 8 characters.'),
    ).toBeInTheDocument()
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it('registers through the focused registration form', async () => {
    const user = userEvent.setup()
    render(
      <AuthProvider>
        <AuthPanel />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await user.click(
      screen.getByRole('button', { name: 'Show registration form' }),
    )
    expect(
      screen.getByText(`Create your ${BRAND.shortName} account.`),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Display name'), 'Hunter')
    await user.type(screen.getByLabelText('Email'), 'surfer@example.com')
    await user.type(screen.getByLabelText('Password'), 'secure-password')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Hunter')).toBeInTheDocument()
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:8080/api/auth/register',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows understandable authentication API errors', async () => {
    const user = userEvent.setup()
    vi.mocked(globalThis.fetch).mockResolvedValue(
      jsonResponse(
        {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
        401,
      ),
    )
    render(
      <AuthProvider>
        <AuthPanel />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    await user.type(screen.getByLabelText('Email'), 'surfer@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument()
  })
})
