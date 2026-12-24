import { Component, type ReactNode } from 'react';
import { update } from '../progress/store';

interface Props { children: ReactNode; resetKey: string }
interface State { error: Error | null; key: string }

/**
 * Si una pantalla falla, se muestra un aviso con salida en lugar de dejar la página en blanco.
 * Tu progreso no se toca; solo se ofrece descartar la partida a medias si el fallo vino de ella.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error) { return { error }; }
  static getDerivedStateFromProps(p: Props, s: State): Partial<State> | null {
    return p.resetKey !== s.key ? { error: null, key: p.resetKey } : null;
  }
  componentDidCatch(error: Error) { console.error('[pantalla]', error); }

  render() {
    if (!this.state.error) return this.props.children;
    const inGame = this.props.resetKey.startsWith('/jugar');
    return (
      <div className="card" role="alert" style={{ maxWidth: 560 }}>
        <h2>Algo falló en esta pantalla</h2>
        <p className="muted">Tu progreso está a salvo. Puedes reintentar o volver al inicio.</p>
        <p className="faint small">Detalle técnico: {String(this.state.error.message).slice(0, 160)}</p>
        <div className="row">
          <button className="btn primary" onClick={() => this.setState({ error: null })}>Reintentar</button>
          {inGame && <button className="btn" onClick={() => { update((d) => { d.current = null; }); this.setState({ error: null }); }}>Descartar la partida a medias</button>}
          <a className="btn ghost" href="#/">Ir al inicio</a>
        </div>
      </div>
    );
  }
}
