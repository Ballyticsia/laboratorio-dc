// Sistema de archivos virtual en memoria. Nada de esto toca el disco real del usuario.

export interface VNode {
  type: 'file' | 'dir';
  name: string;
  owner: string;
  group: string;
  mode: number; // permisos en octal, p. ej. 0o644
  content?: string;
  children?: Map<string, VNode>;
  mtime: number;
}

export interface VUser {
  name: string;
  uid: number;
  groups: string[];
}

export class VFS {
  root: VNode;
  constructor() {
    this.root = dir('', 'root', 'root', 0o755);
  }

  static normalize(cwd: string, path: string, home: string): string {
    let p = path;
    if (p === '~' || p.startsWith('~/')) p = home + p.slice(1);
    const parts = (p.startsWith('/') ? p : cwd + '/' + p).split('/');
    const out: string[] = [];
    for (const part of parts) {
      if (!part || part === '.') continue;
      if (part === '..') out.pop();
      else out.push(part);
    }
    return '/' + out.join('/');
  }

  get(abs: string): VNode | undefined {
    if (abs === '/') return this.root;
    let node: VNode | undefined = this.root;
    for (const part of abs.split('/').filter(Boolean)) {
      if (!node || node.type !== 'dir') return undefined;
      node = node.children!.get(part);
    }
    return node;
  }

  parentOf(abs: string): { parent: VNode | undefined; name: string } {
    const idx = abs.lastIndexOf('/');
    const parentPath = idx <= 0 ? '/' : abs.slice(0, idx);
    return { parent: this.get(parentPath), name: abs.slice(idx + 1) };
  }

  /** Crea (o sobreescribe) un archivo sin comprobar permisos; se usa para preparar escenarios. */
  writeRaw(abs: string, content: string, owner = 'estudiante', mode = 0o644) {
    this.mkdirRaw(abs.slice(0, abs.lastIndexOf('/')) || '/', owner);
    const { parent, name } = this.parentOf(abs);
    parent!.children!.set(name, { type: 'file', name, owner, group: owner, mode, content, mtime: Date.now() });
  }

  mkdirRaw(abs: string, owner = 'estudiante', mode = 0o755) {
    let node = this.root;
    for (const part of abs.split('/').filter(Boolean)) {
      let next = node.children!.get(part);
      if (!next) {
        next = dir(part, owner, owner, mode);
        node.children!.set(part, next);
      }
      node = next;
    }
  }

  /** Comprueba permiso r/w/x de un usuario sobre un nodo, como lo hace Linux. */
  can(user: VUser, node: VNode, perm: 'r' | 'w' | 'x'): boolean {
    if (user.uid === 0) return perm !== 'x' || node.type === 'dir' || (node.mode & 0o111) !== 0;
    const bit = perm === 'r' ? 4 : perm === 'w' ? 2 : 1;
    let shift = 0;
    if (node.owner === user.name) shift = 6;
    else if (user.groups.includes(node.group)) shift = 3;
    return ((node.mode >> shift) & bit) !== 0;
  }

  toJSON(): unknown {
    const ser = (n: VNode): unknown => ({
      t: n.type, n: n.name, o: n.owner, g: n.group, m: n.mode, c: n.content,
      ch: n.children ? [...n.children.values()].map(ser) : undefined,
    });
    return ser(this.root);
  }
}

export function dir(name: string, owner: string, group: string, mode: number): VNode {
  return { type: 'dir', name, owner, group, mode, children: new Map(), mtime: Date.now() };
}

export function modeString(node: VNode): string {
  const chars = 'rwxrwxrwx';
  let s = node.type === 'dir' ? 'd' : '-';
  for (let i = 0; i < 9; i++) s += node.mode & (1 << (8 - i)) ? chars[i] : '-';
  return s;
}

/** Escenario base: un Linux de laboratorio pequeño y totalmente ficticio. */
export function createLabFS(): VFS {
  const fs = new VFS();
  fs.mkdirRaw('/bin', 'root');
  fs.mkdirRaw('/etc', 'root');
  fs.mkdirRaw('/tmp', 'root', 0o777);
  fs.mkdirRaw('/var/log', 'root');
  fs.mkdirRaw('/home/estudiante', 'estudiante', 0o755);
  fs.mkdirRaw('/root', 'root', 0o700);
  fs.writeRaw('/etc/hostname', 'laboratorio\n', 'root');
  fs.writeRaw('/etc/os-release', 'NAME="Cyber Mastery Lab Linux"\nVERSION="1.0 (simulado)"\n', 'root');
  fs.writeRaw('/etc/passwd', 'root:x:0:0:root:/root:/bin/bash\nestudiante:x:1000:1000:Estudiante:/home/estudiante:/bin/bash\nwww-data:x:33:33:Servidor web:/var/www:/usr/sbin/nologin\n', 'root');
  fs.writeRaw('/etc/shadow', 'root:$6$ficticio$xxxxxxxx:19700:0:99999:7:::\nestudiante:$6$ficticio$yyyyyyyy:19700:0:99999:7:::\n', 'root', 0o600);
  fs.writeRaw('/root/secreto.txt', 'Solo root puede leer esto.\n', 'root', 0o600);
  fs.writeRaw('/var/log/auth.log',
    [
      'Dec 15 08:01:12 laboratorio sshd[811]: Accepted password for estudiante from 10.0.0.5 port 50122 ssh2',
      'Dec 15 08:14:40 laboratorio sshd[902]: Failed password for root from 203.0.113.77 port 41000 ssh2',
      'Dec 15 08:14:43 laboratorio sshd[902]: Failed password for root from 203.0.113.77 port 41002 ssh2',
      'Dec 15 08:14:47 laboratorio sshd[902]: Failed password for admin from 203.0.113.77 port 41010 ssh2',
      'Dec 15 08:20:03 laboratorio sudo: estudiante : TTY=pts/0 ; PWD=/home/estudiante ; USER=root ; COMMAND=/usr/bin/apt update',
      'Dec 15 09:02:55 laboratorio sshd[1044]: Accepted publickey for estudiante from 10.0.0.5 port 50300 ssh2',
      '',
    ].join('\n'), 'root', 0o644);
  fs.writeRaw('/home/estudiante/bienvenida.txt',
    'Hola. Estás dentro de una terminal SIMULADA.\nNada de lo que hagas aquí afecta tu computador real.\nPrueba: ls, pwd, cat bienvenida.txt, help\n');
  fs.mkdirRaw('/home/estudiante/documentos');
  fs.writeRaw('/home/estudiante/documentos/notas.txt', 'Linux distingue mayúsculas de minúsculas.\nNotas.txt y notas.txt son archivos distintos.\n');
  fs.writeRaw('/home/estudiante/documentos/lista.txt', 'manzana\npera\nmanzana\nuva\nkiwi\npera\nmanzana\n');
  fs.mkdirRaw('/home/estudiante/proyectos');
  fs.writeRaw('/home/estudiante/.oculto', 'Los archivos que empiezan con punto no aparecen con ls a secas. Usa ls -a.\n');
  return fs;
}
