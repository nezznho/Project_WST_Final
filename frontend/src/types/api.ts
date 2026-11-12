/**
 * Shapes shared by every Laravel API Resource response.
 * Feature-specific types live in src/features/<feature>/types.ts.
 */

/** JsonResource: { data: T } */
export interface ApiResource<T> {
  data: T
}

/** ResourceCollection + LengthAwarePaginator */
export interface Paginated<T> {
  data: T[]
  links: {
    first: string | null
    last: string | null
    prev: string | null
    next: string | null
  }
  meta: {
    current_page: number
    from: number | null
    last_page: number
    per_page: number
    to: number | null
    total: number
    path: string
  }
}

/** Common query-string parameters accepted by every admin list endpoint. */
export interface ListParams {
  page?: number
  per_page?: number
  search?: string
  sort?: string
  direction?: 'asc' | 'desc'
  [filter: string]: string | number | boolean | undefined
}

export interface MessageResponse {
  message: string
}
