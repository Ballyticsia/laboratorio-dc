// Prueba de extremo a extremo en Chromium (escritorio y móvil) contra el servidor local real (dist/ + CSP).
// Uso: npm run build && npm run e2e      (no llama a la API de Claude: el servidor arranca sin credenciales)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/server.mjs';

// Playwright se usa vía require para aprovechar una instalación global si no está en node_modules.
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..', 'test-results');
fs.mkdirSync(OUT, { recursive: true });

const ROUTES = ['/', '/ruta', '/tutor', '/academia/f0', '/academia/f1', '/academia/f2', '/academia/f3', '/academia/f4', '/academia/f5', '/academia/f6', '/academia/f8',
  '/leccion/f0-computador', '/leccion/f1-terminal', '/leccion/f2-variables', '/leccion/f2-bucles', '/leccion/f2-funciones', '/leccion/f3-ip', '/leccion/f5-sqli', '/laboratorios', '/laboratorios/m1', '/laboratorios/m2', '/laboratorios/m3',
  '/laboratorios/m4', '/laboratorios/m5', '/laboratorios/m6', '/laboratorios/m7', '/terminal', '/editor', '/redes', '/ctf', '/forense', '/blue-team', '/ofensiva', '/proyectos', '/proyectos/p-logs',
  '/biblioteca', '/glosario', '/glosario?t=hash', '/errores', '/evaluaciones', '/progreso', '/repaso', '/refuerzo/ip'];

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? '✔' : '✘'} ${name}${detail ? ` — ${detail}` : ''}`); };

const server = http.createServer(createApp({ env: { ANTHROPIC_CONFIG_DIR: '/nonexistent' } }));
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

async function run(label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  const external = [];
  page.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });

  // 1. Todas las rutas cargan sin errores y con título
  for (const r of ROUTES) {
    await page.goto(`${BASE}/#${r}`);
    await page.waitForSelector('main h1', { timeout: 10000 });
    const h1 = await page.textContent('main h1');
    if (!h1 || /no encontrad/i.test(h1)) errors.push(`ruta ${r}: h1="${h1}"`);
  }
  check(`[${label}] ${ROUTES.length} rutas cargan sin errores`, errors.length === 0, errors.slice(0, 5).join(' | '));
  errors.length = 0;

  // 2. Sin desbordamiento horizontal (responsive)
  // En móvil, un contenido demasiado ancho hace que el navegador «aleje» la página (innerWidth crece),
  // por eso se compara con el ancho real de la ventana configurada.
  const vw = page.viewportSize().width;
  for (const r of ROUTES) {
    await page.goto(`${BASE}/#${r}`);
    await page.waitForSelector('main h1');
    await page.waitForTimeout(150);
    const over = await page.evaluate((w) => Math.max(document.documentElement.scrollWidth, window.innerWidth) - w, vw);
    if (over > 2) errors.push(`${r} desborda ${over}px`);
  }
  check(`[${label}] sin desbordamiento horizontal`, errors.length === 0, errors.join(' | '));
  errors.length = 0;

  // 3. Terminal simulada + validación de misión 1
  await page.goto(`${BASE}/#/laboratorios/m1`);
  const term = page.locator('.term-input').first();
  for (const c of ['pwd', 'cd proyectos', 'mkdir mision1', 'echo completado > mision1/informe.txt']) { await term.fill(c); await term.press('Enter'); }
  await page.waitForTimeout(300);
  const m1 = await page.evaluate(() => JSON.parse(localStorage.getItem('cyber-mastery-progress-v1') || '{}').missionsDone?.m1);
  check(`[${label}] Misión 1 se valida por el estado del sistema de archivos`, !!m1);

  // 4. Python real en el worker, bajo la CSP, sin red
  await page.goto(`${BASE}/#/editor`);
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText([
    'print("suma:", 2 + 3)',
    'fugas = []',
    'try:',
    '    import js',
    '    fugas.append("import js")',
    'except ImportError:',
    '    pass',
    'import sys',
    'm = sys.modules.get("js")',
    'if m is not None:',
    '    for n in ["fetch", "XMLHttpRequest", "WebSocket", "importScripts", "EventSource", "Worker"]:',
    '        if getattr(m, n, None) is not None:',
    '            fugas.append(n)',
    '    try:',
    '        if m.WorkerGlobalScope.prototype.fetch is not None:',
    '            fugas.append("prototype.fetch")',
    '    except Exception:',
    '        pass',
    '    try:',
    '        if m.document is not None:',
    '            fugas.append("document")',
    '    except Exception:',
    '        pass',
    'print("FUGAS:", fugas)',
  ].join('\n') + '\n');
  await page.getByRole('button', { name: '▶ Ejecutar' }).click();
  await page.waitForFunction(() => document.querySelector('.console')?.textContent?.includes('FUGAS:') || document.querySelector('.console')?.textContent?.includes('Error'), null, { timeout: 90000 });
  const out = await page.textContent('.console');
  check(`[${label}] Python se ejecuta en el navegador (Pyodide)`, out.includes('suma: 5'), out.slice(0, 120));
  check(`[${label}] el código del estudiante no alcanza red ni DOM`, out.includes('FUGAS: []'), out.slice(0, 300));

  // 5. Bucle infinito → se corta por tiempo
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText('while True:\n    pass\n');
  await page.getByRole('button', { name: '▶ Ejecutar' }).click();
  await page.waitForFunction(() => /tiempo|segundos/i.test(document.body.innerText.slice(-4000)), null, { timeout: 30000 }).catch(() => {});
  const txt = await page.locator('main').innerText();
  check(`[${label}] un bucle infinito se detiene por límite de tiempo`, /tiempo|segundos/i.test(txt));

  // 6. Misión 5: la solución parametrizada pasa todas las pruebas con SQLite
  await page.goto(`${BASE}/#/laboratorios/m5`);
  await page.getByRole('button', { name: /Comparar con solución/ }).click();
  const sol = await page.locator('.rich pre code').last().textContent();
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(sol);
  await page.getByRole('button', { name: '✓ Comprobar con pruebas' }).click();
  await page.waitForFunction(() => document.body.innerText.includes('Pruebas automáticas:'), null, { timeout: 90000 });
  const tests = await page.locator('text=Pruebas automáticas:').textContent();
  check(`[${label}] Misión 5: la corrección pasa las pruebas`, /6\/6/.test(tests), tests);

  // 6b. Lección de bucles: visualización paso a paso y evaluación de código resuelta con Pyodide
  await page.goto(`${BASE}/#/leccion/f2-bucles`);
  const tracer = page.locator('.widget', { hasText: 'Lista registro' }).first();
  for (let i = 0; i < 6; i++) await tracer.getByRole('button', { name: 'Siguiente paso →' }).click();
  const tracerTxt = await tracer.innerText();
  check(`[${label}] visualización de bucle avanza y muestra el contador`, /fallos = 1/.test(tracerTxt) && /Vuelta: 2/.test(tracerTxt), tracerTxt.slice(0, 160));
  const evalEx = page.locator('.exercise', { hasText: 'aparece <n> veces' }).first();
  await evalEx.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText('ips = input("IPs: ").split()\nbuscada = input("Buscar: ")\nn = 0\nfor ip in ips:\n    if ip == buscada:\n        n = n + 1\nprint(f"{buscada} aparece {n} veces")\n');
  await evalEx.getByRole('button', { name: '✓ Comprobar con pruebas' }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('.exercise')].some((e) => e.textContent.includes('aparece <n> veces') && e.textContent.includes('Pruebas automáticas:')), null, { timeout: 90000 });
  const evalTxt = await evalEx.innerText();
  check(`[${label}] evaluación de bucles: 4/4 pruebas en el navegador`, /Pruebas automáticas: 4\/4/.test(evalTxt), (evalTxt.match(/Pruebas automáticas: \d+\/\d+/) ?? [''])[0]);
  await page.waitForTimeout(800);
  const pyB = await page.evaluate(() => JSON.parse(localStorage.getItem('cyber-mastery-progress-v1') || '{}').solved?.['f2b-e1']);
  check(`[${label}] el ejercicio queda registrado como resuelto`, !!pyB);

  // 7. Tutor sin credenciales → modo preprogramado identificado
  await page.goto(`${BASE}/#/tutor`);
  await page.waitForSelector('text=no disponible');
  const tutorInput = page.locator('.tutor-input textarea, .tutor-input input').first();
  await tutorInput.fill('¿qué es una dirección ip?');
  await tutorInput.press('Enter');
  await page.waitForTimeout(500);
  const tutorTxt = await page.locator('main').innerText();
  check(`[${label}] tutor responde en modo preprogramado y lo etiqueta`, /Explicación preprogramada/i.test(tutorTxt));

  await page.goto(`${BASE}/#/`);
  await page.screenshot({ path: path.join(OUT, `${label}-inicio.png`), fullPage: false });
  await page.goto(`${BASE}/#/leccion/f1-terminal`);
  await page.screenshot({ path: path.join(OUT, `${label}-leccion.png`), fullPage: false });
  await page.goto(`${BASE}/#/laboratorios/m3`);
  await page.screenshot({ path: path.join(OUT, `${label}-redes.png`), fullPage: false });

  check(`[${label}] ninguna petición sale del servidor local`, external.length === 0, external.slice(0, 3).join(', '));
  check(`[${label}] sin errores de consola durante las interacciones`, errors.length === 0, errors.slice(0, 5).join(' | '));
  await ctx.close();
}

try {
  await run('escritorio', { viewport: { width: 1366, height: 860 } });
  await run('movil', { ...devices['Pixel 7'] });
} finally {
  await browser.close();
  server.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificaciones correctas`);
process.exit(failed.length ? 1 : 0);
