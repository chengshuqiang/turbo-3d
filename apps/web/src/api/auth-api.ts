import { API_PREFIX } from '@3d-studio/shared'
import type { AuthCredentials, AuthSessionResponse, CsrfTokenResponse } from '@3d-studio/shared'
import { httpClient } from '@/api/http'

const AUTH_PATH = `${API_PREFIX}/auth`

export async function fetchCsrfToken(): Promise<string> {
  const { data } = await httpClient.get<CsrfTokenResponse>(`${AUTH_PATH}/csrf`)
  return data.csrfToken
}

export async function fetchCurrentSession(): Promise<AuthSessionResponse> {
  const { data } = await httpClient.get<AuthSessionResponse>(`${AUTH_PATH}/me`)
  return data
}

export async function register(credentials: AuthCredentials): Promise<AuthSessionResponse> {
  const { data } = await httpClient.post<AuthSessionResponse>(`${AUTH_PATH}/register`, credentials)
  return data
}

export async function login(credentials: AuthCredentials): Promise<AuthSessionResponse> {
  const { data } = await httpClient.post<AuthSessionResponse>(`${AUTH_PATH}/login`, credentials)
  return data
}

export async function logout(): Promise<void> {
  await httpClient.post(`${AUTH_PATH}/logout`)
}
