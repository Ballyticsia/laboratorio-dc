import { useEffect, useRef, useState, type ReactNode } from 'react';
import Board from '../board/Board';
import { useProgress, update, exportProgress, importProgress, resetProgress, type Settings } from '../progress/store';
import { aiAvailable } from '../tutor/llm';
import { engineKind, onEngineChange } from '../engine';

function Row({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <div className="row between" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)', alignItems: 'flex-start' }}>
      <div style={{ flex: '1 1 220px' }}><strong className="small">{label}</strong>{help && <div className="faint small">{help}</div>}</div>
      <div>{children}</div>
    </div>
  );
}

function Toggle<T extends string | boolean | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="toggle">{options.map(([v, l]) => <button key={String(v)} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;
}

export default function SettingsPage() {
  const p = useProgress();
  const s = p.settings;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => update((d) => { d.settings[k] = v; });
  const [ai, setAi] = useState<boolean | null>(null);
  const [eng, setEng] = useState(engineKind());
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { aiAvailable().then(setAi); return onEngineChange(setEng) as () => void; }, []);

  function download() {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chess-mastery-progreso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div>
      <div className="page-head"><h1>Configuración</h1></div>
      <div className="grid cols-2">
        <div className="card">
          <h3>Apariencia</h3>
          <Row label="Tu nombre" help="Solo se usa para saludarte."><input type="text" value={s.name} onChange={(e) => set('name', e.target.value)} placeholder="Opcional" /></Row>
          <Row label="Tema"><Toggle value={s.theme} options={[['dark', 'Oscuro'], ['light', 'Claro']]} onChange={(v) => set('theme', v)} /></Row>
          <Row label="Paleta de ayudas" help="La paleta para daltonismo usa azul/naranja y patrones en lugar de rojo/verde."><Toggle value={s.palette} options={[['normal', 'Normal'], ['daltonico', 'Daltonismo']]} onChange={(v) => set('palette', v)} /></Row>
          <Row label="Tablero"><Toggle value={s.boardTheme} options={[['grafito', 'Grafito'], ['bosque', 'Bosque'], ['arena', 'Arena'], ['oceano', 'Océano']]} onChange={(v) => set('boardTheme', v)} /></Row>
          <Row label="Coordenadas"><Toggle value={s.showCoords} options={[[true, 'Mostrar'], [false, 'Ocultar']]} onChange={(v) => set('showCoords', v)} /></Row>
          <Row label="Animaciones"><Toggle value={s.animations} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('animations', v)} /></Row>
          <Row label="Notación" help="Española: R D T A C · Inglesa: K Q R B N · Figurines: ♔ ♕ ♖ ♗ ♘"><Toggle value={s.notation} options={[['es', 'Española'], ['en', 'Inglesa'], ['figurine', 'Figurines']]} onChange={(v) => set('notation', v)} /></Row>
          <div style={{ maxWidth: 260, marginTop: 12 }}><Board fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" marks={[{ square: 'f7', kind: 'hanging' }, { square: 'e5', kind: 'attack' }, { square: 'c6', kind: 'defend' }]} arrows={[{ from: 'c4', to: 'f7', kind: 'threat' }]} /></div>
        </div>
        <div className="stack">
          <div className="card">
            <h3>Aprendizaje</h3>
            <Row label="Rutina mental en partidas guiadas" help="Reduce la ayuda a medida que interiorizas las preguntas."><Toggle value={s.routine} options={[['completa', 'Completa (8)'], ['breve', 'Breve (3)'], ['oculta', 'Oculta']]} onChange={(v) => set('routine', v)} /></Row>
            <Row label="Nivel de ayuda visual" help="Capas del laboratorio y barra de evaluación en partidas."><Toggle value={s.assist} options={[[0, '0'], [1, '1'], [2, '2'], [3, '3']]} onChange={(v) => set('assist', v)} /></Row>
            <Row label="Objetivo diario" help="Ejercicios por día."><Toggle value={s.dailyGoal} options={[[5, '5'], [10, '10'], [20, '20'], [30, '30']]} onChange={(v) => set('dailyGoal', v)} /></Row>
            <Row label="Usar el tutor con IA cuando esté disponible"><Toggle value={s.aiTutor} options={[[true, 'Sí'], [false, 'No']]} onChange={(v) => set('aiTutor', v)} /></Row>
          </div>
          <div className="card">
            <h3>Vega, tu asistente de voz</h3>
            <p className="faint small">Vega te acompaña en las partidas: comenta las jugadas, te avisa de las amenazas, responde tus preguntas y entiende jugadas dictadas («caballo a f3», «enroque corto»).</p>
            <Row label="Hablar en voz alta"><Toggle value={s.voiceOn} options={[[true, 'Sí'], [false, 'Solo texto']]} onChange={(v) => set('voiceOn', v)} /></Row>
            <Row label="Cuánto habla" help="Poco: solo errores, amenazas y el final. Mucho: comenta cada jugada."><Toggle value={s.talk} options={[['poco', 'Poco'], ['normal', 'Normal'], ['mucho', 'Mucho']]} onChange={(v) => set('talk', v)} /></Row>
            <Row label="Voz" help="Voces de Claude (dentro de claude.ai). «La tuya» usa la que tengas elegida en Claude."><Toggle value={s.voiceName} options={[['', 'La tuya'], ['buttery', 'Buttery'], ['airy', 'Airy'], ['glassy', 'Glassy'], ['rounded', 'Rounded']]} onChange={(v) => set('voiceName', v)} /></Row>
            <Row label="Velocidad"><Toggle value={s.voiceRate} options={[[0.9, 'Lenta'], [1.05, 'Normal'], [1.25, 'Rápida']]} onChange={(v) => set('voiceRate', v)} /></Row>
          </div>
          <div className="card">
            <h3>Motor y tutor</h3>
            <p className="small">Motor: <strong>{eng === 'stockfish' ? 'Stockfish (WebAssembly, en tu navegador)' : 'motor interno de respaldo (Stockfish no se pudo cargar)'}</strong></p>
            <p className="small">Tutor con IA: <strong>{ai === null ? 'comprobando…' : ai ? 'conectado' : 'no disponible — modo offline'}</strong></p>
            {ai === false && (
              <div className="notice small">
                El tutor con IA es opcional. Sin él, todas las explicaciones se generan a partir del motor y del análisis de reglas.
                Para activarlo, ejecuta el servidor del tutor en tu ordenador (la credencial nunca llega al navegador):
                <pre className="kbd" style={{ display: 'block', whiteSpace: 'pre-wrap', marginTop: 6 }}>ant auth login   # o define ANTHROPIC_API_KEY{'\n'}npm run server</pre>
                y usa la app con <span className="kbd">npm run dev</span> (o <span className="kbd">npm run preview</span>), que redirige <span className="kbd">/api</span> al servidor.
              </div>
            )}
          </div>
          <div className="card">
            <h3>Tus datos</h3>
            <p className="faint small">Tu progreso se guarda en este navegador. Exporta una copia para no perderla o para pasarla a otro dispositivo.</p>
            <div className="row">
              <button className="btn" onClick={download}>Exportar progreso</button>
              <button className="btn" onClick={() => fileRef.current?.click()}>Importar…</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                try { importProgress(await f.text()); setMsg('Progreso importado correctamente.'); } catch (err) { setMsg(`No se pudo importar: ${(err as Error).message}`); }
                e.target.value = '';
              }} />
              <button className="btn ghost" style={{ color: 'var(--bad)' }} onClick={() => { if (confirm('¿Borrar todo tu progreso? Esta acción no se puede deshacer (exporta una copia antes).')) { resetProgress(); setMsg('Progreso reiniciado.'); } }}>Reiniciar progreso</button>
            </div>
            {msg && <p className="small" style={{ marginTop: 8 }}>{msg}</p>}
          </div>
          <div className="card faint small">
            Créditos: motor Stockfish (GPL-3.0), piezas «cburnett» (CC BY-SA 3.0), reglas con chess.js (BSD-2).
          </div>
        </div>
      </div>
    </div>
  );
}
