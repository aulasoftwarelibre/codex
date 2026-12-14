import { Card } from '@heroui/react'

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
    <Card className="container mx-auto bg-default px-4 py-2">
      <Card.Header className="font-bold">
        Préstamo de libros no disponible para este usuario.
      </Card.Header>
      <Card.Content>
        Tu usuario no está autorizado para pedir libros prestados. Contacta con
        el equipo de coordinación del Aula de Software Libre para autorizar tu
        cuenta.
      </Card.Content>
    </Card>
  )
}
