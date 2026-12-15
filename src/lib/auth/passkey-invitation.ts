const KEY = 'codex.passkey-invitation-dismissed'
const QUIET_FOR = 30 * 24 * 60 * 60 * 1000

/** "Ahora no" is kept on this device only, so another device still gets the invitation. */
export function wasDismissedRecently(now = Date.now()): boolean {
  const since = Number(localStorage.getItem(KEY))

  return Number.isFinite(since) && since > 0 && now - since < QUIET_FOR
}

export function dismissInvitation(now = Date.now()): void {
  localStorage.setItem(KEY, String(now))
}
