import { describe, expect, it } from 'vitest'
import { parsearTasasYouHodler } from '@/finanzas/rendimientos/extraerYouHodler.js'

function htmlConPayload(tiers) {
  const payload = JSON.stringify({ tiers }).slice(1, -1)
  const mitad = Math.floor(payload.length / 2)

  return `<html><body>
<script>self.__next_f.push([1,${JSON.stringify(payload.slice(0, mitad))}])</script>
<script>self.__next_f.push([1,${JSON.stringify(payload.slice(mitad))}])</script>
</body></html>`
}

const tiers = [
  {
    key: 'vip',
    coins: [
      { coin: { symbol: 'USDT' }, ratePct: 12 },
      { coin: { symbol: 'BTC' }, ratePct: 7.000000000000001 },
    ],
  },
  {
    key: 'basic',
    coins: [
      { coin: '$43:props:children:1:props:tiers:0:coins:0:coin', ratePct: 10 },
      { coin: '$43:props:children:1:props:tiers:0:coins:1:coin', ratePct: 2 },
    ],
  },
]

describe('parsearTasasYouHodler', () => {
  it('lee las tasas del nivel Basic resolviendo referencias RSC', () => {
    expect(parsearTasasYouHodler(htmlConPayload(tiers))).toEqual({
      USDT: 10,
      BTC: 2,
    })
  })

  it('redondea tasas de otros niveles', () => {
    expect(parsearTasasYouHodler(htmlConPayload(tiers), 'vip')).toEqual({
      USDT: 12,
      BTC: 7,
    })
  })

  it('usa el texto visible como fallback', () => {
    const html =
      '<html><body><div>USDC 10 % p.a.</div><div>USDT 10 % p.a.</div><div>BTC 2 % p.a.</div></body></html>'

    expect(parsearTasasYouHodler(html)).toEqual({ USDC: 10, USDT: 10, BTC: 2 })
  })

  it('devuelve vacío si no encuentra tasas', () => {
    expect(parsearTasasYouHodler('<html><body>Hola</body></html>')).toEqual({})
  })
})
