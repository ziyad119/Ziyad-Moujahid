import { Component, type ReactNode } from 'react'

type State = { error: boolean }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: false }
  static getDerivedStateFromError(): State {
    return { error: true }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="container-x grid min-h-[70vh] place-items-center text-center">
        <div>
          <p className="eyebrow">Algo ha fallado</p>
          <h1 className="display mt-4 text-5xl">Se nos ha quemado la tostada.</h1>
          <p className="mt-4 text-sand/70">Recarga la página o vuelve más tarde.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-8 rounded-full bg-saffron px-6 py-3 font-medium text-ink">
            Recargar
          </button>
        </div>
      </div>
    )
  }
}
