import { Card } from '@heroui/react'
import type { ReactNode } from 'react'

interface AuthModalFooterProperties {
  children: ReactNode
}

function useController(properties: AuthModalFooterProperties) {
  return { ...properties }
}

export function AuthCardFooter(properties: AuthModalFooterProperties) {
  const { children } = useController(properties)
  return (
    <Card.Footer>
      <p className="text-center text-sm">{children}</p>
    </Card.Footer>
  )
}
