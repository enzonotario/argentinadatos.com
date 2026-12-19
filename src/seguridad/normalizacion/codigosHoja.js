export function padreDeCodigo(codigo) {
  const texto = String(codigo)
  const sep = texto.indexOf('_')
  return sep === -1 ? null : texto.slice(0, sep)
}

export function codigosHoja(codigos) {
  const lista = [...codigos]
  const padresConHijos = new Set()

  for (const codigo of lista) {
    const padre = padreDeCodigo(codigo)
    if (padre) padresConHijos.add(padre)
  }

  return new Set(lista.filter(codigo => !padresConHijos.has(String(codigo))))
}

export function esHoja(codigo, hojas) {
  return hojas.has(String(codigo))
}
