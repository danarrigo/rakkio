import { useQueryClient } from '@tanstack/react-query'
import * as Crypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import * as WebBrowser from 'expo-web-browser'
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  API_URL,
  ApiError,
  client,
  setSessionToken,
  setUnauthorizedHandler,
  unwrap,
  usesDevelopmentUser,
} from '@/api/client'

const TOKEN_KEY = 'tidewell.session'
const REDIRECT = 'tidewell://auth'
// Must match the versions the API currently requires (apps/api/src/routes.rs).
const TERMS_VERSION = '2026-10-04'
const PRIVACY_VERSION = '2026-11-04-groups'

const SIGN_IN_ERRORS: Record<string, string> = {
  invite_required: 'Tidewell is invite-only right now, and this Google account has no invite.',
  capacity_reached: 'Tidewell has reached its account limit for now. Try again later.',
  legal_acceptance_required: 'Accept the Terms and Privacy Policy to sign in.',
}

type State = 'loading' | 'signed-out' | 'signed-in'

interface Session {
  state: State
  signIn: () => Promise<string | null>
  signOut: () => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

function base64Url(value: string) {
  return value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomVerifier() {
  const bytes = Crypto.getRandomBytes(32)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return base64Url(btoa(binary))
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<State>('loading')

  const forget = useCallback(async () => {
    setSessionToken(null)
    await SecureStore.deleteItemAsync(TOKEN_KEY)
    queryClient.clear()
    setState(usesDevelopmentUser ? 'signed-in' : 'signed-out')
  }, [queryClient])

  useEffect(() => {
    setUnauthorizedHandler(() => void forget())
    void SecureStore.getItemAsync(TOKEN_KEY).then((token) => {
      setSessionToken(token)
      setState(token || usesDevelopmentUser ? 'signed-in' : 'signed-out')
    })
    return () => setUnauthorizedHandler(null)
  }, [forget])

  const signIn = useCallback(async () => {
    const verifier = randomVerifier()
    const challenge = base64Url(
      await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
        encoding: Crypto.CryptoEncoding.BASE64,
      }),
    )
    const start = new URL(`${API_URL}/api/v1/auth/google/start`)
    start.searchParams.set('terms_version', TERMS_VERSION)
    start.searchParams.set('privacy_version', PRIVACY_VERSION)
    start.searchParams.set('age_confirmed', 'true')
    start.searchParams.set('mobile_challenge', challenge)
    const result = await WebBrowser.openAuthSessionAsync(start.toString(), REDIRECT)
    if (result.type !== 'success') return null
    const returned = new URL(result.url)
    const failure = returned.searchParams.get('error')
    if (failure) return SIGN_IN_ERRORS[failure] ?? 'Google sign-in was not completed.'
    const code = returned.searchParams.get('code')
    if (!code) return 'Google sign-in was not completed.'
    try {
      const session = unwrap(
        await client.POST('/api/v1/session/mobile', { body: { code, verifier } }),
      )
      await SecureStore.setItemAsync(TOKEN_KEY, session.token)
      setSessionToken(session.token)
      setState('signed-in')
      return null
    } catch (cause) {
      return cause instanceof ApiError ? cause.message : "Couldn't reach Tidewell. Try again."
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await client.POST('/api/v1/session/logout')
    } finally {
      await forget()
    }
  }, [forget])

  const value = useMemo(() => ({ state, signIn, signOut }), [state, signIn, signOut])
  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession() {
  const session = use(SessionContext)
  if (!session) throw new Error('useSession must be used inside SessionProvider')
  return session
}
