'use client'

import { useSyncExternalStore } from 'react'

import { isInstalled, isIos } from '@/lib/pwa/platform'

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

declare global {
  interface Window {
    /** Caught by the script in the layout, in case it comes before React. */
    __codexInstall?: InstallPrompt
  }
}

let offer: InstallPrompt | undefined
const listeners = new Set<() => void>()

function update(next: InstallPrompt | undefined) {
  offer = next
  for (const listener of listeners) listener()
}

if (typeof window !== 'undefined') {
  offer = window.__codexInstall
  window.addEventListener('beforeinstallprompt', (event) => {
    // Never the browser's own banner: it is offered from the menu
    event.preventDefault()
    update(event as InstallPrompt)
  })
  window.addEventListener('appinstalled', () => update(undefined))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** `prompt`: the browser installs it. `steps`: it has to be explained, as on an iPhone. */
export type InstallWay = 'prompt' | 'steps'

function way(): InstallWay | undefined {
  if (isInstalled()) return undefined
  if (offer) return 'prompt'

  return isIos() ? 'steps' : undefined
}

export function useInstallWay(): InstallWay | undefined {
  return useSyncExternalStore(subscribe, way, () => undefined)
}

export async function promptInstall(): Promise<void> {
  const shown = offer
  // The browser lets it be used once
  update(undefined)
  await shown?.prompt()
}
