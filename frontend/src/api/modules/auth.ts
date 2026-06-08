import type { ApiCurrentUser, ApiLoginResponse } from '../../types'
import { clearAuthToken, getAuthToken, request, setAuthToken } from '../http'

export const authApi = {
  setAuthToken,
  clearAuthToken,
  getAuthToken,
  login(payload: { email: string; password: string }) {
    return request<ApiLoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getMe() {
    return request<ApiCurrentUser>('/auth/me')
  },
}
