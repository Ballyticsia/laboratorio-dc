// Motor del simulador de redes: cálculo IPv4 y simulación paso a paso de ARP, ICMP (ping), DNS y HTTP.
// Es un modelo educativo simplificado (sin TTL real, sin tablas de enrutamiento complejas).

export function parseIp(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

export function ipToString(n: number): string {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function prefixToMask(prefix: number): number {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

export function maskToPrefix(mask: string): number | null {
  const n = parseIp(mask);
  if (n === null) return null;
  const bin = n.toString(2).padStart(32, '0');
  if (!/^1*0*$/.test(bin)) return null;
  return bin.indexOf('0') === -1 ? 32 : bin.indexOf('0');
}

export function toBinary(n: number): string {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map((o) => o.toString(2).padStart(8, '0')).join('.');
}

export interface IpInfo {
  ip: string;
  prefix: number;
  mask: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  hosts: number;
  isPrivate: boolean;
  kind: string;
}

export function analyzeIp(ip: string, prefix: number): IpInfo | null {
  const n = parseIp(ip);
  if (n === null || prefix < 0 || prefix > 32) return null;
  const mask = prefixToMask(prefix);
  const net = (n & mask) >>> 0;
  const bc = (net | (~mask >>> 0)) >>> 0;
  const hosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : bc - net - 1;
  const a = n >>> 24, b = (n >>> 16) & 255;
  const isPrivate = a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  let kind = isPrivate ? 'Privada (RFC 1918): solo válida dentro de redes locales' : 'Pública: enrutable en internet';
  if (a === 127) kind = 'Loopback: el propio equipo (127.0.0.0/8)';
  else if (a === 169 && b === 254) kind = 'Enlace local (169.254/16): el equipo no obtuvo dirección por DHCP';
  else if ((a === 192 && b === 0 && ((n >>> 8) & 255) === 2) || (a === 198 && b === 51 && ((n >>> 8) & 255) === 100) || (a === 203 && b === 0 && ((n >>> 8) & 255) === 113)) kind = 'Reservada para documentación (RFC 5737): se usa en ejemplos';
  else if (a >= 224 && a <= 239) kind = 'Multicast';
  return {
    ip, prefix, mask: ipToString(mask), network: ipToString(net), broadcast: ipToString(bc),
    firstHost: prefix >= 31 ? ipToString(net) : ipToString(net + 1),
    lastHost: prefix >= 31 ? ipToString(bc) : ipToString(bc - 1),
    hosts, isPrivate, kind,
  };
}

export function sameSubnet(a: string, b: string, prefix: number): boolean {
  const x = parseIp(a), y = parseIp(b);
  if (x === null || y === null) return false;
  const m = prefixToMask(prefix);
  return ((x & m) >>> 0) === ((y & m) >>> 0);
}

// ---------- Topología ----------

export type DeviceKind = 'pc' | 'switch' | 'router' | 'server' | 'dns';

export interface Iface {
  name: string;
  ip: string;
  prefix: number;
  mac: string;
}

export interface Device {
  id: string;
  kind: DeviceKind;
  label: string;
  x: number;
  y: number;
  ifaces: Iface[];
  gateway?: string;
  dnsServer?: string;
  /** Servicios que ofrece (servidores): puerto → descripción */
  services?: Record<number, string>;
  /** Registros DNS (solo para el servidor DNS) */
  records?: Record<string, string>;
}

export interface Link {
  a: string; // id dispositivo
  b: string;
}

export interface Topology {
  devices: Device[];
  links: Link[];
}

export interface SimStep {
  from: string;
  to: string;
  layer: 'L2' | 'L3' | 'L4' | 'L7';
  proto: 'ARP' | 'ICMP' | 'DNS' | 'TCP' | 'HTTP';
  summary: string;
  detail: string;
  ok: boolean;
}

export interface SimResult {
  ok: boolean;
  steps: SimStep[];
  conclusion: string;
}

function neighbors(t: Topology, id: string): string[] {
  return t.links.flatMap((l) => (l.a === id ? [l.b] : l.b === id ? [l.a] : []));
}

/** Camino físico (por cables y switches) entre dos dispositivos, sin cruzar routers intermedios. */
function l2Path(t: Topology, from: string, to: string): string[] | null {
  const prev = new Map<string, string>();
  const q = [from];
  const seen = new Set([from]);
  while (q.length) {
    const cur = q.shift()!;
    if (cur === to) {
      const path = [to];
      while (path[0] !== from) path.unshift(prev.get(path[0])!);
      return path;
    }
    const dev = t.devices.find((d) => d.id === cur)!;
    if (cur !== from && dev.kind !== 'switch') continue; // solo los switches reenvían tramas en capa 2
    for (const n of neighbors(t, cur)) if (!seen.has(n)) { seen.add(n); prev.set(n, cur); q.push(n); }
  }
  return null;
}

function devByIp(t: Topology, ip: string): { dev: Device; iface: Iface } | null {
  for (const d of t.devices) for (const i of d.ifaces) if (i.ip === ip) return { dev: d, iface: i };
  return null;
}

/** Interfaz de `dev` que está en la misma subred que `ip`. */
function ifaceFor(dev: Device, ip: string): Iface | undefined {
  return dev.ifaces.find((i) => parseIp(i.ip) !== null && sameSubnet(i.ip, ip, i.prefix));
}

interface Hop { ok: boolean; steps: SimStep[]; reason?: string }

/** Entrega de un paquete IP entre dos dispositivos; incluye ARP y, si hace falta, el paso por el router. */
function deliver(t: Topology, src: Device, dstIp: string, proto: SimStep['proto'], what: string): Hop {
  const steps: SimStep[] = [];
  const sIf = src.ifaces[0];
  if (!sIf || parseIp(sIf.ip) === null) return { ok: false, steps, reason: `${src.label} no tiene una dirección IP válida.` };
  const dst = devByIp(t, dstIp);
  let nextHopIp = dstIp;
  const local = ifaceFor(src, dstIp);
  if (!local) {
    if (!src.gateway || parseIp(src.gateway) === null) return { ok: false, steps, reason: `${dstIp} está en otra red y ${src.label} no tiene puerta de enlace configurada: no sabe a quién entregarle el paquete.` };
    if (!sameSubnet(sIf.ip, src.gateway, sIf.prefix)) return { ok: false, steps, reason: `La puerta de enlace ${src.gateway} de ${src.label} no está en su misma red (${sIf.ip}/${sIf.prefix}); no puede alcanzarla directamente.` };
    nextHopIp = src.gateway;
  }
  const nh = devByIp(t, nextHopIp);
  steps.push({ from: src.id, to: '*', layer: 'L2', proto: 'ARP', ok: true, summary: `ARP: ¿Quién tiene ${nextHopIp}? Responda a ${sIf.ip}`, detail: `Para enviar una trama por el cable, ${src.label} necesita la dirección MAC (física) de ${nextHopIp}. Pregunta a toda la red local (broadcast).` });
  if (!nh) return { ok: false, steps: [...steps.slice(0, -1), { ...steps[steps.length - 1], ok: false }], reason: `Nadie en la red responde al ARP por ${nextHopIp}: no existe un equipo con esa IP.` };
  const path = l2Path(t, src.id, nh.dev.id);
  if (!path) return { ok: false, steps: [...steps.slice(0, -1), { ...steps[steps.length - 1], ok: false }], reason: `${src.label} y ${nh.dev.label} no están conectados físicamente (falta un cable o un switch entre ellos).` };
  steps.push({ from: nh.dev.id, to: src.id, layer: 'L2', proto: 'ARP', ok: true, summary: `ARP: ${nextHopIp} está en ${nh.iface.mac}`, detail: `${nh.dev.label} responde con su MAC. ${src.label} la guarda en su tabla ARP para no volver a preguntar.` });
  for (let i = 0; i < path.length - 1; i++) {
    steps.push({ from: path[i], to: path[i + 1], layer: 'L3', proto, ok: true, summary: `${what} ${sIf.ip} → ${dstIp}`, detail: path[i + 1] !== nh.dev.id ? 'El switch lee la MAC de destino y reenvía la trama solo por el puerto correcto.' : `La trama llega a ${nh.dev.label}.` });
  }
  if (nh.dev.kind === 'router' && nh.dev.id !== dst?.dev.id) {
    // reenvío por el router hacia la otra red
    if (!dst) return { ok: false, steps, reason: `El router no encuentra ningún equipo con la IP ${dstIp}.` };
    const outIf = ifaceFor(nh.dev, dstIp);
    if (!outIf) return { ok: false, steps, reason: `El router no tiene ninguna interfaz en la red de ${dstIp}; no sabe por dónde reenviar.` };
    steps.push({ from: nh.dev.id, to: nh.dev.id, layer: 'L3', proto, ok: true, summary: `Router: ${dstIp} está en la red conectada a ${outIf.name}`, detail: 'El router mira la IP de destino (capa 3), consulta su tabla de rutas y reenvía el paquete por la interfaz adecuada. Este es el trabajo central de un router: unir redes distintas.' });
    const fake: Device = { ...nh.dev, ifaces: [outIf], gateway: undefined };
    const second = deliver(t, fake, dstIp, proto, what.replace(sIf.ip, outIf.ip));
    return { ok: second.ok, steps: [...steps, ...second.steps], reason: second.reason };
  }
  return { ok: true, steps };
}

export function simulatePing(t: Topology, fromId: string, dstIp: string): SimResult {
  const src = t.devices.find((d) => d.id === fromId);
  if (!src) return { ok: false, steps: [], conclusion: 'Origen desconocido.' };
  if (parseIp(dstIp) === null) return { ok: false, steps: [], conclusion: `«${dstIp}» no es una dirección IPv4 válida (cuatro números de 0 a 255 separados por puntos).` };
  const go = deliver(t, src, dstIp, 'ICMP', 'ICMP Echo Request (ping)');
  if (!go.ok) return { ok: false, steps: go.steps, conclusion: 'El ping falla: ' + go.reason };
  const dst = devByIp(t, dstIp)!;
  const fakeDst: Device = { ...dst.dev, ifaces: [dst.iface] };
  const back = deliver(t, fakeDst, src.ifaces[0].ip, 'ICMP', 'ICMP Echo Reply');
  if (!back.ok) return { ok: false, steps: [...go.steps, ...back.steps], conclusion: 'La solicitud llegó, pero la respuesta no puede volver: ' + back.reason + ' (la comunicación siempre es de ida y vuelta).' };
  return { ok: true, steps: [...go.steps, ...back.steps], conclusion: `Ping exitoso: ${src.label} y ${dst.dev.label} se comunican en ambos sentidos.` };
}

export function simulateWeb(t: Topology, fromId: string, hostname: string): SimResult {
  const src = t.devices.find((d) => d.id === fromId);
  if (!src) return { ok: false, steps: [], conclusion: 'Origen desconocido.' };
  const steps: SimStep[] = [];
  let ip = parseIp(hostname) !== null ? hostname : null;
  if (!ip) {
    if (!src.dnsServer) return { ok: false, steps, conclusion: `${src.label} no tiene servidor DNS configurado: no puede traducir «${hostname}» a una IP.` };
    const q = deliver(t, src, src.dnsServer, 'DNS', `DNS consulta: ¿IP de ${hostname}?`);
    steps.push(...q.steps);
    if (!q.ok) return { ok: false, steps, conclusion: 'No se puede llegar al servidor DNS: ' + q.reason };
    const dns = devByIp(t, src.dnsServer)!;
    if (dns.dev.kind !== 'dns' || !dns.dev.records) return { ok: false, steps, conclusion: `${src.dnsServer} no es un servidor DNS.` };
    ip = dns.dev.records[hostname.toLowerCase()] ?? null;
    if (!ip) {
      steps.push({ from: dns.dev.id, to: src.id, layer: 'L7', proto: 'DNS', ok: false, summary: `DNS: NXDOMAIN (${hostname} no existe)`, detail: 'El servidor DNS no conoce ese nombre.' });
      return { ok: false, steps, conclusion: `El nombre «${hostname}» no existe en el DNS del laboratorio.` };
    }
    steps.push({ from: dns.dev.id, to: src.id, layer: 'L7', proto: 'DNS', ok: true, summary: `DNS respuesta: ${hostname} = ${ip}`, detail: 'El DNS funciona como la agenda de contactos de internet: traduce nombres fáciles de recordar a direcciones IP.' });
  }
  const conn = deliver(t, src, ip, 'TCP', 'TCP SYN (puerto 80)');
  steps.push(...conn.steps);
  if (!conn.ok) return { ok: false, steps, conclusion: 'No hay ruta hacia el servidor web: ' + conn.reason };
  const srv = devByIp(t, ip)!;
  if (!srv.dev.services?.[80]) {
    steps.push({ from: srv.dev.id, to: src.id, layer: 'L4', proto: 'TCP', ok: false, summary: 'TCP RST: puerto 80 cerrado', detail: 'El equipo existe, pero ningún programa escucha en el puerto 80. Un puerto es como el número de departamento dentro de un edificio.' });
    return { ok: false, steps, conclusion: `${srv.dev.label} no ofrece un servicio web (puerto 80 cerrado).` };
  }
  steps.push({ from: srv.dev.id, to: src.id, layer: 'L4', proto: 'TCP', ok: true, summary: 'TCP SYN-ACK', detail: 'El servidor acepta la conexión. Falta el tercer paso (ACK) del "saludo de tres vías".' });
  steps.push({ from: src.id, to: srv.dev.id, layer: 'L4', proto: 'TCP', ok: true, summary: 'TCP ACK: conexión establecida', detail: 'Saludo de tres vías completo: SYN → SYN-ACK → ACK.' });
  steps.push({ from: src.id, to: srv.dev.id, layer: 'L7', proto: 'HTTP', ok: true, summary: `HTTP GET / Host: ${hostname}`, detail: 'Petición HTTP: el navegador pide la página principal.' });
  steps.push({ from: srv.dev.id, to: src.id, layer: 'L7', proto: 'HTTP', ok: true, summary: 'HTTP/1.1 200 OK (text/html)', detail: 'Respuesta: código 200 significa "todo bien" y el cuerpo trae el HTML.' });
  return { ok: true, steps, conclusion: `Página cargada: DNS → TCP → HTTP funcionaron en orden.` };
}

let macCounter = 0x10;
export function newMac(): string {
  macCounter++;
  return `02:00:00:00:00:${macCounter.toString(16).padStart(2, '0')}`;
}

/** Topología inicial de la Misión 3: dos redes unidas por un router. Algunos datos están mal a propósito. */
export function missionTopology(): Topology {
  return {
    devices: [
      { id: 'pc1', kind: 'pc', label: 'PC-Ana', x: 80, y: 80, ifaces: [{ name: 'eth0', ip: '192.168.1.10', prefix: 24, mac: '02:00:00:00:00:01' }], gateway: '192.168.1.1', dnsServer: '192.168.1.53' },
      { id: 'pc2', kind: 'pc', label: 'PC-Beto', x: 80, y: 260, ifaces: [{ name: 'eth0', ip: '192.168.2.20', prefix: 24, mac: '02:00:00:00:00:02' }], gateway: '', dnsServer: '192.168.1.53' },
      { id: 'sw1', kind: 'switch', label: 'Switch-LAN', x: 260, y: 170, ifaces: [] },
      { id: 'dns', kind: 'dns', label: 'DNS-Lab', x: 260, y: 330, ifaces: [{ name: 'eth0', ip: '192.168.1.53', prefix: 24, mac: '02:00:00:00:00:03' }], gateway: '192.168.1.1', records: { 'intranet.lab': '10.10.0.80' } },
      { id: 'r1', kind: 'router', label: 'Router', x: 440, y: 170, ifaces: [{ name: 'lan', ip: '192.168.1.1', prefix: 24, mac: '02:00:00:00:00:04' }, { name: 'dmz', ip: '10.10.0.1', prefix: 24, mac: '02:00:00:00:00:05' }] },
      { id: 'web', kind: 'server', label: 'Servidor-Web', x: 620, y: 170, ifaces: [{ name: 'eth0', ip: '10.10.0.80', prefix: 24, mac: '02:00:00:00:00:06' }], gateway: '10.10.0.1', services: { 80: 'HTTP (servidor web educativo)' } },
    ],
    links: [
      { a: 'pc1', b: 'sw1' },
      { a: 'pc2', b: 'sw1' },
      { a: 'dns', b: 'sw1' },
      { a: 'sw1', b: 'r1' },
    ],
  };
}
