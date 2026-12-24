/**
 * Nombres de aperturas en español. Se reconocen por la posición (no por el orden
 * de las jugadas), así que también valen las transposiciones. Las jugadas van en
 * notación inglesa porque es la que usa chess.js; la app las muestra traducidas.
 */
import { Chess } from 'chess.js';
import { START_FEN } from './util';

/** [nombre, jugadas, id en el repertorio de la app (si lo hay)] */
const LIST: [string, string, string?][] = [
  ['Apertura de peón de rey', 'e4'],
  ['Apertura de peón de dama', 'd4'],
  ['Apertura Inglesa', 'c4'],
  ['Apertura Réti', 'Nf3'],
  ['Apertura Bird', 'f4'],
  ['Apertura Larsen', 'b3'],
  ['Apertura Polaca', 'b4'],
  ['Ataque Grob', 'g4'],
  ['Juego abierto', 'e4 e5'],
  ['Apertura del caballo de rey', 'e4 e5 Nf3'],
  ['Defensa Petrov', 'e4 e5 Nf3 Nf6'],
  ['Defensa Philidor', 'e4 e5 Nf3 d6'],
  ['Gambito letón', 'e4 e5 Nf3 f5'],
  ['Apertura Italiana', 'e4 e5 Nf3 Nc6 Bc4', 'italiana'],
  ['Italiana: Giuoco piano', 'e4 e5 Nf3 Nc6 Bc4 Bc5', 'italiana'],
  ['Italiana: Gambito Evans', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'italiana'],
  ['Italiana: Defensa de los dos caballos', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 'italiana'],
  ['Dos caballos: ataque con Cg5', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5', 'italiana'],
  ['Italiana: Defensa húngara', 'e4 e5 Nf3 Nc6 Bc4 Be7', 'italiana'],
  ['Apertura Española', 'e4 e5 Nf3 Nc6 Bb5', 'espanola'],
  ['Española: Defensa Berlinesa', 'e4 e5 Nf3 Nc6 Bb5 Nf6', 'espanola'],
  ['Española: Variante Morphy', 'e4 e5 Nf3 Nc6 Bb5 a6', 'espanola'],
  ['Española: Variante del cambio', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6', 'espanola'],
  ['Española cerrada', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', 'espanola'],
  ['Apertura Escocesa', 'e4 e5 Nf3 Nc6 d4', 'escocesa'],
  ['Escocesa', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'escocesa'],
  ['Gambito escocés', 'e4 e5 Nf3 Nc6 d4 exd4 Bc4', 'escocesa'],
  ['Apertura de los tres caballos', 'e4 e5 Nf3 Nc6 Nc3'],
  ['Apertura de los cuatro caballos', 'e4 e5 Nf3 Nc6 Nc3 Nf6'],
  ['Apertura Ponziani', 'e4 e5 Nf3 Nc6 c3'],
  ['Gambito de rey', 'e4 e5 f4'],
  ['Gambito de rey aceptado', 'e4 e5 f4 exf4'],
  ['Gambito de rey rehusado', 'e4 e5 f4 Bc5'],
  ['Apertura Vienesa', 'e4 e5 Nc3'],
  ['Apertura del alfil', 'e4 e5 Bc4'],
  ['Gambito del centro', 'e4 e5 d4 exd4'],
  ['Ataque prematuro de dama', 'e4 e5 Qh5'],
  ['Ataque prematuro de dama', 'e4 e5 Bc4 Nc6 Qh5'],
  ['Ataque prematuro de dama', 'e4 e5 Qf3'],
  ['Defensa Siciliana', 'e4 c5', 'siciliana'],
  ['Siciliana abierta', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4', 'siciliana'],
  ['Siciliana abierta', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4', 'siciliana'],
  ['Siciliana abierta', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4', 'siciliana'],
  ['Siciliana Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'siciliana'],
  ['Siciliana Dragón', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'siciliana'],
  ['Siciliana Scheveningen', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6', 'siciliana'],
  ['Siciliana clásica', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6', 'siciliana'],
  ['Siciliana Sveshnikov', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5', 'siciliana'],
  ['Siciliana Taimanov', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6', 'siciliana'],
  ['Siciliana Kan', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6', 'siciliana'],
  ['Siciliana Alapin', 'e4 c5 c3', 'siciliana'],
  ['Siciliana cerrada', 'e4 c5 Nc3', 'siciliana'],
  ['Siciliana: ataque Grand Prix', 'e4 c5 Nc3 Nc6 f4', 'siciliana'],
  ['Siciliana: gambito Smith-Morra', 'e4 c5 d4 cxd4 c3', 'siciliana'],
  ['Siciliana Rossolimo', 'e4 c5 Nf3 Nc6 Bb5', 'siciliana'],
  ['Siciliana: variante Moscú', 'e4 c5 Nf3 d6 Bb5+', 'siciliana'],
  ['Defensa Francesa', 'e4 e6', 'francesa'],
  ['Francesa', 'e4 e6 d4 d5', 'francesa'],
  ['Francesa: variante del avance', 'e4 e6 d4 d5 e5', 'francesa'],
  ['Francesa: variante del cambio', 'e4 e6 d4 d5 exd5', 'francesa'],
  ['Francesa Tarrasch', 'e4 e6 d4 d5 Nd2', 'francesa'],
  ['Francesa Winawer', 'e4 e6 d4 d5 Nc3 Bb4', 'francesa'],
  ['Francesa clásica', 'e4 e6 d4 d5 Nc3 Nf6', 'francesa'],
  ['Francesa Rubinstein', 'e4 e6 d4 d5 Nc3 dxe4', 'francesa'],
  ['Defensa Caro-Kann', 'e4 c6', 'caro-kann'],
  ['Caro-Kann', 'e4 c6 d4 d5', 'caro-kann'],
  ['Caro-Kann: variante del avance', 'e4 c6 d4 d5 e5', 'caro-kann'],
  ['Caro-Kann: variante del cambio', 'e4 c6 d4 d5 exd5 cxd5', 'caro-kann'],
  ['Caro-Kann clásica', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 'caro-kann'],
  ['Caro-Kann: dos caballos', 'e4 c6 Nc3 d5 Nf3', 'caro-kann'],
  ['Defensa Escandinava', 'e4 d5'],
  ['Escandinava: Dxd5', 'e4 d5 exd5 Qxd5'],
  ['Defensa Alekhine', 'e4 Nf6'],
  ['Defensa Pirc', 'e4 d6 d4 Nf6 Nc3 g6'],
  ['Defensa Moderna', 'e4 g6'],
  ['Defensa Owen', 'e4 b6'],
  ['Defensa Nimzowitsch', 'e4 Nc6'],
  ['Juego cerrado', 'd4 d5'],
  ['Gambito de Dama', 'd4 d5 c4', 'gambito-dama'],
  ['Gambito de Dama aceptado', 'd4 d5 c4 dxc4', 'gambito-dama'],
  ['Gambito de Dama rehusado', 'd4 d5 c4 e6', 'gambito-dama'],
  ['Gambito de Dama rehusado', 'd4 d5 c4 e6 Nc3 Nf6', 'gambito-dama'],
  ['Defensa Tarrasch', 'd4 d5 c4 e6 Nc3 c5', 'gambito-dama'],
  ['Defensa Eslava', 'd4 d5 c4 c6', 'gambito-dama'],
  ['Defensa Semieslava', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6', 'gambito-dama'],
  ['Contragambito Albin', 'd4 d5 c4 e5', 'gambito-dama'],
  ['Defensa Chigorin', 'd4 d5 c4 Nc6', 'gambito-dama'],
  ['Sistema Londres', 'd4 d5 Bf4', 'londres'],
  ['Sistema Londres', 'd4 Nf6 Bf4', 'londres'],
  ['Sistema Londres', 'd4 d5 Nf3 Nf6 Bf4', 'londres'],
  ['Sistema Londres', 'd4 Nf6 Nf3 d5 Bf4', 'londres'],
  ['Sistema Colle', 'd4 d5 Nf3 Nf6 e3'],
  ['Gambito Blackmar-Diemer', 'd4 d5 e4'],
  ['Defensas indias', 'd4 Nf6'],
  ['Ataque Trompowsky', 'd4 Nf6 Bg5'],
  ['Defensa Nimzoindia', 'd4 Nf6 c4 e6 Nc3 Bb4'],
  ['Defensa India de dama', 'd4 Nf6 c4 e6 Nf3 b6'],
  ['Defensa Bogoindia', 'd4 Nf6 c4 e6 Nf3 Bb4+'],
  ['Apertura Catalana', 'd4 Nf6 c4 e6 g3'],
  ['Defensa India de rey', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6'],
  ['Defensa Grünfeld', 'd4 Nf6 c4 g6 Nc3 d5'],
  ['Defensa Benoni', 'd4 Nf6 c4 c5 d5'],
  ['Gambito Benko', 'd4 Nf6 c4 c5 d5 b5'],
  ['Gambito Budapest', 'd4 Nf6 c4 e5'],
  ['Defensa India antigua', 'd4 Nf6 c4 d6'],
  ['Defensa Holandesa', 'd4 f5'],
  ['Inglesa simétrica', 'c4 c5'],
  ['Inglesa: siciliana invertida', 'c4 e5'],
  ['Ataque indio de rey', 'e4 e6 d3'],
  ['Ataque indio de rey', 'Nf3 d5 g3'],
];

export interface OpeningName { name: string; ply: number; repId?: string }

const keyOf = (fen: string) => fen.split(' ').slice(0, 3).join(' ');
let table: Map<string, { name: string; repId?: string }> | null = null;

function build() {
  table = new Map();
  for (const [name, moves, repId] of LIST) {
    const c = new Chess();
    for (const s of moves.split(' ')) c.move(s);
    table.set(keyOf(c.fen()), { name, repId });
  }
  return table;
}

/** Todas las secuencias (para las pruebas). */
export const OPENING_LINES = LIST;

/** La apertura de una partida: el último nombre reconocido en sus primeras 30 jugadas. */
export function openingOf(startFen: string, sans: string[]): OpeningName | null {
  if (keyOf(startFen) !== keyOf(START_FEN)) return null;
  const t = table ?? build();
  const c = new Chess();
  let found: OpeningName | null = null;
  for (let i = 0; i < Math.min(sans.length, 30); i++) {
    try { c.move(sans[i]); } catch { break; }
    const hit = t.get(keyOf(c.fen()));
    if (hit) found = { name: hit.name, ply: i + 1, repId: hit.repId };
  }
  return found;
}

/** La familia de la apertura («Española: Variante Morphy» → «Apertura Española»), para las estadísticas. */
export function openingFamily(name: string): string {
  const base = name.split(':')[0].trim();
  const fam: [RegExp, string][] = [[/^Siciliana|^Defensa Siciliana/, 'Defensa Siciliana'], [/^Francesa|^Defensa Francesa/, 'Defensa Francesa'], [/^Caro-Kann|^Defensa Caro-Kann/, 'Defensa Caro-Kann'], [/^Española|^Apertura Española/, 'Apertura Española'], [/^Italiana|^Apertura Italiana|^Dos caballos/, 'Apertura Italiana'], [/^Escocesa|^Apertura Escocesa|^Gambito escocés/, 'Apertura Escocesa'], [/^Gambito de Dama|^Defensa (Eslava|Semieslava|Tarrasch|Chigorin)|^Contragambito Albin/, 'Gambito de Dama'], [/^Escandinava|^Defensa Escandinava/, 'Defensa Escandinava'], [/^Gambito de rey/, 'Gambito de rey'], [/^Inglesa|^Apertura Inglesa/, 'Apertura Inglesa']];
  for (const [re, f] of fam) if (re.test(base)) return f;
  return base;
}
