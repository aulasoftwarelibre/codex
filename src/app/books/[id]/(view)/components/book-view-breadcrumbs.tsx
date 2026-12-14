'use client'

import { Breadcrumbs, BreadcrumbsItem } from '@heroui/react'

interface BookBreadcrumbsProperties {
  title: string
}

export function BookViewBreadcrumbs(properties: BookBreadcrumbsProperties) {
  const { title } = properties

  return (
    <Breadcrumbs>
      <BreadcrumbsItem href="/">Inicio</BreadcrumbsItem>
      <BreadcrumbsItem className="overflow-hidden text-ellipsis">
        {title}
      </BreadcrumbsItem>
    </Breadcrumbs>
  )
}
