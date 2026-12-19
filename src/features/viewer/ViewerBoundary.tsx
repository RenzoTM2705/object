import { Component, type ReactNode } from 'react'

interface Props {
  readonly fallback: ReactNode
  readonly children: ReactNode
}

/** Si WebGL o la carga del modelo fallan, muestra la alternativa estática. */
export class ViewerBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('[OBJECT] Visor 3D no disponible:', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
