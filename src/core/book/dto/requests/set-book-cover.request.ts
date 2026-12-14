type SetBookCoverRequest = {
  data: Uint8Array
  id: string
}

const SetBookCoverRequest = {
  with: (properties: SetBookCoverRequest) => properties,
}

export { SetBookCoverRequest }
