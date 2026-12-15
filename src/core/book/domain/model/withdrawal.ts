import { DomainError } from '@/core/common/domain/errors/domain-error'

export enum WithdrawalReason {
  DAMAGED = 'DAMAGED',
  DONATED = 'DONATED',
  LOST = 'LOST',
  OTHER = 'OTHER',
}

export class Withdrawal {
  static readonly MAX_NOTE = 500

  private constructor(
    public readonly reason: WithdrawalReason,
    public readonly at: Date,
    public readonly note?: string,
  ) {}

  static create(reason: string, at: Date, note?: string | null): Withdrawal {
    const known = Object.values(WithdrawalReason).find((r) => r === reason)

    if (!known) {
      throw DomainError.cause('Elige un motivo.')
    }

    const text = note?.trim() || undefined

    if (text && text.length > Withdrawal.MAX_NOTE) {
      throw DomainError.cause('La nota es demasiado larga.')
    }

    return new Withdrawal(known, at, text)
  }
}
