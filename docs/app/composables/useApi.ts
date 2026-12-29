const API_BASE_URL = 'https://api.argentinadatos.com'

export function useApi() {
  function get<T = any>(url: string): Promise<T> {
    return fetch(`${API_BASE_URL}/v1${url}`).then(res => res.json())
  }

  return { get }
}
