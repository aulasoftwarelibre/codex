import { StatusLabel } from '@/components/ui/status-label'
import { cx } from '@/lib/utils/cx'

interface RoleLabelsProperties {
  className?: string
  roles: readonly string[]
}

/** Nothing for who is neither a member nor an admin. */
export function RoleLabels({ className, roles }: RoleLabelsProperties) {
  const isMember = roles.includes('ROLE_MEMBER')
  const isAdmin = roles.includes('ROLE_ADMIN')

  if (!isMember && !isAdmin) return null

  return (
    <div className={cx('flex flex-wrap gap-1', className)}>
      {isMember && <StatusLabel dot={false}>Socio</StatusLabel>}
      {isAdmin && (
        <StatusLabel dot={false} tone="ok">
          Administrador
        </StatusLabel>
      )}
    </div>
  )
}
