import { escribirRuta } from '@/utils/rutas.js'
import { PROVEEDORES_MCP } from '@/finanzas/mcp/proveedoresMcp.js'

export async function ejecutarProveedoresMcp() {
  escribirRuta('/finanzas/mcp', PROVEEDORES_MCP)
}

export default ejecutarProveedoresMcp
