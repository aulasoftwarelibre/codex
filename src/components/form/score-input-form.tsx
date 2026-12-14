'use client'

import {
  Label,
  Radio,
  RadioGroup,
  type RadioGroupProps,
  type RadioProps,
} from '@heroui/react'
import { useState } from 'react'

import { StarIcon } from '@/components/image/star-icon'

type ScoreInputFormProperties = RadioGroupProps & { label?: string }

const STARS = ['1', '2', '3', '4', '5']
const DEFAULT_SCORE = '5'

export function ScoreInputForm(properties: ScoreInputFormProperties) {
  const { defaultValue, label, ...rest } = properties
  const [selected, setSelected] = useState(defaultValue || DEFAULT_SCORE)

  return (
    <RadioGroup
      onChange={setSelected}
      orientation="horizontal"
      value={selected}
      {...rest}
    >
      {label && <Label>{label}</Label>}
      {STARS.slice(0, +selected).map((score) => (
        <StarRadio key={score} value={score}>
          <StarIcon isActive />
        </StarRadio>
      ))}
      {STARS.slice(+selected).map((score) => (
        <StarRadio key={score} value={score}>
          <StarIcon />
        </StarRadio>
      ))}
    </RadioGroup>
  )
}

function StarRadio(properties: RadioProps & { children: React.ReactNode }) {
  const { children, ...rest } = properties

  return (
    <Radio {...rest}>
      <Radio.Content>{children}</Radio.Content>
    </Radio>
  )
}
