import seguridadComando from '@/seguridad/seguridad.comando.js'

export async function cronSeguridad() {
  try {
    await seguridadComando()
  } catch (error) {
    console.error('Error al extraer delitos SNIC', error)
  }
}
