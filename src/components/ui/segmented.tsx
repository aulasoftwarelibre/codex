'use client'

import { type ReactNode, useId } from 'react'
import {
  Link,
  Radio,
  RadioGroup,
  type RadioGroupProps,
  ToggleButton,
  ToggleButtonGroup,
} from 'react-aria-components'

import { FieldFrame } from '@/components/ui/fields'
import { Icon, type IconName } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'
import { type FormResponse, fieldError } from '@/lib/zod/form-response'

interface SegmentedLinksProperties {
  className?: string
  /** The `href` of the item for this page. */
  current: string
  items: readonly { href: string; label: string }[]
  label: string
}

export function SegmentedLinks({
  className,
  current,
  items,
  label,
}: SegmentedLinksProperties) {
  return (
    <nav aria-label={label} className={cx('seg', className)}>
      {items.map((item) => (
        <Link
          aria-current={item.href === current ? 'page' : undefined}
          className="fo"
          href={item.href}
          key={item.href}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}

export interface FilterOption<T extends string> {
  count?: number
  icon?: IconName
  id: T
  label: string
}

interface FilterProperties<T extends string> {
  className?: string
  label: string
  onChange: (value: T) => void
  options: readonly FilterOption<T>[]
  value: T
}

function FilterGroup<T extends string>({
  className,
  onChange,
  options,
  orientation,
  title,
  value,
  ...rest
}: Omit<FilterProperties<T>, 'label'> & {
  'aria-label'?: string
  'aria-labelledby'?: string
  orientation: 'horizontal' | 'vertical'
  title?: ReactNode
}) {
  return (
    <ToggleButtonGroup
      {...rest}
      className={className}
      disallowEmptySelection
      onSelectionChange={([chosen]) => {
        if (chosen !== value) onChange(chosen as T)
      }}
      orientation={orientation}
      selectedKeys={[value]}
      selectionMode="single"
    >
      {title}
      {options.map(({ count, icon, id, label }) => (
        <ToggleButton className="fo" id={id} key={id}>
          <span className="fo-t">
            {icon && <Icon name={icon} size={13} />}
            {label}
          </span>{' '}
          {count !== undefined && <small>{count}</small>}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}

/** Filters in a line, each with how many results it leaves. */
export function SegmentedFilter<T extends string>({
  className,
  label,
  ...rest
}: FilterProperties<T>) {
  return (
    <FilterGroup
      {...rest}
      aria-label={label}
      className={cx('seg', className)}
      orientation="horizontal"
    />
  )
}

/** Around the filter lists of a page: a column that becomes a line. */
export function Filters({ children }: { children: ReactNode }) {
  return (
    <aside aria-label="Filtros" className="side">
      {children}
    </aside>
  )
}

/** Filters in a column, each with how many results it leaves. */
export function FilterList<T extends string>({
  className,
  label,
  ...rest
}: FilterProperties<T>) {
  const id = useId()

  return (
    <FilterGroup
      {...rest}
      aria-labelledby={id}
      className={cx('fg', className)}
      orientation="vertical"
      title={<h2 id={id}>{label}</h2>}
    />
  )
}

interface SegmentedRadioGroupProperties<T extends string>
  extends Pick<RadioGroupProps, 'isDisabled' | 'isRequired'> {
  className?: string
  defaultValue?: T
  hideLabel?: boolean
  hint?: string
  label: string
  name?: string
  onChange?: (value: T) => void
  options: readonly { id: T; label: string }[]
  state?: FormResponse<unknown>
  value?: T
}

export function SegmentedRadioGroup<T extends string>({
  className,
  hideLabel,
  hint,
  label,
  name,
  onChange,
  options,
  state,
  ...rest
}: SegmentedRadioGroupProperties<T>) {
  return (
    <RadioGroup
      {...rest}
      aria-label={hideLabel ? label : undefined}
      className={cx('fld', className)}
      isInvalid={!!fieldError(state, name)}
      name={name}
      onChange={onChange && ((value) => onChange(value as T))}
      orientation="horizontal"
      validationBehavior="aria"
    >
      <FieldFrame
        hideLabel={hideLabel}
        hint={hint}
        label={label}
        name={name}
        state={state}
      >
        <div className="seg">
          {options.map((option) => (
            <Radio className="fo" key={option.id} value={option.id}>
              {option.label}
            </Radio>
          ))}
        </div>
      </FieldFrame>
    </RadioGroup>
  )
}
