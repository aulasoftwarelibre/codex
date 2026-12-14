import { Avatar } from '@heroui/react'
import type { ReactNode } from 'react'

interface UserProps {
  name: string | ReactNode
  description?: string | ReactNode
  avatarSrc?: string
  avatarAlt?: string
  avatarFallback?: string
  className?: string
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function User({
  name,
  description,
  avatarSrc,
  avatarAlt,
  avatarFallback,
  className = '',
}: UserProps) {
  const fallback =
    avatarFallback || (typeof name === 'string' ? getInitials(name) : '?')

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-sm outline-none ${className}`}
    >
      <Avatar>
        {avatarSrc && (
          <Avatar.Image
            alt={avatarAlt || (typeof name === 'string' ? name : '')}
            src={avatarSrc}
          />
        )}
        <Avatar.Fallback>{fallback}</Avatar.Fallback>
      </Avatar>
      <div className="flex flex-col items-start">
        <span className="text-sm">{name}</span>
        {description && (
          <span className="text-xs text-muted">{description}</span>
        )}
      </div>
    </div>
  )
}
