import { Bars2Icon, UserIcon } from '@heroicons/react/24/outline'
import { Avatar, Dropdown, Label } from '@heroui/react'

export function HeaderUnauthenticatedMenu() {
  return (
    <Dropdown>
      <Dropdown.Trigger aria-label="Menú de usuario">
        <Avatar size="md">
          <Avatar.Fallback>
            <Bars2Icon height={24} width={24} />
          </Avatar.Fallback>
        </Avatar>
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu aria-label="Profile actions">
          <Dropdown.Item href="/signin" id="signin" textValue="Iniciar sesión">
            <UserIcon height={24} width={24} />
            <Label>Iniciar sesión</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
