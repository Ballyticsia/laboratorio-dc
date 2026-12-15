// Shell educativa simulada, inspirada en Bash. Interpreta comandos sobre el VFS en memoria.
// No ejecuta nada en el sistema real: cada comando está implementado aquí en TypeScript.

import { VFS, createLabFS, modeString, type VNode, type VUser } from './vfs';
import { COMMAND_DOCS } from './manpages';

export interface CmdResult {
  out: string;
  err: string;
  code: number;
}

export interface HistoryEntry {
  line: string;
  code: number;
  cwd: string;
}

type Token = { kind: 'word'; value: string; quoted: boolean } | { kind: 'op'; value: '|' | '>' | '>>' | ';' | '&&' };

export function tokenize(line: string, env: Record<string, string>): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let cur = '';
  let inWord = false;
  let quoted = false;
  const push = () => {
    if (inWord) tokens.push({ kind: 'word', value: cur, quoted });
    cur = '';
    inWord = false;
    quoted = false;
  };
  const expand = (s: string, start: number): [string, number] => {
    // $VAR o ${VAR}
    let j = start + 1;
    if (line[j] === '{') {
      const end = line.indexOf('}', j);
      if (end === -1) return ['$', start + 1];
      return [env[line.slice(j + 1, end)] ?? '', end + 1];
    }
    while (j < s.length && /[A-Za-z0-9_?]/.test(s[j])) j++;
    if (j === start + 1) return ['$', start + 1];
    return [env[s.slice(start + 1, j)] ?? '', j];
  };
  while (i < line.length) {
    const c = line[i];
    if (c === "'") {
      const end = line.indexOf("'", i + 1);
      if (end === -1) throw new Error("comilla simple sin cerrar (falta ')");
      cur += line.slice(i + 1, end);
      inWord = true; quoted = true; i = end + 1; continue;
    }
    if (c === '"') {
      i++;
      inWord = true; quoted = true;
      while (i < line.length && line[i] !== '"') {
        if (line[i] === '$') { const [v, n] = expand(line, i); cur += v; i = n; }
        else cur += line[i++];
      }
      if (i >= line.length) throw new Error('comilla doble sin cerrar (falta ")');
      i++; continue;
    }
    if (c === '$') { const [v, n] = expand(line, i); cur += v; inWord = true; i = n; continue; }
    if (c === ' ' || c === '\t') { push(); i++; continue; }
    if (c === '|' || c === ';') { push(); tokens.push({ kind: 'op', value: c }); i++; continue; }
    if (c === '&' && line[i + 1] === '&') { push(); tokens.push({ kind: 'op', value: '&&' }); i += 2; continue; }
    if (c === '>') {
      push();
      if (line[i + 1] === '>') { tokens.push({ kind: 'op', value: '>>' }); i += 2; }
      else { tokens.push({ kind: 'op', value: '>' }); i++; }
      continue;
    }
    cur += c; inWord = true; i++;
  }
  push();
  return tokens;
}

function globToRegex(glob: string): RegExp {
  const esc = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp('^' + esc + '$');
}

export class Shell {
  fs: VFS;
  user: VUser = { name: 'estudiante', uid: 1000, groups: ['estudiante'] };
  cwd = '/home/estudiante';
  env: Record<string, string>;
  history: HistoryEntry[] = [];
  lastCode = 0;

  constructor(fs?: VFS) {
    this.fs = fs ?? createLabFS();
    this.env = { HOME: '/home/estudiante', USER: 'estudiante', SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'es_CL.UTF-8', PWD: this.cwd };
  }

  get home() { return this.env.HOME; }
  get prompt() {
    const shown = this.cwd === this.home ? '~' : this.cwd.startsWith(this.home + '/') ? '~' + this.cwd.slice(this.home.length) : this.cwd;
    return `${this.user.name}@laboratorio:${shown}$`;
  }

  abs(p: string) { return VFS.normalize(this.cwd, p, this.home); }

