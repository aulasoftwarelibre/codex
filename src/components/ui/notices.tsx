'use client'

import { type PointerEvent, useCallback, useEffect, useRef } from 'react'
import {
  Button,
  Text,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastQueue as ToastQueue,
  UNSTABLE_ToastRegion as ToastRegion,
} from 'react-aria-components'

import { Icon } from '@/components/ui/icon'

interface Notice {
  kind: 'error' | 'success'
  message: string
}

const TIMEOUT = 4000

const queue = new ToastQueue<Notice>({ maxVisibleToasts: 3 })

export function notifySuccess(message: string) {
  queue.add({ kind: 'success', message }, { timeout: TIMEOUT })
}

export function notifyError(message: string) {
  queue.add({ kind: 'error', message }, { timeout: TIMEOUT })
}

/**
 * The library pauses the timers while focus is inside the region, and a tap
 * or a closed toast leaves it there for good. When the focus got there by
 * pointer, give it back; the timers resume unless the mouse is still over.
 */
function useResumeTimers() {
  const ref = useRef<HTMLDivElement>(null)
  const isMouseOver = useRef(false)
  const isPointer = useRef(false)

  const release = useCallback(() => {
    const region = ref.current
    const focused = document.activeElement
    if (
      isPointer.current &&
      region?.contains(focused) &&
      focused instanceof HTMLElement &&
      focused.tagName !== 'BUTTON'
    ) {
      focused.blur()
    }
    if (!isMouseOver.current && !region?.contains(document.activeElement)) {
      queue.resumeAll()
    }
  }, [])

  useEffect(() => queue.subscribe(() => setTimeout(release)), [release])

  return {
    onKeyDownCapture: () => {
      isPointer.current = false
    },
    onPointerDownCapture: () => {
      isPointer.current = true
    },
    onPointerEnter: (event: PointerEvent<HTMLDivElement>) => {
      isMouseOver.current = event.pointerType === 'mouse'
    },
    onPointerLeave: () => {
      isMouseOver.current = false
    },
    ref,
  }
}

export function Notices() {
  const regionProps = useResumeTimers()

  return (
    <ToastRegion
      {...regionProps}
      aria-label="Avisos"
      className="ntcs"
      queue={queue}
    >
      {({ toast }) => (
        <Toast className="ntc" data-kind={toast.content.kind} toast={toast}>
          <Icon name={toast.content.kind === 'error' ? 'alert' : 'check'} />
          <ToastContent>
            <Text slot="title">{toast.content.message}</Text>
          </ToastContent>
          <Button aria-label="Cerrar" className="ntc-x" slot="close">
            <Icon name="close" />
          </Button>
        </Toast>
      )}
    </ToastRegion>
  )
}
