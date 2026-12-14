'use client'

import { Table } from '@heroui/react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

import type { HistoricalLoansResponse } from '@/core/loan/dto/responses/historical-loans.response'

interface BookViewTabLoansProperties {
  historicalLoans: HistoricalLoansResponse[]
}

export function BookViewTabLoans({
  historicalLoans,
}: BookViewTabLoansProperties) {
  return (
    <>
      <h2 className="mt-4 text-3xl font-bold">Histórico de préstamos</h2>
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Listado historico">
            <Table.Header>
              <Table.Column id="user" isRowHeader>
                Usuario
              </Table.Column>
              <Table.Column id="startsAt">Fecha de préstamo</Table.Column>
              <Table.Column id="finishedAt">Fecha de devolución</Table.Column>
            </Table.Header>
            <Table.Body items={historicalLoans}>
              {(historicalLoan) => (
                <Table.Row id={historicalLoan.id}>
                  <Table.Cell>{historicalLoan.user.name}</Table.Cell>
                  <Table.Cell>{shortDate(historicalLoan.startsAt)}</Table.Cell>
                  <Table.Cell>
                    {shortDate(historicalLoan.finishedAt)}
                  </Table.Cell>
                </Table.Row>
              )}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </>
  )
}

function shortDate(date: string | Date) {
  return format(new Date(date), 'dd/MM/yyyy', {
    locale: es,
  })
}
