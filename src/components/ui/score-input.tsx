'use client'

import { Radio, RadioGroup, type RadioGroupProps } from 'react-aria-components'

import { FieldFrame } from '@/components/ui/fields'
import { Icon } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'
import { type FormResponse, fieldError } from '@/lib/zod/form-response'

interface ScoreInputProperties
  extends Pick<RadioGroupProps, 'isDisabled' | 'isRequired'> {
  className?: string
  defaultValue?: number
  hideLabel?: boolean
  label: string
  name?: string
  onChange?: (score: number) => void
  state?: FormResponse<unknown>
  value?: number
}

const text = (score?: number) => score?.toString()

export function ScoreInput({
  className,
  defaultValue,
  hideLabel,
  label,
  name,
  onChange,
  state,
  value,
  ...rest
}: ScoreInputProperties) {
  return (
    <RadioGroup
      {...rest}
      aria-label={hideLabel ? label : undefined}
      className={cx('fld', className)}
      defaultValue={text(defaultValue)}
      isInvalid={!!fieldError(state, name)}
      name={name}
      onChange={onChange && ((score) => onChange(Number(score)))}
      orientation="horizontal"
      validationBehavior="aria"
      value={text(value)}
    >
      {({ state: { selectedValue } }) => (
        <FieldFrame
          hideLabel={hideLabel}
          label={label}
          name={name}
          state={state}
        >
          <div className="flex">
            {[1, 2, 3, 4, 5].map((score) => (
              <Radio
                aria-label={`${score} de 5`}
                className={cx('score', score <= Number(selectedValue) && 'on')}
                key={score}
                value={`${score}`}
              >
                <Icon name="star" size={22} />
              </Radio>
            ))}
          </div>
        </FieldFrame>
      )}
    </RadioGroup>
  )
}
