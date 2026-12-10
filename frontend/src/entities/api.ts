export interface Pagination {
  page: number
  per_page: number
  total: number
  total_pages: number
}

export interface ApiSuccess<T> {
  success: true
  data: T
  'request-id': string
  meta?: Pagination
}

export interface ApiFailure {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
    stack?: string
  }
  request_id: string
}

export type ApiPayload<T> = ApiSuccess<T> | ApiFailure
