/**
 * Lenguaje hablado: convertir jugadas a palabras y entender jugadas dictadas en español.
 * La legalidad siempre la decide chess.js: una frase solo se convierte en jugada si
 * corresponde a exactamente una jugada legal.
 */
import { Chess, type Move } from 'chess.js';

const PIECE_WORD: Record<string, string> = { K: 'rey', Q: 'dama', R: 'torre', B: 'alfil', N: 'caballo' };
const PROMO_WORD: Record<string, string> = { Q: 'dama', R: 'torre', B: 'alfil', N: 'caballo' };

/** "Nxf7+" → "caballo toma f7, jaque". */
export function sanToSpeech(san: string): string {
  const s = san.trim();
  const check = s.endsWith('#') ? ', jaque mate' : s.endsWith('+') ? ', jaque' : '';
  const core = s.replace(/[+#!?]/g, '');
  if (core === 'O-O') return 'enroque corto' + check;
  if (core === 'O-O-O') return 'enroque largo' + check;
  const m = core.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?$/);
  if (!m) return s;
  const [, piece, fileFrom, , capture, to, promo] = m;
  const who = piece ? PIECE_WORD[piece] : capture && fileFrom ? `peón de ${fileFrom}` : 'peón';
  const verb = capture ? ' toma ' : ' a ';
  const tail = promo ? ` y corona ${PROMO_WORD[promo]}` : '';
  return who + (piece || capture ? verb : ' ') + to + tail + check;
}

/** Sustituye cada [[SAN]] del texto por su forma hablada. */
export function speakableText(text: string): string {
  return text.replace(/\[\[([^\]]+)\]\]/g, (_, s: string) => sanToSpeech(s)).replace(/\*\*/g, '');
}

const NUM: Record<string, string> = { uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8' };
const LETTER: Record<string, string> = { a: 'a', be: 'b', b: 'b', ce: 'c', c: 'c', de: 'd', d: 'd', e: 'e', efe: 'f', f: 'f', ge: 'g', g: 'g', hache: 'h', h: 'h' };
const PIECE_OF: Record<string, string> = { peon: 'p', caballo: 'n', alfil: 'b', torre: 'r', dama: 'q', reina: 'q', rey: 'k' };

const strip = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!,.;:]/g, ' ');

/** Extrae las casillas nombradas en orden ("e4", "e 4", "e cuatro", "hache 5"). */
export function spokenSquares(text: string): string[] {
  const words = strip(text).split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const glued = w.match(/^([a-h])([1-8])$/);
    if (glued) { out.push(glued[1] + glued[2]); continue; }
    const next = words[i + 1];
    if (LETTER[w] && next && (NUM[next] || /^[1-8]$/.test(next))) {
      out.push(LETTER[w] + (NUM[next] ?? next));
      i++;
    }
  }
  return out;
}

export type SpokenMove = { kind: 'move'; san: string } | { kind: 'ambiguous'; options: string[] } | { kind: 'illegal'; reason: string } | { kind: 'none' };

const COMMAND = /\b(juega|juego|jugar|mueve|muevo|mover|pon|lleva|llevo|enroca|enroco|enroque|come|como|toma|tomo|captura|capturo|corona|corono)\b/;

/** Interpreta una frase como jugada. Solo devuelve 'move' si hay exactamente una jugada legal que encaja. */
export function parseSpokenMove(fen: string, text: string): SpokenMove {
  const t = strip(text);
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true }) as Move[];
  const squares = spokenSquares(text);
  const isCommand = COMMAND.test(t);
  const shortPhrase = t.split(/\s+/).filter(Boolean).length <= 5;
  if (/\benroque\b|\benroc/.test(t)) {
    const wantLong = /\blargo\b/.test(t);
    const wantShort = /\bcorto\b/.test(t);
    const opts = legal.filter((m) => (m.san.startsWith('O-O-O') ? wantLong || !wantShort : m.san.startsWith('O-O') ? wantShort || !wantLong : false));
    if (opts.length === 1) return { kind: 'move', san: opts[0].san };
    if (opts.length > 1) return { kind: 'ambiguous', options: opts.map((m) => m.san) };
    return { kind: 'illegal', reason: 'Ahora no puedes enrocar.' };
  }
  if (!squares.length || (!isCommand && !shortPhrase)) return { kind: 'none' };
  let promo: string | undefined;
  if (/\bcoron/.test(t)) {
    const w = t.match(/coron\w*\s+(?:a\s+|en\s+)?(\w+)/)?.[1];
    promo = w && ['caballo', 'torre', 'alfil'].includes(w) ? PIECE_OF[w] : 'q';
  }
  // la pieza nombrada tras «corona» es la de la coronación, no la que se mueve
  const mover = t.replace(/coron\w*\s+(?:a\s+|en\s+)?\w+/, ' ');
  let piece: string | undefined;
  for (const [w, p] of Object.entries(PIECE_OF)) if (new RegExp(`\\b${w}\\b`).test(mover)) { piece = p; break; }
  const capture = /\b(come|como|toma|tomo|captura|capturo|por)\b/.test(t);
  let opts = legal;
  if (squares.length >= 2) opts = opts.filter((m) => m.from === squares[0] && m.to === squares[1]);
  else opts = opts.filter((m) => m.to === squares[0]);
  if (piece && squares.length < 2) opts = opts.filter((m) => m.piece === piece);
  if (capture) { const withCap = opts.filter((m) => m.captured); if (withCap.length) opts = withCap; }
  if (opts.some((m) => m.promotion)) opts = opts.filter((m) => !m.promotion || m.promotion === (promo ?? 'q'));
  if (opts.length === 1) return { kind: 'move', san: opts[0].san };
  if (opts.length > 1) return { kind: 'ambiguous', options: opts.map((m) => m.san) };
  if (!isCommand && !piece) return { kind: 'none' };
  return { kind: 'illegal', reason: `No encuentro una jugada legal${piece ? ' de ' + Object.entries(PIECE_OF).find(([, p]) => p === piece)![0].replace('peon', 'peón') : ''} a ${squares[squares.length - 1]}.` };
}
