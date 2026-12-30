import { defineNuxtPlugin, useRuntimeConfig } from '#app'
import { createBlockchainGateway } from '../services/gateway/createBlockchainGateway'
import type { ApiRequest } from '../services/gateway/ApiGateway'
import { normalizeApiError, unwrapApiResponse } from '../services/gateway/apiResponse'
import type { ApiResponse } from '../services/gateway/apiResponse'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const apiGateway = createBlockchainGateway(async <T>(request: ApiRequest) => {
    try {
      const response = await $fetch<T | ApiResponse<T>>(request.path, {
        // 註冊走本站 server，不受示範鏈 API 的 baseURL 設定影響。
        baseURL: request.path.startsWith('/registration/') || request.path.startsWith('/admin/') ? '/api' : config.public.apiBase,
        method: request.method,
        query: request.query,
        body: request.body,
        headers: request.headers,
        // 寫入請求不自動重試，避免重複送出轉帳。
        retry: 0,
      })
      // 註冊畫面需要業務碼判斷 Success / Error，保留完整回應。
      return request.path === '/registration/accounts' || request.path.startsWith('/admin/') ? response as T : unwrapApiResponse<T>(response)
    } catch (error) {
      throw normalizeApiError(error)
    }
  })

  return { provide: { apiGateway } }
})
