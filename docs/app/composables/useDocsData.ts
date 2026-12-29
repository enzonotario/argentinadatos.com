export function notFoundError() {
  return createError({
    statusCode: 404,
    statusMessage: 'Page Not Found',
    message: 'Página no encontrada',
    fatal: true,
  })
}

export async function useDocsData<T>(url: string): Promise<T> {
  const requestFetch = useRequestFetch()
  const { data, error } = await useAsyncData<T>(
    url,
    () => requestFetch<T>(url, { retry: 0 }) as Promise<T>,
    {
      deep: false,
    },
  )
  if (error.value) {
    if (error.value.statusCode === 404) throw notFoundError()
    throw createError({ ...error.value, fatal: true })
  }
  if (!data.value) throw notFoundError()
  return data.value as T
}