  /** Ejecuta una línea completa (con tuberías, redirecciones, ; y &&). */
  run(line: string): CmdResult {
    const trimmed = line.trim();
    if (!trimmed) return { out: '', err: '', code: 0 };
    let tokens: Token[];
    try {
      tokens = tokenize(trimmed, { ...this.env, '?': String(this.lastCode) });
    } catch (e) {
      const r = { out: '', err: `bash: error de sintaxis: ${(e as Error).message}`, code: 2 };
      this.history.push({ line: trimmed, code: 2, cwd: this.cwd });
      return r;
    }
    // separar por ; y &&
    const chains: { tokens: Token[]; op: string }[] = [];
    let curr: Token[] = [];
    let lastOp = ';';
    for (const t of tokens) {
      if (t.kind === 'op' && (t.value === ';' || t.value === '&&')) { chains.push({ tokens: curr, op: lastOp }); curr = []; lastOp = t.value; }
      else curr.push(t);
    }
    chains.push({ tokens: curr, op: lastOp });
    let out = '';
    let err = '';
    let code = 0;
    for (const ch of chains) {
      if (ch.op === '&&' && code !== 0) continue;
      if (!ch.tokens.length) continue;
      const r = this.runPipeline(ch.tokens);
      out += r.out; err += r.err && (err ? '\n' : '') + r.err; code = r.code;
    }
    this.lastCode = code;
    this.history.push({ line: trimmed, code, cwd: this.cwd });
    return { out, err, code };
  }

  private runPipeline(tokens: Token[]): CmdResult {
    const stages: Token[][] = [[]];
    for (const t of tokens) {
      if (t.kind === 'op' && t.value === '|') stages.push([]);
      else stages[stages.length - 1].push(t);
    }
    let input: string | null = null;
    let res: CmdResult = { out: '', err: '', code: 0 };
    let errs = '';
    for (const stage of stages) {
      // redirección de salida
      let redirect: { file: string; append: boolean } | null = null;
      const words: string[] = [];
      const quotedFlags: boolean[] = [];
      for (let i = 0; i < stage.length; i++) {
        const t = stage[i];
        if (t.kind === 'op' && (t.value === '>' || t.value === '>>')) {
          const next = stage[i + 1];
          if (!next || next.kind !== 'word') return { out: '', err: 'bash: error de sintaxis cerca de un elemento inesperado: falta el archivo después de ' + t.value, code: 2 };
          redirect = { file: next.value, append: t.value === '>>' };
          i++;
        } else if (t.kind === 'word') { words.push(t.value); quotedFlags.push(t.quoted); }
      }
      if (!words.length) return { out: '', err: 'bash: error de sintaxis: falta un comando', code: 2 };
      res = this.exec(words, input, quotedFlags);
      if (res.err) errs += (errs ? '\n' : '') + res.err;
      if (redirect) {
        const w = this.writeFile(redirect.file, res.out, redirect.append);
        if (w) { errs += (errs ? '\n' : '') + w; res = { out: '', err: '', code: 1 }; }
        else res = { ...res, out: '' };
      }
      input = res.out;
    }
    return { out: res.out, err: errs, code: res.code };
  }

  writeFile(path: string, content: string, append: boolean): string | null {
    const abs = this.abs(path);
    const existing = this.fs.get(abs);
    if (existing) {
      if (existing.type === 'dir') return `bash: ${path}: Es un directorio`;
      if (!this.fs.can(this.user, existing, 'w')) return `bash: ${path}: Permiso denegado`;
      existing.content = append ? (existing.content ?? '') + content : content;
      existing.mtime = Date.now();
      return null;
    }
    const { parent, name } = this.fs.parentOf(abs);
    if (!parent || parent.type !== 'dir') return `bash: ${path}: No existe el archivo o el directorio`;
    if (!this.fs.can(this.user, parent, 'w')) return `bash: ${path}: Permiso denegado`;
    parent.children!.set(name, { type: 'file', name, owner: this.user.name, group: this.user.name, mode: 0o644, content, mtime: Date.now() });
    return null;
  }

  private readFile(path: string, cmd: string): { content?: string; err?: string } {
    const abs = this.abs(path);
    const node = this.fs.get(abs);
    if (!node) return { err: `${cmd}: ${path}: No existe el archivo o el directorio` };
    if (node.type === 'dir') return { err: `${cmd}: ${path}: Es un directorio` };
    if (!this.fs.can(this.user, node, 'r')) return { err: `${cmd}: ${path}: Permiso denegado` };
    return { content: node.content ?? '' };
  }

