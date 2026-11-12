/**
 * Mimics App\Support\ListQuery for mock handlers:
 * ?search ?sort ?direction ?page ?per_page ?from ?to and simple equality filters.
 */
export interface ListOptions<T> {
  search?: (item: T) => string
  /** sort key -> value getter */
  sorts?: Record<string, (item: T) => string | number | null>
  defaultSort?: string
  defaultDirection?: 'asc' | 'desc'
  /** query key -> predicate */
  filters?: Record<string, (item: T, value: string) => boolean>
  /** date getter used by ?from / ?to */
  date?: (item: T) => string | null
}

export function paginate<T, R = T>(items: T[], url: URL, opts: ListOptions<T> = {}, map: (item: T) => R = (x) => x as unknown as R) {
  const q = url.searchParams
  let rows = [...items]

  const term = q.get('search')?.trim().toLowerCase()
  if (term && opts.search) rows = rows.filter((r) => opts.search!(r).toLowerCase().includes(term))

  for (const [key, predicate] of Object.entries(opts.filters ?? {})) {
    const value = q.get(key)
    if (value !== null && value !== '') rows = rows.filter((r) => predicate(r, value))
  }

  if (opts.date) {
    const from = q.get('from')
    const to = q.get('to')
    if (from) rows = rows.filter((r) => (opts.date!(r) ?? '').slice(0, 10) >= from)
    if (to) rows = rows.filter((r) => (opts.date!(r) ?? '').slice(0, 10) <= to)
  }

  const sortKey = q.get('sort') && opts.sorts?.[q.get('sort')!] ? q.get('sort')! : opts.defaultSort
  const dir = (q.get('sort') && opts.sorts?.[q.get('sort')!] ? q.get('direction') : opts.defaultDirection) === 'asc' ? 1 : -1
  if (sortKey && opts.sorts?.[sortKey]) {
    const get = opts.sorts[sortKey]
    rows.sort((a, b) => {
      const x = get(a) ?? ''
      const y = get(b) ?? ''
      return (x < y ? -1 : x > y ? 1 : 0) * dir
    })
  }

  const perPage = Math.min(Math.max(Number(q.get('per_page') ?? 15) || 15, 1), 100)
  const total = rows.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const page = Math.min(Math.max(Number(q.get('page') ?? 1) || 1, 1), lastPage)
  const slice = rows.slice((page - 1) * perPage, page * perPage)

  return {
    data: slice.map(map),
    links: { first: null, last: null, prev: null, next: null },
    meta: {
      current_page: page,
      from: total ? (page - 1) * perPage + 1 : null,
      last_page: lastPage,
      per_page: perPage,
      to: total ? (page - 1) * perPage + slice.length : null,
      total,
      path: url.pathname,
    },
  }
}

export const eq = <T,>(get: (item: T) => unknown) => (item: T, value: string) => String(get(item)) === value
export const bool = <T,>(get: (item: T) => boolean) => (item: T, value: string) => get(item) === ['1', 'true'].includes(value)
