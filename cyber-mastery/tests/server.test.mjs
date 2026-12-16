// Pruebas de seguridad y contrato del servidor local. No llaman a la API real: usan un cliente simulado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createApp, validateTutorRequest, CSP } from '../server/server.mjs';

const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cm-dist-'));
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>ok</title>');
fs.writeFileSync(path.join(path.dirname(dist), 'secreto-fuera.txt'), 'NO DEBE VERSE');

let lastParams = null;
const fakeClient = { beta: { messages: { stream(params) {
  lastParams = params;
  const em = new EventEmitter();
  em.finalMessage = () => new Promise((r) => setTimeout(() => { em.emit('text', 'Hola '); em.emit('text', 'estudiante'); r({ stop_reason: 'end_turn' }); }, 5));
  return em;
} } } };

function start(opts) {
  const srv = http.createServer(createApp(opts));
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}
function raw(port, reqPath, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method, headers }, (res) => {
      let d = ''; res.on('data', (c) => (d += c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: d }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
const json = (port, body, extra = {}) => raw(port, '/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json', ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const okBody = { mode: 'cero', context: 'Lección X', messages: [{ role: 'user', content: '¿Qué es pwd?' }] };

test('sirve index.html con cabeceras de seguridad', async () => {
  const srv = await start({ distDir: dist, env: {}, client: fakeClient });
  const { port } = srv.address();
  const r = await raw(port, '/');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-security-policy'], CSP);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.equal(r.headers['x-frame-options'], 'DENY');
  srv.closeAllConnections(); srv.close();
});

test('bloquea el recorrido de rutas fuera de dist/', async () => {
  const srv = await start({ distDir: dist, env: {}, client: fakeClient });
  const { port } = srv.address();
  for (const p of ['/../secreto-fuera.txt', '/%2e%2e/secreto-fuera.txt', '/..%2fsecreto-fuera.txt', '/%2e%2e%2f%2e%2e%2fetc%2fpasswd', '/a/../../secreto-fuera.txt']) {
    const r = await raw(port, p);
    assert.ok(!r.body.includes('NO DEBE VERSE'), `Se filtró el archivo con ${p}`);
    assert.ok([400, 403, 404].includes(r.status), `${p} → ${r.status}`);
  }
  assert.equal((await raw(port, '/%00')).status, 400);
  srv.closeAllConnections(); srv.close();
});

test('health sin credenciales informa modo sin IA', async () => {
  const srv = await start({ distDir: dist, env: { ANTHROPIC_CONFIG_DIR: path.join(dist, 'no-existe') } });
  const { port } = srv.address();
  const r = JSON.parse((await raw(port, '/api/health')).body);
  assert.equal(r.ai, false);
  assert.match(r.reason, /clave/);
  const t = await json(port, okBody);
  assert.equal(t.status, 503);
  srv.closeAllConnections(); srv.close();
});

test('el tutor transmite la respuesta y envía el modelo, respaldo y contexto', async () => {
  const srv = await start({ distDir: dist, env: {}, client: fakeClient });
  const { port } = srv.address();
  const r = await json(port, okBody);
  assert.equal(r.status, 200);
  assert.equal(r.body, 'Hola estudiante');
  assert.equal(lastParams.model, 'claude-opus-5-5');
  assert.equal(lastParams.fallbacks, 'default');
  assert.deepEqual(lastParams.betas, ['server-side-fallback-2026-07-01']);
  assert.match(lastParams.system, /desde cero/);
  assert.match(lastParams.system, /<contexto_plataforma>\nLección X/);
  assert.ok(!JSON.stringify(lastParams).includes('api_key'));
  srv.closeAllConnections(); srv.close();
});

test('rechaza peticiones inválidas, grandes, de otro origen y métodos no permitidos', async () => {
  const srv = await start({ distDir: dist, env: {}, client: fakeClient });
  const { port } = srv.address();
  assert.equal((await json(port, '{no json')).status, 400);
  assert.equal((await json(port, { messages: [] })).status, 400);
  assert.equal((await json(port, { messages: [{ role: 'system', content: 'x' }] })).status, 400);
  assert.equal((await json(port, 'x'.repeat(70 * 1024))).status, 413);
  assert.equal((await json(port, 'y'.repeat(300 * 1024))).status, 413);
  assert.equal((await json(port, okBody, { origin: 'https://sitio-ajeno.example' })).status, 403);
  assert.equal((await raw(port, '/api/tutor')).status, 405);
  assert.equal((await raw(port, '/api/tutor', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' })).status, 415);
  assert.equal((await raw(port, '/', { method: 'DELETE' })).status, 405);
  srv.closeAllConnections(); srv.close();
});

test('aplica límite de peticiones por minuto', async () => {
  const srv = await start({ distDir: dist, env: {}, client: fakeClient });
  const { port } = srv.address();
  const statuses = [];
  for (let i = 0; i < 22; i++) statuses.push((await json(port, okBody)).status);
  assert.ok(statuses.slice(0, 20).every((s) => s === 200));
  assert.equal(statuses[21], 429);
  srv.closeAllConnections(); srv.close();
});

test('validateTutorRequest fusiona roles consecutivos y recorta tamaños', () => {
  const v = validateTutorRequest({ mode: 'raro', context: 'c'.repeat(20000), messages: [{ role: 'assistant', content: 'hola' }, { role: 'user', content: 'a' }, { role: 'user', content: 'b'.repeat(5000) }] });
  assert.equal(v.mode, 'normal');
  assert.equal(v.context.length, 12000);
  assert.equal(v.messages.length, 1);
  assert.equal(v.messages[0].role, 'user');
  assert.ok(v.messages[0].content.length <= 4000 + 1 + 4002);
  assert.equal(validateTutorRequest({ messages: [{ role: 'user', content: 'x' }, { role: 'assistant', content: 'y' }] }), null);
});
