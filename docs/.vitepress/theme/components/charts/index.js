import { defineAsyncComponent } from 'vue'

export default {
  ChartPlazoFijoTasasPorPlazo: defineAsyncComponent(
    () => import('./ChartPlazoFijoTasasPorPlazo.vue'),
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
  ChartRems: defineAsyncComponent(() => import('./ChartRems.vue')),
  ChartRemIpc: defineAsyncComponent(() => import('./ChartRemIpc.vue')),
}
