import { useEffect, useRef, useState, type ReactNode } from 'react';
import Board from '../board/Board';
import { useProgress, update, exportProgress, importProgress, resetProgress, type Settings, type Accent, type BoardTheme } from '../progress/store';
import { aiAvailable } from '../tutor/llm';
import { engineKind, engineLabel, onEngineChange } from '../engine';
import { useSync } from '../progress/sync';
import { saveFile, copyText, prepareDownloads } from '../ui/files';
import { sfx, buzz } from '../ui/feedback';
import { getSpeaker } from '../tutor/voice';
import { STYLE_INFO, cleanName, type Style } from '../tutor/companion';
import { TIME_CONTROLS } from '../chess/clock';
import { LEVELS } from '../engine';

function Row({ label, help, children }: { label: string; help?: ReactNode; children: ReactNode }) {
  return (
    <div className="set-row">
      <div className="set-label"><strong className="small">{label}</strong>{help && <div className="faint small">{help}</div>}</div>
      <div className="set-ctrl">{children}</div>
    </div>
  );
}

function Toggle<T extends string | boolean | number>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label?: string }) {
  return <div className="toggle" role="group" aria-label={label}>{options.map(([v, l]) => <button key={String(v)} className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
}

const ACCENTS: [Accent, string, string][] = [
  ['rojo', 'Rojo de torneo', '#c8102e'], ['azul', 'Cobalto', '#2f5bea'], ['verde', 'Verde', '#16865a'], ['turquesa', 'Petróleo', '#0e7c86'],
  ['violeta', 'Violeta', '#6d4ad8'], ['rosa', 'Frambuesa', '#c2336d'], ['ambar', 'Ámbar', '#b86e0b'],
];
const BOARDS: [BoardTheme, string, string, string][] = [
  ['madera', 'Madera', '#eedbbd', '#b4855c'], ['grafito', 'Grafito', '#e3dccf', '#7d8797'], ['bosque', 'Bosque', '#eeeed2', '#769656'], ['arena', 'Arena', '#f0d9b5', '#b58863'],
  ['oceano', 'Océano', '#dee3e6', '#6f8fae'], ['marmol', 'Mármol', '#ecebe7', '#a6a39c'], ['nogal', 'Nogal', '#e8cfa6', '#8a5a3b'],
  ['lavanda', 'Lavanda', '#ebe6f3', '#9584bf'], ['contraste', 'Alto contraste', '#ffffff', '#3d4350'],
];
const SECTIONS = [['apariencia', 'Apariencia'], ['tablero', 'Tablero'], ['sonido', 'Sonido'], ['partidas', 'Partidas'], ['aprendizaje', 'Aprendizaje'], ['asistente', 'Asistente'], ['datos', 'Tus datos']] as const;

export default function SettingsPage() {
  const p = useProgress();
  const s = p.settings;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => update((d) => { d.settings[k] = v; });
  const [ai, setAi] = useState<boolean | null>(null);
  const [eng, setEng] = useState(engineKind());
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState<string | null>(null);
  const [sureReset, setSureReset] = useState(false);
  const [vegaName, setVegaName] = useState(s.vegaName);
  const fileRef = useRef<HTMLInputElement>(null);
  const sync = useSync();
  const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
  useEffect(() => { aiAvailable().then(setAi); prepareDownloads(); return onEngineChange(setEng) as () => void; }, []);
  const name = cleanName(s.vegaName);

  async function testVoice() {
    const sp = await getSpeaker(() => s.voiceName, () => s.voiceRate);
    if (!sp) { setMsg('No hay voz disponible en este navegador; la asistente te escribirá.'); return; }
    sp.speak(`Hola, soy ${name}. Así sueno cuando te acompaño en la partida.`).catch(() => {});
  }

  const filename = `chess-mastery-progreso-${new Date().toISOString().slice(0, 10)}.json`;
  const syncText: Record<string, string> = {
    local: 'Solo en este dispositivo', off: 'Desactivada', conectando: 'Conectando…', ok: 'Sincronizado', guardando: 'Guardando…', 'sin-conexion': 'Sin conexión por ahora', error: 'Con problemas',
  };

  return (
    <div className="settings">
      <div className="page-head"><h1>Configuración</h1><p>Todo se aplica al instante. {sync.status === 'ok' || sync.status === 'guardando' ? 'Tus ajustes y tu progreso se sincronizan con tus otros dispositivos.' : ''}</p></div>
      <nav className="set-nav" aria-label="Secciones">
        {SECTIONS.map(([id, l]) => <button key={id} className="chip" onClick={() => document.getElementById(`set-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{l}</button>)}
      </nav>
      <div className="grid cols-2 settings-grid">
        <div className="stack">
          <section className="card" id="set-apariencia">
            <h3>Apariencia</h3>
            <Row label="Tu nombre" help="Solo se usa para saludarte."><input type="text" value={s.name} maxLength={30} onChange={(e) => set('name', e.target.value)} placeholder="Opcional" /></Row>
            <Row label="Tema" help="«Automático» usa el mismo tema que claude.ai o tu dispositivo."><Toggle value={s.theme} options={[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']]} onChange={(v) => set('theme', v)} /></Row>
            <Row label="Color de acento">
              <div className="swatches" role="group" aria-label="Color de acento">
                {ACCENTS.map(([id, l, c]) => <button key={id} className={`swatch ${s.accent === id ? 'on' : ''}`} style={{ background: c }} title={l} aria-label={l} aria-pressed={s.accent === id} onClick={() => set('accent', id)} />)}
              </div>
            </Row>
            <Row label="Tamaño del texto"><Toggle value={s.textSize} options={[['normal', 'Normal'], ['grande', 'Grande'], ['muy-grande', 'Muy grande']]} onChange={(v) => set('textSize', v)} /></Row>
            <Row label="Animaciones"><Toggle value={s.animations} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('animations', v)} /></Row>
            <Row label="Paleta de ayudas" help="La paleta para daltonismo usa azul/naranja y símbolos en lugar de rojo/verde."><Toggle value={s.palette} options={[['normal', 'Normal'], ['daltonico', 'Daltonismo']]} onChange={(v) => set('palette', v)} /></Row>
          </section>

          <section className="card" id="set-tablero">
            <h3>Tablero y jugadas</h3>
            <Row label="Colores del tablero">
              <div className="swatches" role="group" aria-label="Colores del tablero">
                {BOARDS.map(([id, l, a, b]) => (
                  <button key={id} className={`swatch board-sw ${s.boardTheme === id ? 'on' : ''}`} title={l} aria-label={l} aria-pressed={s.boardTheme === id} onClick={() => set('boardTheme', id)}
                    style={{ background: `conic-gradient(${b} 0 25%, ${a} 0 50%, ${b} 0 75%, ${a} 0)` }} />
                ))}
              </div>
            </Row>
            <Row label="Coordenadas"><Toggle value={s.showCoords} options={[[true, 'Mostrar'], [false, 'Ocultar']]} onChange={(v) => set('showCoords', v)} /></Row>
            <Row label="Marcar jugadas posibles" help="Puntos en las casillas a las que puede ir la pieza que tocas."><Toggle value={s.showLegal} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('showLegal', v)} /></Row>
            <Row label="Resaltar la última jugada"><Toggle value={s.highlightLast} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('highlightLast', v)} /></Row>
            <Row label="Confirmar antes de jugar" help="Evita jugadas por un toque accidental. «En pantallas táctiles» lo activa solo en el celular o la tableta.">
              <Toggle value={s.confirmMove} options={[['nunca', 'Nunca'], ['celular', 'En pantallas táctiles'], ['siempre', 'Siempre']]} onChange={(v) => set('confirmMove', v)} />
            </Row>
            <Row label="Coronar dama automáticamente" help="Si no, eliges la pieza cada vez."><Toggle value={s.autoQueen} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('autoQueen', v)} /></Row>
            <Row label="Notación" help="Española: R D T A C · Inglesa: K Q R B N · Figurines: ♔ ♕ ♖ ♗ ♘"><Toggle value={s.notation} options={[['es', 'Española'], ['en', 'Inglesa'], ['figurine', 'Figurines']]} onChange={(v) => set('notation', v)} /></Row>
            <div className="set-preview"><Board fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" lastMove={{ from: 'f1', to: 'c4' }} marks={[{ square: 'f7', kind: 'hanging' }, { square: 'e5', kind: 'attack' }, { square: 'c6', kind: 'defend' }]} arrows={[{ from: 'c4', to: 'f7', kind: 'threat' }]} /></div>
          </section>

          <section className="card" id="set-sonido">
            <h3>Sonido y vibración</h3>
            <Row label="Sonidos" help="Al mover, capturar, dar jaque y cuando se acaba el tiempo.">
              <div className="row" style={{ gap: 6 }}>
                <Toggle value={s.sound} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('sound', v)} />
                <button className="btn sm" disabled={!s.sound} onClick={() => { sfx('move'); setTimeout(() => sfx('capture'), 350); setTimeout(() => sfx('check'), 750); }}>Probar</button>
              </div>
            </Row>
            {canVibrate && (
              <Row label="Vibración" help="Un toque suave al mover y un aviso con los jaques y los errores graves (en los teléfonos que lo permiten).">
                <div className="row" style={{ gap: 6 }}>
                  <Toggle value={s.vibrate} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('vibrate', v)} />
                  <button className="btn sm" disabled={!s.vibrate} onClick={() => buzz([30, 40, 30])}>Probar</button>
                </div>
              </Row>
            )}
          </section>

          <section className="card" id="set-partidas">
            <h3>Partidas</h3>
            <p className="faint small">Valores con los que empieza cada partida nueva (puedes cambiarlos antes de jugar).</p>
            <Row label="Reloj"><Toggle value={s.clock} options={TIME_CONTROLS.map((t) => [t.id, t.label] as [Settings['clock'], string])} onChange={(v) => set('clock', v)} /></Row>
            <Row label="Tu color"><Toggle value={s.defaultColor} options={[['w', 'Blancas'], ['b', 'Negras'], ['r', 'Al azar']]} onChange={(v) => set('defaultColor', v)} /></Row>
            <Row label={`Nivel del rival: ${s.defaultLevel} · ${LEVELS[s.defaultLevel - 1]?.name ?? ''}`}>
              <input type="range" min={1} max={10} value={s.defaultLevel} onChange={(e) => set('defaultLevel', Number(e.target.value))} aria-label="Nivel del rival por defecto" style={{ width: 180 }} />
            </Row>
          </section>
        </div>

        <div className="stack">
          <section className="card" id="set-aprendizaje">
            <h3>Aprendizaje</h3>
            <Row label="Rutina mental en partidas guiadas" help="Reduce la ayuda a medida que interiorizas las preguntas."><Toggle value={s.routine} options={[['completa', 'Completa (8)'], ['breve', 'Breve (3)'], ['oculta', 'Oculta']]} onChange={(v) => set('routine', v)} /></Row>
            <Row label="Nivel de ayuda visual" help="Capas del laboratorio y barra de evaluación en partidas."><Toggle value={s.assist} options={[[0, '0'], [1, '1'], [2, '2'], [3, '3']]} onChange={(v) => set('assist', v)} /></Row>
            <Row label="Objetivo diario" help="Ejercicios por día."><Toggle value={s.dailyGoal} options={[[5, '5'], [10, '10'], [20, '20'], [30, '30']]} onChange={(v) => set('dailyGoal', v)} /></Row>
            <Row label="Usar Claude cuando esté disponible" help="Para responder preguntas libres. Sin Claude, las explicaciones salen del motor y del análisis de reglas."><Toggle value={s.aiTutor} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('aiTutor', v)} /></Row>
          </section>

          <section className="card" id="set-asistente">
            <h3>Tu asistente de voz</h3>
            <p className="faint small">{name} te acompaña en las partidas: comenta las jugadas, te avisa de las amenazas, responde tus preguntas y entiende jugadas dictadas («caballo a f3», «enroque corto»).</p>
            <Row label="Nombre">
              <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                <input type="text" value={vegaName} maxLength={20} onChange={(e) => setVegaName(e.target.value)} onBlur={() => set('vegaName', cleanName(vegaName))} placeholder="Vega" aria-label="Nombre de la asistente" style={{ width: 140 }} />
                {cleanName(vegaName) !== s.vegaName && <button className="btn sm" onClick={() => set('vegaName', cleanName(vegaName))}>Guardar</button>}
              </div>
            </Row>
            <Row label="Personalidad" help={STYLE_INFO[s.vegaStyle]?.desc}>
              <Toggle value={s.vegaStyle} options={(Object.keys(STYLE_INFO) as Style[]).map((k) => [k, STYLE_INFO[k].label])} onChange={(v) => set('vegaStyle', v)} />
            </Row>
            <Row label="Hablar en voz alta">
              <div className="row" style={{ gap: 6 }}>
                <Toggle value={s.voiceOn} options={[[true, 'Sí'], [false, 'Solo texto']]} onChange={(v) => set('voiceOn', v)} />
                <button className="btn sm" onClick={testVoice}>Probar voz</button>
              </div>
            </Row>
            <Row label="Cuánto habla" help="Poco: solo errores, amenazas y el final. Mucho: comenta cada jugada."><Toggle value={s.talk} options={[['poco', 'Poco'], ['normal', 'Normal'], ['mucho', 'Mucho']]} onChange={(v) => set('talk', v)} /></Row>
            <Row label="Voz" help="Voces de Claude (dentro de claude.ai). «La tuya» usa la que tengas elegida en Claude. Fuera de claude.ai se usa la voz en español del dispositivo."><Toggle value={s.voiceName} options={[['', 'La tuya'], ['buttery', 'Buttery'], ['airy', 'Airy'], ['glassy', 'Glassy'], ['rounded', 'Rounded']]} onChange={(v) => set('voiceName', v)} /></Row>
            <Row label="Velocidad"><Toggle value={s.voiceRate} options={[[0.9, 'Lenta'], [1.05, 'Normal'], [1.25, 'Rápida']]} onChange={(v) => set('voiceRate', v)} /></Row>
          </section>

          <section className="card" id="set-datos">
            <h3>Tus datos</h3>
            <Row label="Sincronizar entre dispositivos" help={sync.status === 'local'
              ? (sync.detail || 'Disponible al abrir la página dentro de claude.ai con tu cuenta.')
              : 'Tu progreso se guarda en tu cuenta de Claude, en un espacio privado que solo tú puedes leer, y aparece igual en el celular y en el computador.'}>
              <Toggle value={s.sync} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('sync', v)} />
            </Row>
            <p className={`small sync-state ${sync.status}`} aria-live="polite">
              <span className="sync-dot" aria-hidden /> {syncText[sync.status]}{sync.status === 'ok' && sync.at ? ` · ${new Date(sync.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}` : ''}
              {sync.detail && sync.status !== 'local' && <span className="faint"> — {sync.detail}</span>}
            </p>
            <p className="faint small">También puedes guardar una copia: sirve para recuperar el progreso o pasarlo a otro navegador.</p>
            <div className="row">
              <button className="btn" onClick={async () => setMsg((await saveFile(filename, exportProgress())).msg)}>Descargar copia</button>
              <button className="btn" onClick={async () => setMsg((await copyText(exportProgress())) ? 'Copia copiada al portapapeles: pégala en una nota o un correo para guardarla.' : 'No se pudo copiar aquí. Usa «Descargar copia».')}>Copiar</button>
              <button className="btn" onClick={() => fileRef.current?.click()}>Importar archivo…</button>
              <button className="btn" onClick={() => setPaste(paste === null ? '' : null)}>Pegar copia</button>
              <input ref={fileRef} type="file" accept="application/json,.json,.txt" hidden onChange={async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                try { importProgress(await f.text()); setMsg('Progreso importado correctamente.'); } catch (err) { setMsg(`No se pudo importar: ${(err as Error).message}`); }
                e.target.value = '';
              }} />
            </div>
            {paste !== null && (
              <div className="stack" style={{ marginTop: 10 }}>
                <textarea rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Pega aquí el texto de una copia de tu progreso" aria-label="Copia de progreso" />
                <div className="row">
                  <button className="btn primary" disabled={!paste.trim()} onClick={() => { try { importProgress(paste); setMsg('Progreso importado correctamente.'); setPaste(null); } catch (err) { setMsg(`No se pudo importar: ${(err as Error).message}`); } }}>Importar</button>
                  <button className="btn ghost" onClick={() => setPaste(null)}>Cancelar</button>
                </div>
              </div>
            )}
            <div className="row" style={{ marginTop: 12 }}>
              {!sureReset
                ? <button className="btn ghost" style={{ color: 'var(--bad)' }} onClick={() => setSureReset(true)}>Reiniciar progreso…</button>
                : (
                  <div className="notice warn small stack" style={{ width: '100%' }}>
                    <span>¿Borrar todo tu progreso (lecciones, errores, partidas, XP)? {s.sync && sync.status === 'ok' ? 'También se borrará en tus otros dispositivos. ' : ''}Tus ajustes se conservan. Descarga una copia antes si quieres poder recuperarlo.</span>
                    <div className="row">
                      <button className="btn danger-solid" onClick={() => { resetProgress(); setSureReset(false); setMsg('Progreso reiniciado.'); }}>Sí, borrar mi progreso</button>
                      <button className="btn" onClick={() => setSureReset(false)}>Cancelar</button>
                    </div>
                  </div>
                )}
            </div>
            {msg && <p className="small" style={{ marginTop: 8 }} role="status">{msg}</p>}
          </section>

          <section className="card">
            <h3>Motor y tutor</h3>
            <p className="small">Motor: <strong>{engineLabel(eng)}</strong></p>
            <p className="small">Tutor con servidor propio: <strong>{ai === null ? 'comprobando…' : ai ? 'conectado' : 'no disponible (no hace falta dentro de claude.ai)'}</strong></p>
            {ai === false && (
              <details className="small">
                <summary className="faint">Cómo activar el servidor propio fuera de claude.ai</summary>
                <div className="notice small" style={{ marginTop: 6 }}>
                  Es opcional. Sin él, todas las explicaciones se generan a partir del motor y del análisis de reglas.
                  Ejecuta el servidor del tutor en tu ordenador (la credencial nunca llega al navegador):
                  <pre className="kbd" style={{ display: 'block', whiteSpace: 'pre-wrap', marginTop: 6 }}>ant auth login   # o define ANTHROPIC_API_KEY{'\n'}npm run server</pre>
                  y usa la app con <span className="kbd">npm run dev</span> (o <span className="kbd">npm run preview</span>), que redirige <span className="kbd">/api</span> al servidor.
                </div>
              </details>
            )}
          </section>
          <div className="card faint small">
            Créditos: motor Stockfish (GPL-3.0), piezas «cburnett» (CC BY-SA 3.0), reglas con chess.js (BSD-2).
          </div>
        </div>
      </div>
    </div>
  );
}
