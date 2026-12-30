import axios from 'axios'
import * as XLSX from 'xlsx'

export const SITIO_CNV = 'https://www.cnv.gov.ar/SitioWeb'
export const FICHA_CNV = 'https://aif2.cnv.gov.ar/presentations/publicview'

const REINTENTOS = 3

const esperar = ms => new Promise(resolve => setTimeout(resolve, ms))

async function obtener(url, opciones = {}) {
  for (let intento = 1; ; intento++) {
    try {
      const { data } = await axios.get(url, {
        timeout: 30000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
        },
        ...opciones,
      })
      return data
    } catch (error) {
      const estado = error.response?.status
      const definitivo = estado >= 400 && estado < 500 && estado !== 429
      if (definitivo || intento >= REINTENTOS) throw error
      const indicada = Number(error.response?.headers?.['retry-after']) || 0
      await esperar(Math.min(indicada || 2 ** intento, 90) * 1000)
    }
  }
}

export function parsearRegimenes(contenido) {
  const hoja = Object.values(XLSX.read(contenido).Sheets)[0]
  // La CNV declara un rango de hoja incorrecto: se recalcula con las celdas.
  const filas = Object.keys(hoja)
    .filter(celda => !celda.startsWith('!'))
    .map(celda => Number(celda.replace(/\D/g, '')))
  hoja['!ref'] = `A1:D${filas.reduce((a, b) => Math.max(a, b), 1)}`

  return XLSX.utils
    .sheet_to_json(hoja, { header: 1 })
    .filter(fila => /^\d{11}$/.test(String(fila[0] ?? '').trim()))
    .map(fila => ({
      cuit: String(fila[0]).trim(),
      nombre: String(fila[1] ?? '').trim(),
      categoria: String(fila[2] ?? '').trim() || null,
      estado: String(fila[3] ?? '').trim() || null,
    }))
}

export const clienteCnv = {
  /** El autocompletado sin término devuelve todas las empresas. */
  async empresas() {
    const datos = await obtener(`${SITIO_CNV}/Empresas/AutoComplete?term=`)
    if (!Array.isArray(datos)) {
      throw new Error('La CNV no devolvió el listado de empresas')
    }
    return datos
      .map(empresa => ({
        cuit: String(empresa.cuit).trim(),
        nombre: String(empresa.descripcion).replace(/\s+/g, ' ').trim(),
      }))
      .filter(empresa => /^\d{11}$/.test(empresa.cuit))
  },

  async regimenes() {
    return parsearRegimenes(
      await obtener(
        `${SITIO_CNV}/Reportes/ListadoSociedadesEmisorasPorRegimen`,
        { responseType: 'arraybuffer' },
      ),
    )
  },

  paginaEmpresa(cuit, desde) {
    const [anio, mes, dia] = desde.split('-')
    return obtener(
      `${SITIO_CNV}/Empresas/Empresa/${cuit}?fdesde=${dia}/${mes}/${anio}`,
    )
  },

  ficha(guid) {
    return obtener(`${FICHA_CNV}/${guid}`)
  },
}
