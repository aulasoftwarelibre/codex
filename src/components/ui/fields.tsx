'use client'

import type { ReactNode, Ref } from 'react'
import {
  ButtonContext,
  ComboBox,
  type ComboBoxProps,
  FieldError,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Button as RACButton,
  TextField as RACTextField,
  type TextFieldProps as RACTextFieldProps,
  Select,
  type SelectProps,
  SelectValue,
  Text,
  TextArea,
} from 'react-aria-components'

import { Icon } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'
import { type FormResponse, fieldError } from '@/lib/zod/form-response'

interface FieldProperties {
  /** A button or link at the end of the field's line. */
  action?: ReactNode
  className?: string
  hideLabel?: boolean
  hint?: ReactNode
  label: string
  name?: string
  /** Its errors for this name are shown under the field. */
  state?: FormResponse<unknown>
}

type Own<T> = Omit<
  T,
  | 'aria-label'
  | 'children'
  | 'className'
  | 'isInvalid'
  | 'name'
  | 'render'
  | 'style'
  | 'validationBehavior'
>

function rootProps({
  className,
  hideLabel,
  label,
  name,
  state,
}: FieldProperties) {
  return {
    'aria-label': hideLabel ? label : undefined,
    className: cx('fld', className),
    isInvalid: !!fieldError(state, name),
    name,
    // "native" would not let an invalid form be sent again
    validationBehavior: 'aria' as const,
  }
}

/** Around a control: its label, and its hint and error under it. */
export function FieldFrame({
  action,
  children,
  hideLabel,
  hint,
  label,
  name,
  state,
}: FieldProperties & { children: ReactNode }) {
  return (
    <>
      {!hideLabel && <Label className="lbl">{label}</Label>}
      {action ? (
        <div className="fld-line">
          {children}
          <ButtonContext.Provider value={null}>{action}</ButtonContext.Provider>
        </div>
      ) : (
        children
      )}
      {hint && (
        <Text className="hint" slot="description">
          {hint}
        </Text>
      )}
      <FieldError className="err">
        <span role="alert">{fieldError(state, name)}</span>
      </FieldError>
    </>
  )
}

export type TextFieldProperties = Own<RACTextFieldProps> &
  FieldProperties & {
    inputRef?: Ref<HTMLInputElement>
    placeholder?: string
  }

export function TextField({
  action,
  className,
  hideLabel,
  hint,
  inputRef,
  label,
  name,
  placeholder,
  state,
  ...rest
}: TextFieldProperties) {
  const field = { action, className, hideLabel, hint, label, name, state }

  return (
    <RACTextField {...rest} {...rootProps(field)}>
      <FieldFrame {...field}>
        <Input className="fi" placeholder={placeholder} ref={inputRef} />
      </FieldFrame>
    </RACTextField>
  )
}

export type TextAreaFieldProperties = Own<Omit<RACTextFieldProps, 'type'>> &
  Omit<FieldProperties, 'action'> & {
    placeholder?: string
    rows?: number
  }

export function TextAreaField({
  className,
  hideLabel,
  hint,
  label,
  name,
  placeholder,
  rows = 4,
  state,
  ...rest
}: TextAreaFieldProperties) {
  const field = { className, hideLabel, hint, label, name, state }

  return (
    <RACTextField {...rest} {...rootProps(field)}>
      <FieldFrame {...field}>
        <TextArea className="fi" placeholder={placeholder} rows={rows} />
      </FieldFrame>
    </RACTextField>
  )
}

export interface FieldOption {
  description?: string
  id: string
  label: string
}

interface OptionsProperties {
  empty?: string
  items?: readonly FieldOption[]
}

function Options({ empty, items }: OptionsProperties) {
  return (
    <Popover className="opts" offset={6}>
      <ListBox<FieldOption>
        className="opts-in"
        items={items}
        renderEmptyState={() => <p className="opts-none">{empty}</p>}
      >
        {(option) => (
          <ListBoxItem className="opt" id={option.id} textValue={option.label}>
            {({ isSelected }) => (
              <>
                <span>
                  <Text slot="label">{option.label}</Text>
                  {option.description && (
                    <Text className="hint" slot="description">
                      {option.description}
                    </Text>
                  )}
                </span>
                {isSelected && <Icon name="check" />}
              </>
            )}
          </ListBoxItem>
        )}
      </ListBox>
    </Popover>
  )
}

export type SelectFieldProperties = Own<SelectProps<FieldOption>> &
  FieldProperties & { options: readonly FieldOption[] }

export function SelectField({
  action,
  className,
  hideLabel,
  hint,
  label,
  name,
  options,
  placeholder = 'Elige una opción',
  state,
  ...rest
}: SelectFieldProperties) {
  const field = { action, className, hideLabel, hint, label, name, state }

  return (
    <Select {...rest} {...rootProps(field)} placeholder={placeholder}>
      <FieldFrame {...field}>
        <RACButton className="fi fi-select">
          <SelectValue className="truncate">
            {({ defaultChildren, isPlaceholder, selectedText }) =>
              isPlaceholder ? defaultChildren : selectedText
            }
          </SelectValue>
          <Icon name="down" size={16} />
        </RACButton>
      </FieldFrame>
      <Options items={options} />
    </Select>
  )
}

export type ComboBoxFieldProperties = Own<
  Omit<
    ComboBoxProps<FieldOption>,
    'defaultItems' | 'items' | 'onInputChange' | 'selectionMode'
  >
> &
  FieldProperties & {
    empty?: string
    /** With it, `options` are shown as they come, without filtering them. */
    onSearch?: (text: string) => void
    options: readonly FieldOption[]
    placeholder?: string
  }

export function ComboBoxField({
  action,
  className,
  empty = 'Sin resultados',
  hideLabel,
  hint,
  label,
  name,
  onSearch,
  options,
  placeholder,
  state,
  ...rest
}: ComboBoxFieldProperties) {
  const field = { action, className, hideLabel, hint, label, name, state }

  return (
    <ComboBox<FieldOption>
      menuTrigger="focus"
      {...rest}
      {...rootProps(field)}
      {...(onSearch ? { items: options } : { defaultItems: options })}
      allowsEmptyCollection
      onInputChange={onSearch}
    >
      <FieldFrame {...field}>
        <Input className="fi" placeholder={placeholder} />
      </FieldFrame>
      <Options empty={empty} />
    </ComboBox>
  )
}
