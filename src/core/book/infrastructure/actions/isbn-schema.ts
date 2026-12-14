import { z } from 'zod'

import { Isbn } from '@/core/common/domain/value-objects/isbn'

const MESSAGE = 'El ISBN no es válido.'

function isValid(code: string): boolean {
  try {
    Isbn.create(code)
    return true
  } catch {
    return false
  }
}

export const IsbnSchema = z.string().trim().refine(isValid, MESSAGE)

export const OptionalIsbnSchema = z
  .string()
  .trim()
  .refine((code) => code === '' || isValid(code), MESSAGE)
  .optional()
