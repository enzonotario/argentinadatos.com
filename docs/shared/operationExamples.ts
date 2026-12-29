export interface DashboardWidgetExample {
  path: string
  panel: string
  title: string
}

export const exampleChartNames = [
  'ChartDiputadosActasArbol',
  'ChartDiputadosActasPresentismo',
  'ChartDiputadosActasResultado',
  'ChartDiputadosActasVotos',
  'ChartPlazoFijoTasasPorPlazo',
  'ChartRemIpc',
  'ChartRems',
  'ChartSenadoActasArbol',
  'ChartSenadoActasPresentismo',
  'ChartSenadoActasResultado',
  'ChartSenadoActasVotos',
] as const

export type ExampleChartName = (typeof exampleChartNames)[number]

/** Extra Markdown shown inside an operation's examples section. */
export interface ExampleContent {
  markdown: string
  /** Position among the widgets and charts; defaults to the end. */
  index?: number
}

export type ExampleBlock =
  | { kind: 'widget'; widget: DashboardWidgetExample }
  | { kind: 'chart'; chart: ExampleChartName }
  | { kind: 'content'; markdown: string }

export const dashboardWidgets: Record<string, DashboardWidgetExample[]> = {
  'get-cotizaciones-dolares-casa-fecha': [
    {
      path: '/economia/tipo-de-cambio',
      panel: 'tipo-de-cambio',
      title: 'Tipo de cambio: dólar oficial, blue, MEP y CCL',
    },
  ],
  'get-cotizaciones-dolares-casa': [
    {
      path: '/economia/tipo-de-cambio',
      panel: 'tipo-de-cambio',
      title: 'Tipo de cambio: dólar oficial, blue, MEP y CCL',
    },
  ],
  'get-cotizaciones-dolares': [
    {
      path: '/economia/tipo-de-cambio',
      panel: 'tipo-de-cambio',
      title: 'Tipo de cambio: dólar oficial, blue, MEP y CCL',
    },
    {
      path: '/economia/tipo-de-cambio',
      panel: 'ultimas-cotizaciones',
      title: 'Últimas cotizaciones del dólar',
    },
  ],
  'get-cotizaciones': [
    {
      path: '/economia/tipo-de-cambio',
      panel: 'cotizaciones-otras-monedas',
      title: 'Cotizaciones de otras monedas',
    },
  ],
  'get-cotizaciones-moneda': [
    {
      path: '/economia/tipo-de-cambio',
      panel: 'cotizaciones-otras-monedas',
      title: 'Cotizaciones de otras monedas',
    },
  ],
  'get-diputados-diputados': [
    {
      path: '/gobierno/diputados',
      panel: 'composicion-por-bloque',
      title: 'Diputados: composición por bloque',
    },
    {
      path: '/gobierno/diputados',
      panel: 'matriz-provincia-bloque',
      title: 'Diputados: matriz provincia por bloque',
    },
  ],
  'get-eventos-presidenciales': [
    {
      path: '/gobierno',
      panel: 'eventos-presidenciales',
      title: 'Eventos presidenciales',
    },
  ],
  'get-feriados-bancarios': [
    {
      path: '/sociedad/feriados',
      panel: 'feriados-bancarios',
      title: 'Feriados bancarios',
    },
  ],
  'get-feriados': [
    {
      path: '/sociedad/feriados',
      panel: 'feriados-anio',
      title: 'Feriados del año',
    },
  ],
  'get-finanzas-brokers-comisiones': [
    {
      path: '/economia/mercado',
      panel: 'brokers-comisiones',
      title: 'Comisiones de brokers',
    },
  ],
  'get-finanzas-cauciones-ars': [
    { path: '/economia/ahorro', panel: 'cauciones', title: 'Cauciones' },
  ],
  'get-finanzas-cauciones-usd': [
    { path: '/economia/ahorro', panel: 'cauciones', title: 'Cauciones' },
  ],
  'get-finanzas-cobros-comisiones': [
    {
      path: '/economia/mercado',
      panel: 'cobros-comisiones',
      title: 'Comisiones de cobro',
    },
  ],
  'get-finanzas-creditos-hipotecarios-uva': [
    {
      path: '/economia/ahorro',
      panel: 'creditos-hipotecarios-uva',
      title: 'Créditos hipotecarios UVA',
    },
  ],
  'get-finanzas-creditos-prestamos-personales-bcra': [
    {
      path: '/economia/creditos',
      panel: 'prestamos-personales-bcra',
      title: 'Préstamos personales (catálogo)',
    },
  ],
  'get-finanzas-creditos-prestamos-personales': [
    {
      path: '/economia/creditos',
      panel: 'prestamos-personales',
      title: 'Préstamos personales',
    },
  ],
  'get-finanzas-criptopesos': [
    { path: '/economia/ahorro', panel: 'criptopesos', title: 'Criptopesos' },
  ],
  'get-finanzas-cuentas-remuneradas-usd': [
    {
      path: '/economia/ahorro',
      panel: 'cuentas-remuneradas-usd',
      title: 'Cuentas remuneradas en dólares',
    },
  ],
  'get-finanzas-fal': [
    {
      path: '/economia/mercado',
      panel: 'fal',
      title: 'Fondos de asistencia laboral',
    },
  ],
  'get-finanzas-fci-comparatasas': [
    {
      path: '/economia/fci',
      panel: 'fci-comparatasas',
      title: 'Comparación de tasas de FCI',
    },
  ],
  'get-finanzas-fci-fondos': [
    {
      path: '/economia/fci',
      panel: 'fci-fondos',
      title: 'Fondos comunes de inversión',
    },
  ],
  'get-finanzas-fci-fondos-nombre-historico': [
    {
      path: '/economia/fci',
      panel: 'fci-fondo-historico',
      title: 'Histórico de un fondo',
    },
  ],
  'get-finanzas-fci-mercado-dinero-fecha': [
    {
      path: '/economia/fci',
      panel: 'fci-categoria',
      title: 'FCI por categoría',
    },
  ],
  'get-finanzas-fci-mercado-historico': [
    {
      path: '/economia/fci',
      panel: 'fci-mercado-historico',
      title: 'Patrimonio histórico de FCI',
    },
  ],
  'get-finanzas-fci-otros-fecha': [
    {
      path: '/economia/fci',
      panel: 'fci-categoria',
      title: 'FCI por categoría',
    },
  ],
  'get-finanzas-fci-renta-fija-fecha': [
    {
      path: '/economia/fci',
      panel: 'fci-categoria',
      title: 'FCI por categoría',
    },
  ],
  'get-finanzas-fci-renta-mixta-fecha': [
    {
      path: '/economia/fci',
      panel: 'fci-categoria',
      title: 'FCI por categoría',
    },
  ],
  'get-finanzas-fci-renta-variable-fecha': [
    {
      path: '/economia/fci',
      panel: 'fci-categoria',
      title: 'FCI por categoría',
    },
  ],
  'get-finanzas-fci-retorno-total-fecha': [
    {
      path: '/economia/fci',
      panel: 'fci-categoria',
      title: 'FCI por categoría',
    },
  ],
  'get-finanzas-indices-inflacion': [
    {
      path: '/economia/inflacion',
      panel: 'inflacion',
      title: 'Inflación mensual e interanual',
    },
  ],
  'get-finanzas-indices-inflacion-interanual': [
    {
      path: '/economia/inflacion',
      panel: 'inflacion',
      title: 'Inflación mensual e interanual',
    },
  ],
  'get-finanzas-indices-riesgo-pais-actual': [
    {
      path: '/economia/riesgo-pais',
      panel: 'actual-intradia',
      title: 'Riesgo país actual',
    },
  ],
  'get-finanzas-indices-riesgo-pais': [
    {
      path: '/economia/riesgo-pais',
      panel: 'riesgo-pais',
      title: 'Riesgo país',
    },
  ],
  'get-finanzas-indices-riesgo-pais-ultimo': [
    {
      path: '/economia/riesgo-pais',
      panel: 'riesgo-pais-ultimo',
      title: 'Último riesgo país',
    },
  ],
  'get-finanzas-indices-uva': [
    {
      path: '/economia/monetario',
      panel: 'cer-y-uva',
      title: 'Evolución del CER y la UVA',
    },
  ],
  'get-finanzas-mcp': [
    { path: '/economia/mercado', panel: 'mcp', title: 'Proveedores MCP' },
  ],
  'get-finanzas-rem-anio-mes': [
    {
      path: '/economia/rem',
      panel: 'rem-dashboard',
      title: 'Dashboard del Relevamiento de Expectativas de Mercado',
    },
  ],
  'get-finanzas-rem': [
    {
      path: '/economia/rem',
      panel: 'rem-inflacion-expectativas',
      title: 'Expectativas de inflación del REM',
    },
  ],
  'get-finanzas-rem-ultimo': [
    {
      path: '/economia/rem',
      panel: 'rem-dashboard',
      title: 'Dashboard del Relevamiento de Expectativas de Mercado',
    },
  ],
  'get-finanzas-remesas': [
    {
      path: '/economia/ahorro',
      panel: 'remesas',
      title: 'Remesas y cuentas del exterior',
    },
  ],
  'get-finanzas-rendimientos-entidad': [
    {
      path: '/economia/ahorro',
      panel: 'rendimientos-por-entidad',
      title: 'Rendimientos por entidad',
    },
  ],
  'get-finanzas-rendimientos': [
    {
      path: '/economia/ahorro',
      panel: 'billeteras-cripto-apy',
      title: 'Rendimientos de billeteras cripto',
    },
  ],
  'get-finanzas-tasas-depositos-30-dias': [
    {
      path: '/economia/monetario',
      panel: 'tasas',
      title: 'Tasas BADLAR, TAMAR y depósitos a 30 días',
    },
  ],
  'get-finanzas-tasas-plazo-fijo': [
    {
      path: '/economia/ahorro',
      panel: 'plazo-fijo-por-banco',
      title: 'Tasas de plazo fijo por banco',
    },
  ],
  'get-finanzas-tasas-plazo-fijo-precancelable': [
    {
      path: '/economia/ahorro',
      panel: 'plazo-fijo-precancelable',
      title: 'Plazo fijo precancelable',
    },
  ],
  'get-finanzas-tasas-plazo-fijo-usd': [
    {
      path: '/economia/ahorro',
      panel: 'plazo-fijo-usd',
      title: 'Plazo fijo en dólares',
    },
  ],
  'get-finanzas-tasas-plazo-fijo-uva-pago-periodico': [
    {
      path: '/economia/ahorro',
      panel: 'plazo-fijo-uva-pago-periodico',
      title: 'Plazo fijo UVA con pago periódico',
    },
  ],
  'get-politica-indices-confianza-gobierno': [
    {
      path: '/gobierno/presidencia',
      panel: 'confianza-gobierno',
      title: 'Índice de confianza en el gobierno',
    },
  ],
  'get-politica-indices-confianza-gobierno-ultimo': [
    {
      path: '/gobierno/presidencia',
      panel: 'confianza-gobierno-ultimo',
      title: 'Último índice de confianza en el gobierno',
    },
  ],
  'get-presidentes': [
    {
      path: '/gobierno/presidencia',
      panel: 'presidentes-mandatos',
      title: 'Mandatos presidenciales',
    },
  ],
  'get-senado-senadores': [
    {
      path: '/gobierno/senadores',
      panel: 'bancas-por-bloque',
      title: 'Senadores: bancas por bloque',
    },
    {
      path: '/gobierno/senadores',
      panel: 'matriz-provincia-bloque',
      title: 'Senadores: matriz provincia por bloque',
    },
  ],
}

