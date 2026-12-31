import { logGrupo, logError, logMensaje } from '@/log.js'
import axios from 'axios'

const MORPHO_API_URL = 'https://api.morpho.org'
const MERKL_API_URL = 'https://api.merkl.xyz/v4/opportunities'
const TIMEOUT = 20000

export const MORPHO_VAULTS = [
  {
    address: '0xb5ce3CA2C774b72955C25875022FdD91f7a7B938',
    chainId: 1,
    token: 'wARS',
    entidad: 'KPK_ETHEREUM',
    appUrl:
      'https://app.morpho.org/ethereum/vault/0xb5ce3CA2C774b72955C25875022FdD91f7a7B938/kpk-wars-yield',
  },
  {
    address: '0xF0943081f646f21cF5BFBa8e0F670C4248ab0ba5',
    chainId: 5042,
    token: 'wARS',
    entidad: 'KPK_ARC',
    appUrl:
      'https://app.morpho.org/arc/vault/0xF0943081f646f21cF5BFBa8e0F670C4248ab0ba5/kpk-wars-yield',
  },
  {
    address: '0x9Dd3F844747AB78d616BF76DB92756E17A064aDD',
    chainId: 42161,
    token: 'ARGt',
    entidad: 'ARGT_PRIME',
    appUrl:
      'https://app.morpho.org/arbitrum/vault/0x9Dd3F844747AB78d616BF76DB92756E17A064aDD/argt-prime',
  },
]

function normalizarNetApy(raw) {
  if (raw === undefined || raw === null) return null
  let value = Number(raw)
  if (!Number.isFinite(value) || value < 0) return null
  // Defensa: si viniera en porcentaje (p. ej. 24.5) lo pasamos a fracción.
  if (value > 1) value = value / 100
  return Number(value.toFixed(4))
}

async function fetchMorphoApy(address, chainId) {
  const { data } = await axios.get(
    `${MORPHO_API_URL}/v1/vaults-v2/${chainId}:${address}/apy-averages`,
    { params: { lookback: 'one_hour' }, timeout: TIMEOUT },
  )
  const apy = data?.data?.apy
  if (typeof apy !== 'number') {
    throw new TypeError(
      `Morpho apy inválido para ${address} chainId=${chainId}: ${apy}`,
    )
  }
  return apy
}

// La API REST de Morpho no incluye las recompensas de Merkl, que son casi todo
// el rendimiento de estos vaults. Si Merkl falla se lanza el error, para no
// publicar solo el rendimiento base.
async function fetchMerklApr(address, chainId) {
  const { data } = await axios.get(MERKL_API_URL, {
    params: { identifier: address, chainId },
    timeout: TIMEOUT,
  })
  if (!Array.isArray(data)) {
    throw new TypeError(
      `Respuesta de Merkl inválida para ${address} chainId=${chainId}`,
    )
  }
  return data
    .filter(oportunidad => oportunidad.status === 'LIVE')
    .reduce((total, oportunidad) => total + oportunidad.apr / 100, 0)
}

export async function fetchMorphoVaultNetApy(address, chainId) {
  const [apy, recompensas] = await Promise.all([
    fetchMorphoApy(address, chainId),
    fetchMerklApr(address, chainId),
  ])

  const tna = normalizarNetApy(apy + recompensas)
  if (tna == null) {
    throw new Error(
      `Morpho netApy inválido para ${address} chainId=${chainId}: ${apy} + ${recompensas}`,
    )
  }

  return { tna }
}

export async function extraerMorpho() {
  const log = logGrupo({
    fuente: 'extraerMorpho',
    tipo: 'criptopesos',
  })

  const resultados = await Promise.all(
    MORPHO_VAULTS.map(async vault => {
      try {
        const { tna } = await fetchMorphoVaultNetApy(
          vault.address,
          vault.chainId,
        )
        logMensaje(log, `OK ${vault.entidad}`, {
          tna,
          chainId: vault.chainId,
        })
        return {
          token: vault.token,
          entidad: vault.entidad,
          tna,
        }
      } catch (error) {
        logError(log, error)
        return null
      }
    }),
  )

  return resultados.filter(Boolean)
}
