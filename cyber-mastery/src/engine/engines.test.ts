import { describe, it, expect } from 'vitest';
import { Shell, tokenize, explainLine } from './terminal/shell';
import { CHECKS } from './terminal/checks';
import { analyzeIp, simulatePing, simulateWeb, missionTopology, maskToPrefix } from './network';
import { updateSkill, needsReinforcement, scheduleReview, lessonLock } from './adaptive';
import { newProgress, importProgress, exportProgress } from './progress';

describe('shell simulada', () => {
  it('navega y crea archivos', () => {
    const sh = new Shell();
    expect(sh.run('pwd').out).toBe('/home/estudiante\n');
    expect(sh.run('cd proyectos').code).toBe(0);
    expect(sh.run('mkdir mision1').code).toBe(0);
    expect(sh.run('echo completado > mision1/informe.txt').code).toBe(0);
    expect(sh.run('cat mision1/informe.txt').out).toBe('completado\n');
    expect(CHECKS['navegar-crear'](sh).ok).toBe(true);
  });
  it('respeta permisos', () => {
    const sh = new Shell();
    expect(sh.run('cat /etc/shadow').err).toMatch(/Permiso denegado/);
    expect(sh.run('cd /root').err).toMatch(/Permiso denegado/);
    expect(sh.run('touch /etc/x').err).toMatch(/Permiso denegado/);
    sh.run('touch clave.txt');
    sh.run('chmod 600 clave.txt');
    expect(sh.run('ls -l clave.txt').out).toMatch(/^-rw------- /m);
    expect(CHECKS['permisos-600'](sh).ok).toBe(true);
    expect(sh.run('chmod u+x clave.txt') && sh.run('ls -l clave.txt').out).toMatch(/-rwx------/);
  });
  it('tuberías, grep y wc', () => {
    const sh = new Shell();
    expect(sh.run('grep -c Failed /var/log/auth.log').out).toBe('3\n');
    expect(sh.run('cat /var/log/auth.log | grep Failed | wc -l').out).toBe('3\n');
    expect(sh.run('sort documentos/lista.txt | uniq -c').out).toContain('3 manzana');
    expect(CHECKS['grep-fallidos'](sh).ok).toBe(true);
  });
  it('variables, comillas y errores', () => {
    const sh = new Shell();
    sh.run('export COLOR=verde');
    expect(sh.run('echo "mi color es $COLOR"').out).toBe('mi color es verde\n');
    expect(sh.run("echo '$COLOR'").out).toBe('$COLOR\n');
    expect(sh.run('sl').err).toMatch(/orden no encontrada[\s\S]*ls/);
    expect(sh.run('echo "abierta').err).toMatch(/comilla/);
    expect(sh.run('ls -z').code).toBe(2);
    expect(sh.run('false_cmd && echo no').out).toBe('');
  });
  it('find, ocultos y mv/cp/rm', () => {
    const sh = new Shell();
    expect(sh.run('ls').out).not.toContain('.oculto');
    expect(sh.run('ls -a').out).toContain('.oculto');
    expect(sh.run('find . -name "*.txt"').out).toContain('./documentos/notas.txt');
    sh.run('cp documentos/notas.txt copia.txt');
    sh.run('mv copia.txt documentos');
    expect(sh.fs.get('/home/estudiante/documentos/copia.txt')).toBeTruthy();
    expect(sh.run('rm documentos').err).toMatch(/directorio/);
    expect(sh.run('rm -r documentos').code).toBe(0);
    expect(sh.run('rm -r ~').err).toMatch(/protección/);
  });
  it('tokenize y explain', () => {
    expect(tokenize('ls -la | grep x > out', {}).map((t) => t.value)).toEqual(['ls', '-la', '|', 'grep', 'x', '>', 'out']);
    expect(explainLine('ls -la /etc')).toContain('ruta ABSOLUTA');
  });
});

describe('red', () => {
  it('analiza IP', () => {
    const i = analyzeIp('192.168.1.130', 26)!;
    expect(i.network).toBe('192.168.1.128');
    expect(i.broadcast).toBe('192.168.1.191');
    expect(i.hosts).toBe(62);
    expect(i.isPrivate).toBe(true);
    expect(maskToPrefix('255.255.255.0')).toBe(24);
    expect(maskToPrefix('255.0.255.0')).toBeNull();
  });
  it('misión 3: falla al inicio y funciona tras corregir', () => {
    const t = missionTopology();
    expect(simulatePing(t, 'pc1', '10.10.0.80').ok).toBe(false); // falta el cable router-web
    t.links.push({ a: 'r1', b: 'web' });
    const ping = simulatePing(t, 'pc1', '10.10.0.80');
    expect(ping.ok).toBe(true);
    expect(simulateWeb(t, 'pc2', 'intranet.lab').ok).toBe(false);
    const pc2 = t.devices.find((d) => d.id === 'pc2')!;
    pc2.ifaces[0].ip = '192.168.1.20';
    pc2.gateway = '192.168.1.1';
    const web = simulateWeb(t, 'pc2', 'intranet.lab');
    expect(web.ok).toBe(true);
    expect(web.steps.some((s) => s.proto === 'DNS')).toBe(true);
    expect(simulateWeb(t, 'pc2', 'noexiste.lab').ok).toBe(false);
  });
});

describe('adaptativo y progreso', () => {
  it('dominio y refuerzo', () => {
    let s = updateSkill(undefined, true, 0);
    expect(s.mastery).toBeGreaterThan(0.3);
    s = updateSkill(s, false, 0); s = updateSkill(s, false, 0); s = updateSkill(s, false, 0);
    expect(needsReinforcement(s)).toBe(true);
    const withHints = updateSkill(undefined, true, 3);
    expect(withHints.mastery).toBeLessThan(updateSkill(undefined, true, 0).mastery);
  });
  it('bloqueo por prerrequisitos', () => {
    const p = newProgress();
    const lesson: any = { requires: ['hw'] };
    expect(lessonLock(p, lesson).locked).toBe(true);
    p.skills.hw = { mastery: 0.7, attempts: 2, correct: 2, recent: [true, true] };
    expect(lessonLock(p, lesson).locked).toBe(false);
    p.skills.hw.recent = [true, false, false, false];
    expect(lessonLock(p, lesson).locked).toBe(true);
  });
  it('repetición espaciada', () => {
    const c1 = scheduleReview(undefined, 'x', 3, 0);
    expect(c1.interval).toBe(1);
    const c2 = scheduleReview(c1, 'x', 3, 0);
    expect(c2.interval).toBe(3);
    expect(scheduleReview(c2, 'x', 0, 0).interval).toBe(0.5);
  });
  it('exporta e importa validando', () => {
    const p = newProgress();
    p.name = 'Prueba';
    const r = importProgress(exportProgress(p));
    expect(r.ok && r.progress.name).toBe('Prueba');
    expect(importProgress('{"version":2}').ok).toBe(false);
    expect(importProgress('no json').ok).toBe(false);
    const evil = importProgress('{"version":1,"__proto__":{"x":1},"skills":{"a":{"mastery":9,"recent":[]}}}');
    expect(evil.ok && evil.progress.skills.a.mastery).toBe(1);
    expect(({} as any).x).toBeUndefined();
  });
});
