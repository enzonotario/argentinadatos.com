import { logGrupo, logError, logMensaje } from '@/log.js'
import axios from 'axios'

export const MORPHO_GRAPHQL_URL = 'https://api.morpho.org/graphql'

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

const VAULT_QUERY = `
query($address: String!, $chainId: Int!) {
  vaultV2ByAddress(address: $address, chainId: $chainId) {
    name
    symbol
    netApy
    netApyExcludingRewards
    avgNetApy
  }
}
`

function normalizarNetApy(raw) {
  if (raw === undefined || raw === null) return null
  let value = Number(raw)
  if (!Number.isFinite(value) || value < 0) return null
  // Defensa: si viniera en porcentaje (p. ej. 24.5) lo pasamos a fracción.
  if (value > 1) value = value / 100
  return Number(value.toFixed(4))
}

export async function fetchMorphoVaultNetApy(address, chainId) {
  const respuesta = await axios.post(
    MORPHO_GRAPHQL_URL,
    {
      query: VAULT_QUERY,
      variables: { address, chainId },
    },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: 20000,
    },
  )

  const vault = respuesta?.data?.data?.vaultV2ByAddress
  if (!vault) {
    throw new Error(
      `Morpho vaultV2ByAddress vacío para ${address} chainId=${chainId}`,
    )
  }

  const tna = normalizarNetApy(vault.netApy)
  if (tna == null) {
    throw new Error(
      `Morpho netApy inválido para ${address} chainId=${chainId}: ${vault.netApy}`,
    )
  }

  return { tna, name: vault.name, symbol: vault.symbol }
}

export async function extraerMorpho() {
  const log = logGrupo({
    fuente: 'extraerMorpho',
    tipo: 'criptopesos',
  })

  const resultados = await Promise.all(
    MORPHO_VAULTS.map(async vault => {
      try {
        const { tna, name } = await fetchMorphoVaultNetApy(
          vault.address,
          vault.chainId,
        )
        logMensaje(log, `OK ${vault.entidad}`, {
          name,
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
