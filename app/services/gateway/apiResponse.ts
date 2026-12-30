/** Spring REST API 回傳契約。HTTP 成功仍可能需要補資料，請保留 code 判斷情境。 */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  return typeof value === 'object' && value !== null
    && typeof (value as ApiResponse<unknown>).code === 'number'
    && typeof (value as ApiResponse<unknown>).message === 'string'
    && Object.prototype.hasOwnProperty.call(value, 'data')
}

/** Spring API 取 data；Nuxt 自有的 demo／registration API 保留原格式。 */
export function unwrapApiResponse<T>(value: T | ApiResponse<T>): T {
  return isApiResponse(value) ? value.data as T : value as T
}

/** 保留前端可判斷的業務碼、HTTP 狀態與原始原因。 */
export class ApiResponseError extends Error {
  readonly code: number
  readonly statusCode?: number
  readonly data: ApiResponse<unknown>

  constructor(response: ApiResponse<unknown>, statusCode?: number, cause?: unknown) {
    super(response.message, { cause })
    this.name = 'ApiResponseError'
    this.code = response.code
    this.statusCode = statusCode
    this.data = response
  }
}

/** ofetch 在 HTTP 4xx/5xx 會拋出 FetchError，其 data 就是後端錯誤 envelope。 */
export function normalizeApiError(error: unknown): unknown {
  if (error instanceof ApiResponseError) return error
  if (typeof error !== 'object' || error === null) return error
  const failure = error as { data?: unknown; statusCode?: number; status?: number }
  return isApiResponse(failure.data)
    ? new ApiResponseError(failure.data, failure.statusCode ?? failure.status, error)
    : error
}
