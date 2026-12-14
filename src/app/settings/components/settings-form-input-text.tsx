'use client'

import { useActionState, useEffect, useState } from 'react'

import { SettingsFormInputSubmit } from '@/app/settings/components/settings-form-input-submit'
import {
  type FormInputProperties,
  InputForm,
} from '@/components/form/input-form'
import { notifySuccess } from '@/components/ui/notices'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import {
  type UpdatableFields,
  updateSetting,
} from '@/core/user/infrastructure/actions/update-setting'
import { FormResponse } from '@/lib/zod/form-response'

interface SettingsFormInputTextProperties {
  field: UpdatableFields
  inputProperties: Omit<FormInputProperties, 'state' | 'name' | 'onChange'>
  status: string
  user: UserResponse
}

function useController(properties: SettingsFormInputTextProperties) {
  const [isMutated, setIsMutated] = useState(false)
  const { field, user } = properties
  const formData = {
    field,
    value: user[field],
  }

  const formState = useActionState(
    updateSetting,
    FormResponse.initialState(formData),
  )

  return { ...properties, formState, isMutated, setIsMutated }
}

export function SettingsFormInputText(
  properties: SettingsFormInputTextProperties,
) {
  const { field, formState, inputProperties, isMutated, setIsMutated, status } =
    useController(properties)

  const [state, action] = formState

  useEffect(() => {
    if (state.success) {
      notifySuccess('Perfil actualizado')
      setIsMutated(false)
    }
  }, [state, setIsMutated])

  return (
    <form action={action} className="flex flex-col gap-y-4">
      <InputForm
        {...inputProperties}
        defaultValue={state.data.value}
        name="value"
        onChange={() => setIsMutated(true)}
        state={state}
        aria-label={field}
      />
      <input name="field" type="hidden" value={field} />
      <SettingsFormInputSubmit isDisabled={!isMutated} status={status} />
    </form>
  )
}
