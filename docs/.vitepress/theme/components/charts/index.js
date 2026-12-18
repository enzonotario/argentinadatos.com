import { defineAsyncComponent } from 'vue'

export default {
  ChartFeriados: defineAsyncComponent(() => import('./ChartFeriados.vue')),
  ChartProximoFeriado: defineAsyncComponent(
    () => import('./ChartProximoFeriado.vue'),
  ),
  ChartEventosPresidenciales: defineAsyncComponent(
    () => import('./ChartEventosPresidenciales.vue'),
  ),
  ChartIndicesConfianzaGobierno: defineAsyncComponent(
    () => import('./ChartIndicesConfianzaGobierno.vue'),
  ),
  ChartPlazoFijoTasasPorPlazo: defineAsyncComponent(
    () => import('./ChartPlazoFijoTasasPorPlazo.vue'),
  ),
  ChartPlazoFijoUvaPagoPeriodico: defineAsyncComponent(
    () => import('./ChartPlazoFijoUvaPagoPeriodico.vue'),
  ),
  ChartFeriadosCalendario: defineAsyncComponent(
    () => import('./ChartFeriadosCalendario.vue'),
  ),
  ChartSenadoActasVotos: defineAsyncComponent(
    () => import('./ChartSenadoActasVotos.vue'),
  ),
  ChartSenadoActasResultado: defineAsyncComponent(
    () => import('./ChartSenadoActasResultado.vue'),
  ),
  ChartSenadoActasArbol: defineAsyncComponent(
    () => import('./ChartSenadoActasArbol.vue'),
  ),
  ChartSenadoActasPresentismo: defineAsyncComponent(
    () => import('./ChartSenadoActasPresentismo.vue'),
  ),
  ChartDiputadosActasVotos: defineAsyncComponent(
    () => import('./ChartDiputadosActasVotos.vue'),
  ),
  ChartDiputadosActasResultado: defineAsyncComponent(
    () => import('./ChartDiputadosActasResultado.vue'),
  ),
  ChartDiputadosActasArbol: defineAsyncComponent(
    () => import('./ChartDiputadosActasArbol.vue'),
  ),
  ChartDiputadosActasPresentismo: defineAsyncComponent(
    () => import('./ChartDiputadosActasPresentismo.vue'),
  ),
  ChartPresidentes: defineAsyncComponent(
    () => import('./ChartPresidentes.vue'),
  ),
  ChartRems: defineAsyncComponent(() => import('./ChartRems.vue')),
  ChartRemIpc: defineAsyncComponent(() => import('./ChartRemIpc.vue')),
  ChartRemDashboard: defineAsyncComponent(
    () => import('./ChartRemDashboard.vue'),
  ),
  ChartRemInflacionExpectativas: defineAsyncComponent(
    () => import('./ChartRemInflacionExpectativas.vue'),
  ),

  FeriadosSection: defineAsyncComponent(() => import('./FeriadosSection.vue')),
  FeriadosBancariosSection: defineAsyncComponent(() => import('./FeriadosBancariosSection.vue')),
}
