// Same-origin requests only. The browser and existing backend auth gate
// continue to handle authentication; no Home Assistant secret in Vue.
export async function apiRequest(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  if (!path.startsWith('/') || path.startsWith('//'))
    throw new Error('Ungültiger API-Pfad')
  const response = await fetch('/api/v1' + path, {
    cache: 'no-store',
    ...options,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response
}
export async function apiJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return (await (await apiRequest(path, options)).json()) as T
}