export const operationCharts: Record<string, ExampleChartName[]> = {
  'get-diputados-actas-año': [
    'ChartDiputadosActasVotos',
    'ChartDiputadosActasResultado',
    'ChartDiputadosActasArbol',
    'ChartDiputadosActasPresentismo',
  ],
  'get-finanzas-rem': ['ChartRems'],
  'get-finanzas-tasas-plazo-fijo': ['ChartPlazoFijoTasasPorPlazo'],
  'get-senado-actas-año': [
    'ChartSenadoActasVotos',
    'ChartSenadoActasResultado',
    'ChartSenadoActasArbol',
    'ChartSenadoActasPresentismo',
  ],
}

export const operationExampleContent: Record<string, ExampleContent[]> = {}

export function listExampleOperationIds(): string[] {
  return [
    ...new Set([
      ...Object.keys(dashboardWidgets),
      ...Object.keys(operationCharts),
      ...Object.keys(operationExampleContent),
    ]),
  ]
}

export function findUndocumentedExamples(
  documented: readonly string[],
  exampleIds: readonly string[] = listExampleOperationIds(),
): string[] {
  const known = new Set(documented)
  return exampleIds.filter(id => !known.has(id))
}

function own<T>(record: Record<string, T[]>, id: string): T[] {
  return Object.hasOwn(record, id) ? record[id]! : []
}

export function getExampleBlocks(operationId: string): ExampleBlock[] {
  const blocks: ExampleBlock[] = [
    ...own(dashboardWidgets, operationId).map(widget => ({
      kind: 'widget' as const,
      widget,
    })),
    ...own(operationCharts, operationId).map(chart => ({
      kind: 'chart' as const,
      chart,
    })),
  ]
  for (const { markdown, index } of own(operationExampleContent, operationId)) {
    blocks.splice(index ?? blocks.length, 0, { kind: 'content', markdown })
  }
  return blocks
}
