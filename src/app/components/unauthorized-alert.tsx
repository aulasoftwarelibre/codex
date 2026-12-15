import { NoticeBox } from '@/components/ui/notice-box'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

interface UnauthorizedAlertProperties {
  user?: UserResponse
}

export function UnauthorizedAlert(properties: UnauthorizedAlertProperties) {
  const { user } = properties

  if (
    !user ||
    user.roles.some((role) => ['ROLE_MEMBER', 'ROLE_ADMIN'].includes(role))
  ) {
    return null
  }

  return (
    <NoticeBox>
      <b>Préstamo de libros no disponible para este usuario.</b>
      <p>
        Tu usuario no está autorizado para pedir libros prestados. Contacta con
        el equipo de coordinación del Aula de Software Libre para autorizar tu
        cuenta.
      </p>
    </NoticeBox>
  )
}