  private parseFlags(args: string[]): { flags: Set<string>; rest: string[] } {
    const flags = new Set<string>();
    const rest: string[] = [];
    for (const a of args) {
      if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) for (const ch of a.slice(1)) flags.add(ch);
      else rest.push(a);
    }
    return { flags, rest };
  }

  exec(words: string[], stdin: string | null, _quoted: boolean[] = []): CmdResult {
    const [cmd, ...args] = words;
    const ok = (out: string): CmdResult => ({ out, err: '', code: 0 });
    const fail = (err: string, code = 1): CmdResult => ({ out: '', err, code });
    const lines = (s: string) => (s.endsWith('\n') ? s.slice(0, -1) : s).split('\n');
    const inputOf = (files: string[], name: string): { text?: string; err?: string } => {
      if (!files.length) {
        if (stdin === null) return { err: `${name}: falta un archivo (o una tubería que le entregue texto)` };
        return { text: stdin };
      }
      let text = '';
      for (const f of files) {
        const r = this.readFile(f, name);
        if (r.err) return { err: r.err };
        text += r.content;
      }
      return { text };
    };

    switch (cmd) {
      case 'pwd': return ok(this.cwd + '\n');
      case 'whoami': return ok(this.user.name + '\n');
      case 'id': return ok(`uid=${this.user.uid}(${this.user.name}) gid=1000(${this.user.name}) grupos=${this.user.groups.map((g, i) => `${1000 + i}(${g})`).join(',')}\n`);
      case 'groups': return ok(this.user.groups.join(' ') + '\n');
      case 'hostname': return ok('laboratorio\n');
      case 'uname': return ok(args.includes('-a') ? 'Linux laboratorio 6.1.0-simulado #1 SMP x86_64 GNU/Linux (simulado)\n' : 'Linux\n');
      case 'date': return ok(new Date().toLocaleString('es-CL') + ' (hora de tu navegador)\n');
      case 'clear': return { out: '\u001bclear', err: '', code: 0 };
      case 'history': return ok(this.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h.line}`).join('\n') + (this.history.length ? '\n' : ''));
      case 'echo': {
        const nl = args[0] === '-n';
        return ok((nl ? args.slice(1) : args).join(' ') + (nl ? '' : '\n'));
      }
      case 'env': return ok(Object.entries(this.env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
      case 'export': {
        if (!args.length) return ok(Object.entries(this.env).map(([k, v]) => `declare -x ${k}="${v}"`).join('\n') + '\n');
        for (const a of args) {
          const m = a.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
          if (!m) return fail(`bash: export: «${a}»: no es un identificador válido. Formato: NOMBRE=valor (sin espacios alrededor del =)`);
          this.env[m[1]] = m[2];
        }
        return ok('');
      }
      case 'cd': {
        const target = args[0] ?? '~';
        if (args.length > 1) return fail('bash: cd: demasiados argumentos');
        const abs = this.abs(target === '-' ? this.env.OLDPWD ?? this.cwd : target);
        const node = this.fs.get(abs);
        if (!node) return fail(`bash: cd: ${target}: No existe el archivo o el directorio`);
        if (node.type !== 'dir') return fail(`bash: cd: ${target}: No es un directorio`);
        if (!this.fs.can(this.user, node, 'x')) return fail(`bash: cd: ${target}: Permiso denegado`);
        this.env.OLDPWD = this.cwd;
        this.cwd = abs;
        this.env.PWD = abs;
        return ok('');
      }
      case 'ls': {
        const { flags, rest } = this.parseFlags(args);
        for (const f of flags) if (!'laRh1'.includes(f)) return fail(`ls: opción no válida -- '${f}'\nPrueba 'man ls' para ver las opciones disponibles en el simulador.`, 2);
        const targets = rest.length ? rest : ['.'];
        let out = '';
        let err = '';
        for (const t of targets) {
          const abs = this.abs(t);
          const node = this.fs.get(abs);
          if (!node) { err += (err ? '\n' : '') + `ls: no se puede acceder a '${t}': No existe el archivo o el directorio`; continue; }
          if (targets.length > 1 && node.type === 'dir') out += `${t}:\n`;
          let entries: VNode[];
          if (node.type === 'file') entries = [node];
          else {
            if (!this.fs.can(this.user, node, 'r')) { err += (err ? '\n' : '') + `ls: no se puede abrir el directorio '${t}': Permiso denegado`; continue; }
            entries = [...node.children!.values()].filter((n) => flags.has('a') || !n.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name));
            if (flags.has('a')) entries = [{ ...node, name: '.' }, { ...node, name: '..' }, ...entries];
          }
          if (flags.has('l')) {
            out += `total ${entries.length}\n`;
            out += entries.map((n) => `${modeString(n)} 1 ${n.owner.padEnd(10)} ${n.group.padEnd(10)} ${String(n.type === 'dir' ? 4096 : (n.content ?? '').length).padStart(5)} dic 15 10:00 ${n.name}${n.type === 'dir' ? '/' : ''}`).join('\n') + (entries.length ? '\n' : '');
          } else {
            out += entries.map((n) => n.name + (n.type === 'dir' ? '/' : '')).join('  ') + (entries.length ? '\n' : '');
          }
        }
        return { out, err, code: err ? 2 : 0 };
      }
      case 'tree': {
        const abs = this.abs(args[0] ?? '.');
        const node = this.fs.get(abs);
        if (!node || node.type !== 'dir') return fail(`tree: ${args[0] ?? '.'}: no es un directorio`);
        const outLines: string[] = [args[0] ?? '.'];
        const walk = (n: VNode, prefix: string) => {
          if (!this.fs.can(this.user, n, 'r')) return;
          const kids = [...n.children!.values()].filter((k) => !k.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name));
          kids.forEach((k, i) => {
            const last = i === kids.length - 1;
            outLines.push(prefix + (last ? '└── ' : '├── ') + k.name + (k.type === 'dir' ? '/' : ''));
            if (k.type === 'dir') walk(k, prefix + (last ? '    ' : '│   '));
          });
        };
        walk(node, '');
        return ok(outLines.join('\n') + '\n');
      }
      case 'mkdir': {
        const { flags, rest } = this.parseFlags(args);
        if (!rest.length) return fail('mkdir: falta un operando (el nombre de la carpeta)');
        let err = '';
        for (const p of rest) {
          const abs = this.abs(p);
          if (flags.has('p')) {
            const parts = abs.split('/').filter(Boolean);
            let path = '';
            for (const part of parts) {
              path += '/' + part;
              const n = this.fs.get(path);
              if (n) { if (n.type !== 'dir') { err += `mkdir: ${p}: existe un archivo con ese nombre\n`; break; } continue; }
              const { parent } = this.fs.parentOf(path);
              if (!this.fs.can(this.user, parent!, 'w')) { err += `mkdir: no se puede crear el directorio '${p}': Permiso denegado\n`; break; }
              this.fs.mkdirRaw(path, this.user.name);
            }
            continue;
          }
          if (this.fs.get(abs)) { err += `mkdir: no se puede crear el directorio '${p}': El archivo ya existe\n`; continue; }
          const { parent } = this.fs.parentOf(abs);
          if (!parent || parent.type !== 'dir') { err += `mkdir: no se puede crear el directorio '${p}': No existe el archivo o el directorio (¿falta -p?)\n`; continue; }
          if (!this.fs.can(this.user, parent, 'w')) { err += `mkdir: no se puede crear el directorio '${p}': Permiso denegado\n`; continue; }
          this.fs.mkdirRaw(abs, this.user.name);
        }
        return { out: '', err: err.trimEnd(), code: err ? 1 : 0 };
      }
      case 'touch': {
        if (!args.length) return fail('touch: falta un operando (el nombre del archivo)');
        for (const p of args) {
          const node = this.fs.get(this.abs(p));
          if (node) { node.mtime = Date.now(); continue; }
          const e = this.writeFile(p, '', true);
          if (e) return fail(e.replace('bash:', 'touch:'));
        }
        return ok('');
      }
      case 'cat': {
        const r = inputOf(args, 'cat');
        return r.err ? fail(r.err) : ok(r.text!);
      }
      case 'head':
      case 'tail': {
        let n = 10;
        const files: string[] = [];
        for (let i = 0; i < args.length; i++) {
          if (args[i] === '-n') { n = parseInt(args[++i] ?? '', 10); }
          else if (/^-\d+$/.test(args[i])) n = parseInt(args[i].slice(1), 10);
          else files.push(args[i]);
        }
        if (Number.isNaN(n)) return fail(`${cmd}: número de líneas no válido`);
        const r = inputOf(files, cmd);
        if (r.err) return fail(r.err);
        const ls = lines(r.text!);
        const sel = cmd === 'head' ? ls.slice(0, n) : ls.slice(Math.max(0, ls.length - n));
        return ok(sel.join('\n') + (sel.length ? '\n' : ''));
      }
      case 'wc': {
        const { flags, rest } = this.parseFlags(args);
        const r = inputOf(rest, 'wc');
        if (r.err) return fail(r.err);
        const t = r.text!;
        const l = (t.match(/\n/g) ?? []).length;
        const w = t.split(/\s+/).filter(Boolean).length;
        const c = new TextEncoder().encode(t).length;
        const name = rest[0] ? ' ' + rest[0] : '';
        if (flags.has('l')) return ok(`${l}${name}\n`);
        if (flags.has('w')) return ok(`${w}${name}\n`);
        if (flags.has('c')) return ok(`${c}${name}\n`);
        return ok(`${l} ${w} ${c}${name}\n`);
      }
      case 'sort': {
        const { flags, rest } = this.parseFlags(args);
        const r = inputOf(rest, 'sort');
        if (r.err) return fail(r.err);
        let ls = lines(r.text!).filter((x, i, a) => !(i === a.length - 1 && x === ''));
        ls = flags.has('n') ? ls.sort((a, b) => parseFloat(a) - parseFloat(b)) : ls.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        if (flags.has('r')) ls.reverse();
        return ok(ls.join('\n') + '\n');
      }
      case 'uniq': {
        const { flags, rest } = this.parseFlags(args);
        const r = inputOf(rest, 'uniq');
        if (r.err) return fail(r.err);
        const ls = lines(r.text!);
        const out: { v: string; c: number }[] = [];
        for (const x of ls) {
          if (out.length && out[out.length - 1].v === x) out[out.length - 1].c++;
          else out.push({ v: x, c: 1 });
        }
        return ok(out.map((o) => (flags.has('c') ? `${String(o.c).padStart(7)} ${o.v}` : o.v)).join('\n') + '\n');
      }
      case 'grep': {
        const { flags, rest } = this.parseFlags(args);
        if (!rest.length) return fail('grep: falta el patrón. Uso: grep [opciones] patrón [archivo]', 2);
        const [pattern, ...files] = rest;
        let re: RegExp;
        try { re = new RegExp(pattern, flags.has('i') ? 'i' : ''); } catch { return fail(`grep: patrón no válido: ${pattern}`, 2); }
        const matchLines = (text: string, prefix: string) => {
          const res: string[] = [];
          lines(text).forEach((l, idx) => {
            if (re.test(l) !== flags.has('v')) res.push(prefix + (flags.has('n') ? `${idx + 1}:` : '') + l);
          });
          return res;
        };
        let results: string[] = [];
        let err = '';
        if (flags.has('r')) {
          const start = files[0] ?? '.';
          const walk = (path: string) => {
            const node = this.fs.get(path);
            if (!node || !this.fs.can(this.user, node, 'r')) { err += `grep: ${path}: Permiso denegado\n`; return; }
            if (node.type === 'file') results.push(...matchLines(node.content ?? '', path + ':'));
            else for (const k of node.children!.values()) walk((path === '/' ? '' : path) + '/' + k.name);
          };
          walk(this.abs(start));
        } else if (!files.length) {
          if (stdin === null) return fail('grep: falta el archivo donde buscar (o una tubería con texto)', 2);
          results = matchLines(stdin, '');
        } else {
          for (const f of files) {
            const r = this.readFile(f, 'grep');
            if (r.err) { err += r.err + '\n'; continue; }
            results.push(...matchLines(r.content!, files.length > 1 ? f + ':' : ''));
          }
        }
        if (flags.has('c')) return { out: results.length + '\n', err: err.trimEnd(), code: results.length ? 0 : 1 };
        return { out: results.join('\n') + (results.length ? '\n' : ''), err: err.trimEnd(), code: err ? 2 : results.length ? 0 : 1 };
      }
      case 'find': {
        let start = '.';
        let name: RegExp | null = null;
        let type: string | null = null;
        let i = 0;
        if (args[0] && !args[0].startsWith('-')) { start = args[0]; i = 1; }
        for (; i < args.length; i++) {
          if (args[i] === '-name') name = globToRegex(args[++i] ?? '');
          else if (args[i] === '-iname') name = new RegExp(globToRegex(args[++i] ?? '').source, 'i');
          else if (args[i] === '-type') type = args[++i] ?? null;
          else return fail(`find: predicado desconocido '${args[i]}'. El simulador admite -name, -iname y -type`);
        }
        const root = this.fs.get(this.abs(start));
        if (!root) return fail(`find: '${start}': No existe el archivo o el directorio`);
        const res: string[] = [];
        let err = '';
        const walk = (n: VNode, path: string) => {
          const typeOk = !type || (type === 'f' && n.type === 'file') || (type === 'd' && n.type === 'dir');
          if (typeOk && (!name || name.test(n.name || '/'))) res.push(path);
          if (n.type === 'dir') {
            if (!this.fs.can(this.user, n, 'r')) { err += `find: '${path}': Permiso denegado\n`; return; }
            for (const k of [...n.children!.values()].sort((a, b) => a.name.localeCompare(b.name))) walk(k, (path === '/' ? '' : path) + '/' + k.name);
          }
        };
        walk(root, start === '/' ? '/' : start.replace(/\/$/, ''));
        return { out: res.join('\n') + (res.length ? '\n' : ''), err: err.trimEnd(), code: err ? 1 : 0 };
      }
      case 'cp':
      case 'mv': {
        const { flags, rest } = this.parseFlags(args);
        if (rest.length < 2) return fail(`${cmd}: falta el destino. Uso: ${cmd} origen destino`);
        const [src, dst] = rest;
        const sAbs = this.abs(src);
        const sNode = this.fs.get(sAbs);
        if (!sNode) return fail(`${cmd}: no se puede efectuar stat sobre '${src}': No existe el archivo o el directorio`);
        if (cmd === 'cp' && sNode.type === 'dir' && !flags.has('r')) return fail(`cp: -r no especificado; se omite el directorio '${src}'`);
        if (!this.fs.can(this.user, sNode, 'r')) return fail(`${cmd}: no se puede abrir '${src}' para lectura: Permiso denegado`);
        let dAbs = this.abs(dst);
        const dNode = this.fs.get(dAbs);
        if (dNode?.type === 'dir') dAbs = (dAbs === '/' ? '' : dAbs) + '/' + sNode.name;
        const { parent, name } = this.fs.parentOf(dAbs);
        if (!parent || parent.type !== 'dir') return fail(`${cmd}: no se puede crear '${dst}': No existe el archivo o el directorio`);
        if (!this.fs.can(this.user, parent, 'w')) return fail(`${cmd}: no se puede crear '${dst}': Permiso denegado`);
        if (cmd === 'mv') {
          const sp = this.fs.parentOf(sAbs);
          if (!this.fs.can(this.user, sp.parent!, 'w')) return fail(`mv: no se puede mover '${src}': Permiso denegado`);
          if (dAbs.startsWith(sAbs + '/')) return fail(`mv: no se puede mover '${src}' a un subdirectorio de sí mismo`);
          sp.parent!.children!.delete(sp.name);
          sNode.name = name;
          parent.children!.set(name, sNode);
        } else {
          const clone = (n: VNode, newName: string): VNode => ({ ...n, name: newName, owner: this.user.name, group: this.user.name, children: n.children ? new Map([...n.children].map(([k, v]) => [k, clone(v, k)])) : undefined, mtime: Date.now() });
          parent.children!.set(name, clone(sNode, name));
        }
        return ok('');
      }
      case 'rm':
      case 'rmdir': {
        const { flags, rest } = this.parseFlags(args);
        if (!rest.length) return fail(`${cmd}: falta un operando`);
        let err = '';
        for (const p of rest) {
          const abs = this.abs(p);
          const node = this.fs.get(abs);
          if (!node) { if (!flags.has('f')) err += `${cmd}: no se puede borrar '${p}': No existe el archivo o el directorio\n`; continue; }
          if (abs === '/' || abs === this.home) { err += `${cmd}: el simulador se niega a borrar '${p}' (protección de práctica)\n`; continue; }
          if (cmd === 'rm' && node.type === 'dir' && !flags.has('r')) { err += `rm: no se puede borrar '${p}': Es un directorio (usa -r)\n`; continue; }
          if (cmd === 'rmdir' && (node.type !== 'dir' || node.children!.size)) { err += `rmdir: no se pudo borrar '${p}': ${node.type !== 'dir' ? 'No es un directorio' : 'El directorio no está vacío'}\n`; continue; }
          const { parent, name } = this.fs.parentOf(abs);
          if (!this.fs.can(this.user, parent!, 'w')) { err += `${cmd}: no se puede borrar '${p}': Permiso denegado\n`; continue; }
          if (this.cwd === abs || this.cwd.startsWith(abs + '/')) { this.cwd = parent === this.fs.root ? '/' : abs.slice(0, abs.lastIndexOf('/')) || '/'; }
          parent!.children!.delete(name);
        }
        return { out: '', err: err.trimEnd(), code: err ? 1 : 0 };
      }
      case 'chmod': {
        if (args.length < 2) return fail('chmod: falta un operando. Uso: chmod modo archivo (ej. chmod 644 notas.txt)');
        const [mode, ...files] = args;
        for (const f of files) {
          const node = this.fs.get(this.abs(f));
          if (!node) return fail(`chmod: no se puede acceder a '${f}': No existe el archivo o el directorio`);
          if (node.owner !== this.user.name && this.user.uid !== 0) return fail(`chmod: cambiando los permisos de '${f}': Operación no permitida (solo el propietario puede hacerlo)`);
          if (/^[0-7]{3}$/.test(mode)) node.mode = parseInt(mode, 8);
          else {
            const m = mode.match(/^([ugoa]*)([+\-=])([rwx]+)$/);
            if (!m) return fail(`chmod: modo no válido: '${mode}'. Ejemplos válidos: 644, 755, u+x, go-w`);
            const who = m[1] || 'a';
            let bits = 0;
            for (const p of m[3]) bits |= p === 'r' ? 4 : p === 'w' ? 2 : 1;
            let mask = 0;
            for (const w of who) {
              if (w === 'u' || w === 'a') mask |= bits << 6;
              if (w === 'g' || w === 'a') mask |= bits << 3;
              if (w === 'o' || w === 'a') mask |= bits;
            }
            if (m[2] === '+') node.mode |= mask;
            else if (m[2] === '-') node.mode &= ~mask;
            else {
              let clear = 0;
              for (const w of who) { if (w === 'u' || w === 'a') clear |= 0o700; if (w === 'g' || w === 'a') clear |= 0o070; if (w === 'o' || w === 'a') clear |= 0o007; }
              node.mode = (node.mode & ~clear) | mask;
            }
          }
        }
        return ok('');
      }
      case 'ps': {
        const all = args.includes('aux') || args.includes('-e') || args.includes('-ef');
        const procs = [
          ['root', 1, 'init (sistema de arranque)'],
          ['root', 412, 'sshd: servidor de acceso remoto'],
          ['root', 530, 'cron: tareas programadas'],
          ['www-data', 777, 'nginx: servidor web'],
          ['estudiante', 1200, 'bash'],
          ['estudiante', 1301, 'ps ' + args.join(' ')],
        ] as const;
        const shown = all ? procs : procs.filter((p) => p[0] === 'estudiante');
        return ok(`USUARIO    PID  COMANDO\n` + shown.map((p) => `${p[0].padEnd(10)} ${String(p[1]).padStart(4)}  ${p[2]}`).join('\n') + '\n');
      }
      case 'sudo': return fail('sudo: deshabilitado en el simulador. Practicamos como usuario sin privilegios (principio de mínimo privilegio). Escribe "man sudo" para saber qué hace en un Linux real.');
      case 'help': return ok('Comandos disponibles en este simulador:\n' + Object.keys(COMMAND_DOCS).sort().join('  ') + '\n\nUsa "man comando" para una explicación, o "explain <línea>" para descomponer un comando.\n');
      case 'man': {
        if (!args[0]) return fail('¿Qué página del manual quieres? Ejemplo: man ls');
        const d = COMMAND_DOCS[args[0]];
        if (!d) return fail(`No hay entrada de manual para ${args[0]} en el simulador.`);
        let s = `${d.name.toUpperCase()} — ${d.summary}\n\nSignificado: ${d.meaning}\nUso: ${d.usage}\n`;
        if (d.options) s += '\nOpciones:\n' + Object.entries(d.options).map(([k, v]) => `  ${k.padEnd(8)} ${v}`).join('\n') + '\n';
        s += '\nEjemplos:\n' + d.examples.map((e) => '  $ ' + e).join('\n') + '\n';
        if (d.security) s += `\nEn ciberseguridad: ${d.security}\n`;
        return ok(s);
      }
      case 'explain': return ok(explainLine(args.join(' ')));
      case 'exit': return ok('Esta terminal es simulada: no hay sesión que cerrar. Usa el botón «Reiniciar» para empezar de nuevo.\n');
      default: {
        const hint = suggest(cmd);
        return fail(`bash: ${cmd}: orden no encontrada${hint ? `\n¿Quisiste decir «${hint}»?` : ''}\n(Escribe "help" para ver los comandos del simulador.)`, 127);
      }
    }
  }
}

function suggest(cmd: string): string | null {
  const names = Object.keys(COMMAND_DOCS);
  const lower = cmd.toLowerCase();
  if (names.includes(lower)) return lower;
  let best: string | null = null;
  let bestD = 3;
  for (const n of names) {
    const d = levenshtein(lower, n);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Descompone una línea de comando y explica cada componente. */
export function explainLine(line: string): string {
  if (!line.trim()) return 'Uso: explain <comando completo>. Ejemplo: explain ls -la /etc\n';
  let tokens: Token[];
  try { tokens = tokenize(line, {}); } catch (e) { return 'No pude analizarlo: ' + (e as Error).message + '\n'; }
  const out: string[] = [`Analizando: ${line}`, ''];
  let expectCmd = true;
  let doc: (typeof COMMAND_DOCS)[string] | undefined;
  for (const t of tokens) {
    if (t.kind === 'op') {
      const m: Record<string, string> = {
        '|': 'TUBERÍA: la salida del comando de la izquierda se entrega como entrada al de la derecha.',
        '>': 'REDIRECCIÓN: guarda la salida en un archivo, reemplazando su contenido.',
        '>>': 'REDIRECCIÓN: agrega la salida al final del archivo, sin borrar lo anterior.',
        ';': 'SEPARADOR: ejecuta un comando y después el siguiente.',
        '&&': 'Y LÓGICO: ejecuta el siguiente comando solo si el anterior terminó bien.',
      };
      out.push(`  ${t.value.padEnd(14)} → ${m[t.value]}`);
      expectCmd = t.value !== '>' && t.value !== '>>';
      continue;
    }
    if (expectCmd) {
      doc = COMMAND_DOCS[t.value];
      out.push(`  ${t.value.padEnd(14)} → COMANDO: ${doc ? doc.summary + ' (' + doc.meaning + ')' : 'desconocido en el simulador'}`);
      expectCmd = false;
    } else if (t.value.startsWith('-') && !t.quoted) {
      const opt = doc?.options?.[t.value];
      if (opt) out.push(`  ${t.value.padEnd(14)} → OPCIÓN: ${opt}`);
      else {
        const parts = [...t.value.slice(1)].map((c) => `-${c}: ${doc?.options?.['-' + c] ?? 'opción (ver man)'}`);
        out.push(`  ${t.value.padEnd(14)} → OPCIONES combinadas: ${parts.join('; ')}`);
      }
    } else {
      const kind = t.value.startsWith('/') ? 'ruta ABSOLUTA (empieza en la raíz /)' : t.value.includes('/') || t.value.startsWith('.') ? 'ruta RELATIVA (parte desde la carpeta actual)' : 'ARGUMENTO: dato sobre el que actúa el comando';
      out.push(`  ${t.value.padEnd(14)} → ${kind}`);
    }
  }
  return out.join('\n') + '\n';
}
