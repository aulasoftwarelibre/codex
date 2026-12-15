type SaveReviewRequest = {
  bookId: string
  description: string
  id: string
  score: number
  title: string
  userId: string
}

const SaveReviewRequest = {
  with: (properties: SaveReviewRequest): SaveReviewRequest => properties,
}

export { SaveReviewRequest }
