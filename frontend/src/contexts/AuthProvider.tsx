import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AuthContext } from './AuthContext'
import type { AuthContextValue } from './auth-context'
import { authService } from '../services/auth.service'
import { configureApiClient } from '../services/apiClient'
import type { AuthTokens, LoginInput, RegisterInput } from '../entities/auth'
import type { User } from '../entities/user'

const STORAGE_KEY = 'learnclassroom_session'

interface StoredSession {
  user: User
  tokens: AuthTokens
}

function readSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)

    if (!raw) return null

    const parsed = JSON.parse(raw) as StoredSession

    if (
      !parsed?.user?.id ||
      !parsed?.tokens?.access_token ||
      !parsed?.tokens?.refresh_token
    ) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }

    return parsed
  } catch {
    sessionStorage.removeItem(STORAGE_KEY)
    return null
  }
}

function persist(user: User | null, tokens: AuthTokens | null): void {
  if (user && tokens) {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ user, tokens } satisfies StoredSession),
    )
  } else {
    sessionStorage.removeItem(STORAGE_KEY)
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [tokens, setTokens] = useState<AuthTokens | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const userRef = useRef<User | null>(null)
  const tokensRef = useRef<AuthTokens | null>(null)

  const applySession = useCallback(
    (nextUser: User, nextTokens: AuthTokens) => {
      userRef.current = nextUser
      tokensRef.current = nextTokens
      persist(nextUser, nextTokens)
      setUser(nextUser)
      setTokens(nextTokens)
    },
    [],
  )

  const clearSession = useCallback(() => {
    userRef.current = null
    tokensRef.current = null
    persist(null, null)
    setUser(null)
    setTokens(null)
  }, [])

  useEffect(() => {
    configureApiClient({
      getSession: () => ({
        accessToken: tokensRef.current?.access_token ?? null,
        refreshToken: tokensRef.current?.refresh_token ?? null,
      }),
      refresh: (refreshToken) => authService.refresh(refreshToken),
      onTokens: (nextTokens) => {
        if (userRef.current) {
          applySession(userRef.current, nextTokens)
        }
      },
      onSessionLost: () => {
        clearSession()
      },
    })
  }, [applySession, clearSession])

  useEffect(() => {
    let active = true

    async function restore(): Promise<void> {
      const session = readSession()

      if (!session) {
        if (active) setIsLoading(false)
        return
      }

      applySession(session.user, session.tokens)

      if (active) setIsLoading(false)

      try {
        let currentTokens = session.tokens
        let currentUser: User

        try {
          currentUser = await authService.me(currentTokens.access_token)
        } catch {
          currentTokens = await authService.refresh(
            currentTokens.refresh_token,
          )
          currentUser = await authService.me(currentTokens.access_token)
        }

        if (active) applySession(currentUser, currentTokens)
      } catch {
        if (active) clearSession()
      }
    }

    void restore()

    return () => {
      active = false
    }
  }, [applySession, clearSession])

  const login = useCallback(
    async (input: LoginInput) => {
      const response = await authService.login(input)
      applySession(response.user, response)
      return response
    },
    [applySession],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      const response = await authService.register(input)
      applySession(response.user, response)
      return response
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    const refreshToken = tokensRef.current?.refresh_token

    try {
      if (refreshToken) await authService.logout(refreshToken)
    } finally {
      clearSession()
    }
  }, [clearSession])

  const refreshUser = useCallback(async () => {
    const accessToken = tokensRef.current?.access_token

    if (!accessToken) return

    const fresh = await authService.me(accessToken)

    if (tokensRef.current) {
      applySession(fresh, tokensRef.current)
    }
  }, [applySession])

  const updateUser = useCallback(
    (nextUser: User) => {
      if (tokensRef.current) applySession(nextUser, tokensRef.current)
    },
    [applySession],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken: tokens?.access_token ?? null,
      isAuthenticated: Boolean(user && tokens),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
      clearSession,
    }),
    [
      user,
      tokens,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
      clearSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
