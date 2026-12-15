/** next-themes keeps the theme under this key. */
const THEME_KEY = 'theme'
const CAMERA_KEY = 'codex-camera'

/** What signing out leaves on the device: nothing about the person. */
export const KEPT_ON_SIGN_OUT = [THEME_KEY, CAMERA_KEY]

export interface CameraPreferences {
  /** The camera chosen last. */
  deviceId?: string
  /** Why Codex needs it was explained before the phone first asked. */
  explained?: boolean
  /** iPhone users were told how to stop being asked each time. */
  iosAdvised?: boolean
}

export function readCamera(): CameraPreferences {
  try {
    return JSON.parse(localStorage.getItem(CAMERA_KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function saveCamera(change: CameraPreferences): void {
  try {
    localStorage.setItem(
      CAMERA_KEY,
      JSON.stringify({ ...readCamera(), ...change }),
    )
  } catch {
    // Private browsing may refuse it: the camera still works, unremembered
  }
}

/** Everything Codex stored on the device, except the theme and the camera. */
export function forgetPerson(): void {
  for (const key of Object.keys(localStorage)) {
    if (!KEPT_ON_SIGN_OUT.includes(key)) localStorage.removeItem(key)
  }
  sessionStorage.clear()
}
