// Reading backend errors thrown by $fetch: the HTTP status and the most useful message
type FetchErrorLike = { statusCode?: number; status?: number; data?: unknown }

const asFetchError = (err: unknown): FetchErrorLike =>
  typeof err === 'object' && err !== null ? (err as FetchErrorLike) : {}

export const apiStatus = (err: unknown): number | undefined => {
  const e = asFetchError(err)
  return e.statusCode ?? e.status
}

// ProblemDetails `detail` first, then the first field error, then a plain-text body
export const apiErrorMessage = (err: unknown, fallback: string): string => {
  const data = asFetchError(err).data
  if (typeof data === 'string') return data.trim() || fallback
  if (typeof data !== 'object' || data === null) return fallback
  const { detail, errors } = data as { detail?: unknown; errors?: unknown }
  if (typeof detail === 'string' && detail) return detail
  const first: unknown = errors && typeof errors === 'object' ? Object.values(errors).flat()[0] : undefined
  return typeof first === 'string' ? first : fallback
}
