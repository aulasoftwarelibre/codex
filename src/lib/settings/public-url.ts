/** Where Codex is served, from the settings Codex starts with. */
export function publicUrl(): URL | undefined {
  const url = process.env.BETTER_AUTH_URL

  return url ? new URL(url) : undefined
}
