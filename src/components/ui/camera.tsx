'use client'

import type { Ref } from 'react'
import { ProgressBar, Button as RACButton } from 'react-aria-components'

import { Button } from '@/components/ui/button'
import { type FieldOption, SelectField } from '@/components/ui/fields'
import { Icon } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'

interface CameraViewProperties {
  /** Under the message, such as allowing the camera or retrying. */
  action?: { label: string; onPress: () => void }
  /** Shown instead of the picture, when there is none. */
  error?: string
  /** The picture is running: shows "Cámara activa" and the frame. */
  live?: boolean
  /** Shown instead of the picture before it starts, such as why it is needed. */
  notice?: string
  /** Changes to the next camera. Only on phones, which have no list. */
  onSwitch?: () => void
  /** Smaller on phones, while a result is shown next to it. */
  result?: boolean
  /** The code being looked up, over the frozen picture. */
  searching?: string
  videoRef?: Ref<HTMLVideoElement>
}

export function CameraView({
  action,
  error,
  live = false,
  notice,
  onSwitch,
  result = false,
  searching,
  videoRef,
}: CameraViewProperties) {
  const still = !!searching || result
  const message = error ?? notice

  return (
    <div className={cx('cam', result && 'res')}>
      <video
        aria-label="Imagen de la cámara"
        hidden={!!message}
        muted
        playsInline
        ref={videoRef}
      />
      {message ? (
        <div className="cam-msg">
          <p role={error ? 'alert' : undefined}>{message}</p>
          {action && (
            <Button onPress={action.onPress} variant="alt">
              {action.label}
            </Button>
          )}
        </div>
      ) : (
        <div aria-hidden="true" className="cam-fr">
          {!still && <div className="cam-ln" />}
        </div>
      )}
      {(live || onSwitch) && (
        <div className="cam-top">
          {live && (
            <span className="cam-pill">
              <i />
              Cámara activa
            </span>
          )}
          {onSwitch && (
            <RACButton className="cam-pill" onPress={onSwitch}>
              <Icon name="camera" size={16} />
              Cambiar cámara
            </RACButton>
          )}
        </div>
      )}
      {searching ? (
        <div className="cam-tip" role="status">
          <ProgressBar
            aria-label="Buscando"
            className="spinner"
            isIndeterminate
          />
          Buscando {searching}…
        </div>
      ) : (
        live &&
        !result && (
          <p className="cam-tip">Centra el código de barras en el recuadro</p>
        )
      )}
    </div>
  )
}

interface CameraPickerProperties {
  cameras: readonly FieldOption[]
  onChange: (id: string) => void
  selected?: string
}

/** The list of cameras, on computers and tablets. */
export function CameraPicker({
  cameras,
  onChange,
  selected,
}: CameraPickerProperties) {
  return (
    <SelectField
      className="cam-pick"
      label="Cámara"
      onSelectionChange={(key) => key !== null && onChange(String(key))}
      options={cameras}
      selectedKey={selected ?? null}
    />
  )
}
