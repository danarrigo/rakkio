// Google sign-in returns to tidewell://auth. openAuthSessionAsync reads that URL itself, but
// Android also hands it to the router, which has no /auth page and would show Unmatched Route.
const AUTH_RETURN = /(^|\/)auth([?#]|$)/

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (!AUTH_RETURN.test(path)) return path
  // Staying put keeps the sign-in screen up while the session is exchanged.
  return initial ? '/' : null
}
