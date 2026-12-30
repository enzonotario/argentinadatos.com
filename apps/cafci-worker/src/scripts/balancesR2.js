import { descargarBalances, subirBalances } from '../r2/balancesR2.js'

const acciones = { descargar: descargarBalances, subir: subirBalances }
const accion = acciones[process.argv[2]]

if (!accion) throw new Error('Uso: balancesR2.js descargar|subir')

await accion()
