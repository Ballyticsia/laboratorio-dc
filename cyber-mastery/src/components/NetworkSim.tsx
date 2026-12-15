import { useMemo, useState } from 'react';
import { simulatePing, simulateWeb, missionTopology, parseIp, newMac, type Topology, type SimResult, type Device } from '../engine/network';

const ICON: Record<string, string> = { pc: '💻', switch: '🔀', router: '📶', server: '🖥️', dns: '📇' };

export function NetworkSim({ initial, onResults }: { initial?: Topology; onResults?: (t: Topology, kind: 'ping' | 'web', from: string, target: string, r: SimResult) => void }) {
  const [topo, setTopo] = useState<Topology>(() => structuredClone(initial ?? missionTopology()));
  const [sel, setSel] = useState<string | null>('pc2');
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [from, setFrom] = useState('pc1');
  const [target, setTarget] = useState('10.10.0.80');
  const [result, setResult] = useState<SimResult | null>(null);
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState<string | null>(null);

  const dev = (id: string) => topo.devices.find((d) => d.id === id)!;
  const selected = sel ? topo.devices.find((d) => d.id === sel) : null;
  const hosts = topo.devices.filter((d) => d.kind !== 'switch');

  const mutate = (fn: (t: Topology) => void) => { const t = structuredClone(topo); fn(t); setTopo(t); setResult(null); };

  const clickDevice = (id: string) => {
    if (linkFrom) {
      if (linkFrom !== id && !topo.links.some((l) => (l.a === linkFrom && l.b === id) || (l.b === linkFrom && l.a === id))) mutate((t) => t.links.push({ a: linkFrom, b: id }));
      setLinkFrom(null);
    } else setSel(id);
  };

  const run = (kind: 'ping' | 'web') => {
    const r = kind === 'ping' ? simulatePing(topo, from, target) : simulateWeb(topo, from, target);
    setResult(r);
    setActive(0);
    onResults?.(topo, kind, from, target, r);
  };

  const step = result?.steps[active];
  const pos = (id: string) => { const d = topo.devices.find((x) => x.id === id); return d ? { x: d.x, y: d.y } : { x: 0, y: 0 }; };

  const addDevice = (kind: Device['kind']) => mutate((t) => {
    const n = t.devices.filter((d) => d.kind === kind).length + 1;
    const id = `${kind}${Date.now() % 10000}`;
    t.devices.push({ id, kind, label: `${kind === 'pc' ? 'PC' : kind === 'switch' ? 'Switch' : kind === 'router' ? 'Router' : 'Servidor'}-${n}`, x: 120 + n * 40, y: 380, ifaces: kind === 'switch' ? [] : [{ name: 'eth0', ip: '', prefix: 24, mac: newMac() }], gateway: '', services: kind === 'server' ? { 80: 'HTTP' } : undefined });
  });

  const svgMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    setTopo((t) => ({ ...t, devices: t.devices.map((d) => (d.id === drag ? { ...d, x: Math.max(30, Math.min(690, p.x)), y: Math.max(30, Math.min(410, p.y)) } : d)) }));
  };

  const ipWarn = useMemo(() => (ip: string) => (ip && parseIp(ip) === null ? 'IP no válida' : ''), []);

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)' }}>
      <div>
        <svg className="netsvg" viewBox="0 0 720 440" onPointerMove={svgMove} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)} role="img" aria-label="Topología de red del laboratorio">
          {topo.links.map((l, i) => {
            const a = pos(l.a), b = pos(l.b);
            const on = step && ((step.from === l.a && step.to === l.b) || (step.from === l.b && step.to === l.a));
            return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={on ? 'var(--accent-2)' : 'var(--border)'} strokeWidth={on ? 4 : 2.5} />
              <circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2} r={8} fill="var(--surface)" stroke="var(--border)" style={{ cursor: 'pointer' }} onClick={() => mutate((t) => { t.links.splice(i, 1); })}><title>Quitar cable</title></circle></g>;
          })}
          {step && step.to !== '*' && step.from !== step.to && (() => { const a = pos(step.from), b = pos(step.to); return <circle r={9} fill={step.ok ? 'var(--accent)' : 'var(--danger)'}><animateMotion dur="0.9s" repeatCount="indefinite" path={`M${a.x},${a.y} L${b.x},${b.y}`} /></circle>; })()}
          {step && step.to === '*' && (() => { const a = pos(step.from); return <circle cx={a.x} cy={a.y} r={20} fill="none" stroke="var(--info)" strokeWidth={3}><animate attributeName="r" from="20" to="120" dur="1.2s" repeatCount="indefinite" /><animate attributeName="opacity" from="1" to="0" dur="1.2s" repeatCount="indefinite" /></circle>; })()}
          {topo.devices.map((d) => (
            <g key={d.id} transform={`translate(${d.x},${d.y})`} style={{ cursor: 'pointer' }} onPointerDown={() => setDrag(d.id)} onClick={() => clickDevice(d.id)}>
              <rect x={-46} y={-26} width={92} height={52} rx={12} fill="var(--surface)" stroke={sel === d.id ? 'var(--accent-2)' : linkFrom === d.id ? 'var(--warn)' : 'var(--border)'} strokeWidth={2} />
              <text textAnchor="middle" y={-4} style={{ fontSize: 16 }}>{ICON[d.kind]}</text>
              <text textAnchor="middle" y={14} style={{ fontSize: 11, fontWeight: 600 }}>{d.label}</text>
              {d.ifaces.map((f, i) => <text key={i} textAnchor="middle" y={40 + i * 13} style={{ fontSize: 10, fill: 'var(--muted)' }}>{f.ip ? `${f.ip}/${f.prefix}` : 'sin IP'}</text>)}
            </g>
          ))}
        </svg>
        <div className="row small" style={{ marginTop: 8 }}>
          <button className={`btn small ${linkFrom ? 'primary' : ''}`} type="button" onClick={() => setLinkFrom(linkFrom ? null : sel)} disabled={!sel}>{linkFrom ? 'Ahora haz clic en el otro equipo…' : '🔌 Conectar cable desde el equipo seleccionado'}</button>
          <button className="btn small ghost" type="button" onClick={() => addDevice('pc')}>+ PC</button>
          <button className="btn small ghost" type="button" onClick={() => addDevice('switch')}>+ Switch</button>
          <button className="btn small ghost" type="button" onClick={() => addDevice('server')}>+ Servidor</button>
          <button className="btn small ghost" type="button" onClick={() => { setTopo(structuredClone(initial ?? missionTopology())); setResult(null); }}>↺ Reiniciar</button>
        </div>
        <div className="small faint" style={{ marginTop: 4 }}>Arrastra los equipos para moverlos. El círculo en el centro de un cable lo quita.</div>
      </div>
      <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        {selected && (
          <div className="card flat" style={{ padding: 14 }}>
            <strong>{ICON[selected.kind]} {selected.label}</strong>
            {selected.kind === 'switch' && <div className="small muted">Un switch no tiene IP propia en este modelo: solo reenvía tramas dentro de la red local según la MAC de destino.</div>}
            {selected.ifaces.map((f, i) => (
              <div key={i} className="grid c2" style={{ marginTop: 8, gap: 8 }}>
                <label className="field">IP ({f.name}) <span style={{ color: 'var(--danger)' }}>{ipWarn(f.ip)}</span><input type="text" className="mono" value={f.ip} onChange={(e) => mutate((t) => { t.devices.find((d) => d.id === selected.id)!.ifaces[i].ip = e.target.value.trim(); })} /></label>
                <label className="field">Prefijo<input type="number" min={8} max={30} value={f.prefix} onChange={(e) => mutate((t) => { t.devices.find((d) => d.id === selected.id)!.ifaces[i].prefix = Number(e.target.value); })} /></label>
                <div className="small faint mono" style={{ gridColumn: '1 / -1' }}>MAC {f.mac}</div>
              </div>
            ))}
            {selected.kind !== 'switch' && selected.kind !== 'router' && (
              <div className="grid c2" style={{ marginTop: 8, gap: 8 }}>
                <label className="field">Puerta de enlace<input type="text" className="mono" value={selected.gateway ?? ''} onChange={(e) => mutate((t) => { t.devices.find((d) => d.id === selected.id)!.gateway = e.target.value.trim(); })} /></label>
                {selected.kind === 'pc' && <label className="field">Servidor DNS<input type="text" className="mono" value={selected.dnsServer ?? ''} onChange={(e) => mutate((t) => { t.devices.find((d) => d.id === selected.id)!.dnsServer = e.target.value.trim(); })} /></label>}
              </div>
            )}
            {selected.records && <div className="small muted" style={{ marginTop: 6 }}>Registros DNS: {Object.entries(selected.records).map(([k, v]) => `${k} → ${v}`).join(', ')}</div>}
            {selected.services && <div className="small muted" style={{ marginTop: 6 }}>Servicios: {Object.entries(selected.services).map(([k, v]) => `puerto ${k} (${v})`).join(', ')}</div>}
          </div>
        )}
        <div className="card flat" style={{ padding: 14 }}>
          <strong>Probar comunicación</strong>
          <div className="grid c2" style={{ gap: 8, marginTop: 8 }}>
            <label className="field">Desde<select value={from} onChange={(e) => setFrom(e.target.value)}>{hosts.filter((h) => h.kind === 'pc').map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
            <label className="field">Destino (IP o nombre)<input type="text" className="mono" value={target} onChange={(e) => setTarget(e.target.value.trim())} /></label>
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn small primary" type="button" onClick={() => run('ping')}>ping (ICMP)</button>
            <button className="btn small" type="button" onClick={() => run('web')}>Abrir web (DNS + TCP + HTTP)</button>
          </div>
        </div>
        {result && (
          <div className="card flat" style={{ padding: 14 }}>
            <div className={`feedback ${result.ok ? 'ok' : 'bad'}`} style={{ marginTop: 0 }}>{result.conclusion}</div>
            <div className="small muted" style={{ margin: '8px 0 4px' }}>Paquetes, en orden (clic para animar cada uno):</div>
            <div className="steps-list">
              {result.steps.map((s, i) => (
                <div key={i} className={`step ${i === active ? 'active' : ''} ${s.ok ? '' : 'fail'}`} onClick={() => setActive(i)}>
                  <span className={`layer ${s.layer}`}>{s.layer} {s.proto}</span>{dev(s.from)?.label ?? s.from} → {s.to === '*' ? 'todos (broadcast)' : dev(s.to)?.label ?? s.to}
                  <div className="mono small">{s.summary}</div>
                  {i === active && <div className="small muted">{s.detail}</div>}
                </div>
              ))}
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn small" type="button" disabled={active === 0} onClick={() => setActive(active - 1)}>←</button>
              <button className="btn small" type="button" disabled={active >= result.steps.length - 1} onClick={() => setActive(active + 1)}>→</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
