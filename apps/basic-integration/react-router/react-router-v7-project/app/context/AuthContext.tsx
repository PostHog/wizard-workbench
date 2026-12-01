import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { usePostHog } from '@posthog/react'
import type { FakeUser } from '~/lib/utils/auth'
import { getCurrentUser, setCurrentUser, fakeLogin, fakeSignup, fakeLogout } from '~/lib/utils/auth'

interface AuthContextType {
  user: FakeUser | null
  login: (username: string, password: string) => boolean
  signup: (username: string, email: string, password: string) => FakeUser | null
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const posthog = usePostHog()
  const [user, setUser] = useState<FakeUser | null>(null)

  const identifyUser = (authenticatedUser: FakeUser) => {
    // `id` is the generated stable user identifier; PII remains on the person record.
    posthog?.identify(authenticatedUser.id, {
      username: authenticatedUser.username,
      email: authenticatedUser.email,
    })
  }

  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)
    // Restore identity after hydration for a persisted authenticated session.
    if (currentUser) {
      identifyUser(currentUser)
    }
  }, [posthog])

  const login = (username: string, password: string): boolean => {
    const loggedInUser = fakeLogin(username, password)
    if (loggedInUser) {
      identifyUser(loggedInUser)
      posthog?.capture('user_logged_in', { login_method: 'username_password' })
      setUser(loggedInUser)
      return true
    }
    return false
  }

  const signup = (username: string, email: string, password: string): FakeUser | null => {
    try {
      const newUser = fakeSignup(username, email, password)
      identifyUser(newUser)
      posthog?.capture('user_signed_up', { signup_method: 'username_email_password' })
      setUser(newUser)
      return newUser
    } catch (error) {
      console.error('Signup error:', error)
      return null
    }
  }

  const logout = () => {
    if (user) {
      posthog?.capture('user_logged_out')
      posthog?.reset()
    }
    fakeLogout()
    setUser(null)
  }

  // Sync authenticated state and PostHog identity when another tab changes localStorage.
  useEffect(() => {
    const syncCurrentUser = () => {
      const currentUser = getCurrentUser()
      if (currentUser?.id === user?.id) return

      if (user) {
        posthog?.reset()
      }
      if (currentUser) {
        identifyUser(currentUser)
      }
      setUser(currentUser)
    }

    window.addEventListener('storage', syncCurrentUser)
    const interval = setInterval(syncCurrentUser, 1000)
    
    return () => {
      window.removeEventListener('storage', syncCurrentUser)
      clearInterval(interval)
    }
  }, [posthog, user?.id])

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        signup,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

