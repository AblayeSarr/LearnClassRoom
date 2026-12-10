import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({
  page,
  totalPages,
  onPageChange,
  total,
  perPage,
  showWhenSinglePage = false,
}: {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  total?: number
  perPage?: number
  showWhenSinglePage?: boolean
}) {
  if (totalPages <= 0) return null
  if (totalPages === 1 && !showWhenSinglePage) return null

  const pages: Array<number | 'ellipsis'> = []
  const start = Math.max(1, page - 1)
  const end = Math.min(totalPages, page + 1)

  if (start > 1) pages.push(1)
  if (start > 2) pages.push('ellipsis')
  for (let index = start; index <= end; index += 1) pages.push(index)
  if (end < totalPages - 1) pages.push('ellipsis')
  if (end < totalPages) pages.push(totalPages)

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="pagination__btn"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Page précédente"
      >
        <ChevronLeft size={17} />
      </button>
      {pages.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`dots-${index}`} className="pagination__btn" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={`pagination__btn ${item === page ? 'pagination__btn--active' : ''}`}
            onClick={() => onPageChange(item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        className="pagination__btn"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Page suivante"
      >
        <ChevronRight size={17} />
      </button>
      {total !== undefined && (
        <span className="pagination__info">
          {total} résultat{total > 1 ? 's' : ''}
          {perPage ? ` · ${perPage} par page` : ''}
        </span>
      )}
    </nav>
  )
}
