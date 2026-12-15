/**
 * Repertorio de aperturas: ideas antes que variantes.
 * Cada apertura trae una línea principal corta con la idea de cada jugada.
 * Los tests verifican que todas las jugadas sean legales.
 */
import type { Color } from '../chess/util';

export interface OpeningMove { san: string; idea: string }
export interface Opening {
  id: string;
  name: string;
  side: Color; // bando que la juega el alumno
  family: string;
  summary: string;
  ideas: string[];
  pawnPlan: string;
  traps?: string;
  moves: OpeningMove[];
}

export const OPENINGS: Opening[] = [
  {
    id: 'italiana', name: 'Apertura Italiana', side: 'w', family: '1.e4 e5',
    summary: 'Desarrollo rápido, alfil apuntando a f7 (el punto débil del enroque negro) y preparación de d4.',
    ideas: ['Ocupa el centro con e4 y prepara c3 + d4.', 'El alfil de c4 presiona f7.', 'Enroca pronto y lleva la torre a e1.', 'Juego lento con d3 (Giuoco Pianissimo) si quieres estructura sólida.'],
    pawnPlan: 'c3 y d4 para construir un centro de dos peones; si las negras no reaccionan, avanza d5 ganando espacio.',
    traps: 'Cuidado con …Cxe4 y …Ad4 trucos tácticos en el centro; no adelantes Cg5 sin preparación.',
    moves: [
      { san: 'e4', idea: 'Ocupa el centro y abre diagonales a la dama y al alfil de f1.' },
      { san: 'e5', idea: 'Las negras disputan el centro de la misma forma.' },
      { san: 'Nf3', idea: 'Desarrolla atacando el peón de e5.' },
      { san: 'Nc6', idea: 'Defiende e5 desarrollando.' },
      { san: 'Bc4', idea: 'El alfil apunta a f7, la casilla más débil cerca del rey negro.' },
      { san: 'Bc5', idea: 'Las negras copian la idea: su alfil apunta a f2.' },
      { san: 'c3', idea: 'Prepara d4 para ganar el centro y da una casilla de retirada al alfil (c2… vía b3).' },
      { san: 'Nf6', idea: 'Contraataca e4 desarrollando otra pieza.' },
      { san: 'd3', idea: 'Defiende e4 con calma: estructura sólida, d4 llegará más adelante.' },
      { san: 'd6', idea: 'Las negras también refuerzan e5.' },
      { san: 'O-O', idea: 'Rey seguro y la torre se acerca al centro.' },
    ],
  },
  {
    id: 'espanola', name: 'Apertura Española (Ruy López)', side: 'w', family: '1.e4 e5',
    summary: 'Presión duradera sobre el caballo que defiende e5. Una de las aperturas más profundas.',
    ideas: ['Ab5 presiona al defensor de e5.', 'Mantén la tensión: c3 y d4 más tarde.', 'Retira el alfil a a4 y b3 si te persiguen con …a6 y …b5.', 'La torre en e1 apoya e4 y la futura ruptura d4.'],
    pawnPlan: 'c3 + d4 con apoyo de Te1; a veces a4 para atacar la cadena …b5.',
    traps: 'Ojo a la trampa del Arca de Noé: si el alfil se queda en b3 con …c4 y …a6-b5 puede quedar atrapado.',
    moves: [
      { san: 'e4', idea: 'Centro.' },
      { san: 'e5', idea: 'Centro.' },
      { san: 'Nf3', idea: 'Ataca e5.' },
      { san: 'Nc6', idea: 'Defiende e5.' },
      { san: 'Bb5', idea: 'Ataca al defensor de e5. Aún no amenaza ganarlo (Axc6 y Cxe5 se contesta con …Dd4), pero crea presión.' },
      { san: 'a6', idea: 'Pregunta al alfil: ¿cambias o te retiras?' },
      { san: 'Ba4', idea: 'Mantiene la clavada potencial sobre c6.' },
      { san: 'Nf6', idea: 'Contraataca e4.' },
      { san: 'O-O', idea: 'Enroca: si …Cxe4, Te1 recupera el peón con buen juego.' },
      { san: 'Be7', idea: 'Desarrollo sólido preparando el enroque.' },
      { san: 'Re1', idea: 'Defiende e4 y prepara c3 + d4.' },
      { san: 'b5', idea: 'Gana espacio en el flanco de dama empujando al alfil.' },
      { san: 'Bb3', idea: 'El alfil sigue mirando a f7 desde b3.' },
    ],
  },
  {
    id: 'escocesa', name: 'Apertura Escocesa', side: 'w', family: '1.e4 e5',
    summary: 'Abre el centro inmediatamente con d4: juego directo y piezas activas.',
    ideas: ['d4 en la jugada 3 rompe el centro.', 'Tras el cambio, tu caballo domina d4.', 'Desarrollo rápido y ataque a las piezas negras que salen.'],
    pawnPlan: 'Centro abierto: el peón e4 contra nada; busca ventaja de espacio y e5 en el momento justo.',
    moves: [
      { san: 'e4', idea: 'Centro.' },
      { san: 'e5', idea: 'Centro.' },
      { san: 'Nf3', idea: 'Ataca e5.' },
      { san: 'Nc6', idea: 'Defiende e5.' },
      { san: 'd4', idea: 'Rompe el centro: las blancas abren el juego cuanto antes.' },
      { san: 'exd4', idea: 'Las negras aceptan el cambio.' },
      { san: 'Nxd4', idea: 'Recupera el peón con un caballo muy centralizado.' },
      { san: 'Nf6', idea: 'Desarrolla atacando e4.' },
      { san: 'Nxc6', idea: 'Cambia caballos para dejar a las negras con peones doblados y quitarles un defensor del centro.' },
      { san: 'bxc6', idea: 'Las negras recapturan hacia el centro.' },
      { san: 'e5', idea: 'Gana espacio con tiempo atacando el caballo de f6.' },
    ],
  },
  {
    id: 'londres', name: 'Sistema Londres', side: 'w', family: '1.d4',
    summary: 'Un sistema: la misma estructura casi contra todo. Ideal para jugar por ideas.',
    ideas: ['Af4 sale antes de e3 para no encerrarlo.', 'Triángulo de peones c3-d4-e3.', 'Ad3, Cbd2, enroque corto y, a veces, Ce5 con ataque en el flanco de rey.'],
    pawnPlan: 'Estructura c3-d4-e3; rupturas e4 o c4 cuando las piezas estén listas.',
    traps: 'Vigila …Db6 atacando b2: Db3 o Dc1 son respuestas típicas.',
    moves: [
      { san: 'd4', idea: 'Ocupa el centro con el peón defendido por la dama.' },
      { san: 'd5', idea: 'Las negras bloquean.' },
      { san: 'Bf4', idea: 'Saca el alfil ANTES de e3: así no queda encerrado.' },
      { san: 'Nf6', idea: 'Desarrollo natural.' },
      { san: 'e3', idea: 'Refuerza d4 y abre la diagonal del alfil de f1.' },
      { san: 'e6', idea: 'Sólido.' },
      { san: 'Nf3', idea: 'Desarrolla y controla e5.' },
      { san: 'c5', idea: 'Las negras atacan el centro por el flanco.' },
      { san: 'c3', idea: 'Completa el triángulo de peones: d4 queda firme.' },
      { san: 'Nc6', idea: 'Más presión sobre d4.' },
      { san: 'Nbd2', idea: 'Desarrolla sin bloquear el peón de c.' },
      { san: 'Bd6', idea: 'Las negras ofrecen cambiar el alfil bueno de las blancas.' },
      { san: 'Bg3', idea: 'Mantiene el alfil: si …Axg3, hxg3 abre la columna h.' },
    ],
  },
  {
    id: 'gambito-dama', name: 'Gambito de Dama', side: 'w', family: '1.d4 d5',
    summary: 'c4 ataca la base del centro negro. No es un gambito real: el peón suele recuperarse.',
    ideas: ['c4 desafía a d5.', 'Si …dxc4, e3 y Axc4 recuperan el peón con buen centro.', 'Presión en la columna c y la clavada Ag5.'],
    pawnPlan: 'Cambiar c4 por d5 para quedarse con más centro; el ataque de minorías (b4-b5) en estructuras de Carlsbad.',
    moves: [
      { san: 'd4', idea: 'Centro.' },
      { san: 'd5', idea: 'Centro.' },
      { san: 'c4', idea: 'Ataca d5 con un peón lateral para conseguir el centro.' },
      { san: 'e6', idea: 'Gambito de Dama Rehusado: las negras mantienen d5.' },
      { san: 'Nc3', idea: 'Más presión sobre d5.' },
      { san: 'Nf6', idea: 'Defiende d5.' },
      { san: 'Bg5', idea: 'Clava el caballo que defiende d5.' },
      { san: 'Be7', idea: 'Deshace la clavada.' },
      { san: 'e3', idea: 'Abre el alfil de f1 y refuerza d4.' },
      { san: 'O-O', idea: 'Rey seguro.' },
      { san: 'Nf3', idea: 'Desarrollo completo del flanco de rey.' },
    ],
  },
  {
    id: 'siciliana', name: 'Defensa Siciliana', side: 'b', family: '1.e4 c5',
    summary: 'Respuesta desequilibrada a 1.e4: las negras cambian un peón lateral por uno central.',
    ideas: ['…c5 controla d4 sin simetría.', 'Tras …cxd4 tienes mayoría central (peones d y e).', 'La columna c semiabierta es tu autopista de contraataque.'],
    pawnPlan: '…d6 y …e6 o …e5; ruptura …d5 cuando sea posible; presión por la columna c y …b5.',
    traps: 'En la Najdorf y similares, vigila los sacrificios blancos en e6 y d5.',
    moves: [
      { san: 'e4', idea: 'Las blancas ocupan el centro.' },
      { san: 'c5', idea: 'Controla d4 con un peón lateral: desequilibrio desde la primera jugada.' },
      { san: 'Nf3', idea: 'Prepara d4.' },
      { san: 'd6', idea: 'Controla e5 y abre el alfil de c8.' },
      { san: 'd4', idea: 'Las blancas abren el centro.' },
      { san: 'cxd4', idea: 'Cambias un peón lateral por uno central: te quedan dos centrales contra uno.' },
      { san: 'Nxd4', idea: 'Recuperan el peón con un caballo centralizado.' },
      { san: 'Nf6', idea: 'Ataca e4 con tiempo.' },
      { san: 'Nc3', idea: 'Defiende e4.' },
      { san: 'a6', idea: 'Najdorf: controla b5 y prepara …e5 o …b5.' },
    ],
  },
  {
    id: 'francesa', name: 'Defensa Francesa', side: 'b', family: '1.e4 e6',
    summary: 'Sólida: …e6 y …d5 atacan e4. A cambio, el alfil de c8 queda algo encerrado.',
    ideas: ['…d5 discute e4 inmediatamente.', 'Si las blancas avanzan e5, ataca la cadena por la base con …c5 y …f6.', 'El alfil de c8 se activa con …b6 y …Aa6 o tras abrir el juego.'],
    pawnPlan: 'Ataca la cadena d4-e5 con …c5 (base) y …f6 (cabeza).',
    moves: [
      { san: 'e4', idea: 'Centro blanco.' },
      { san: 'e6', idea: 'Prepara …d5 con apoyo.' },
      { san: 'd4', idea: 'Centro completo.' },
      { san: 'd5', idea: 'Desafía e4.' },
      { san: 'e5', idea: 'Variante del avance: las blancas ganan espacio.' },
      { san: 'c5', idea: 'Ataca la base de la cadena (d4).' },
      { san: 'c3', idea: 'Las blancas refuerzan d4.' },
      { san: 'Nc6', idea: 'Más presión sobre d4.' },
      { san: 'Nf3', idea: 'Las blancas defienden d4 otra vez.' },
      { san: 'Qb6', idea: 'Tercer atacante sobre d4 y presión a b2.' },
    ],
  },
  {
    id: 'caro-kann', name: 'Defensa Caro-Kann', side: 'b', family: '1.e4 c6',
    summary: 'Como la Francesa, pero con el alfil de c8 libre: sale antes de cerrar con …e6.',
    ideas: ['…c6 prepara …d5 sin encerrar el alfil de c8.', 'Saca el alfil a f5 o g4 antes de …e6.', 'Estructura muy sólida; juego por la columna c y …c5 más tarde.'],
    pawnPlan: 'Cadena c6-d5-e6 tras sacar el alfil; ruptura …c5.',
    moves: [
      { san: 'e4', idea: 'Centro blanco.' },
      { san: 'c6', idea: 'Prepara …d5 manteniendo libre la diagonal del alfil de c8.' },
      { san: 'd4', idea: 'Centro.' },
      { san: 'd5', idea: 'Desafía e4.' },
      { san: 'Nc3', idea: 'Defiende e4.' },
      { san: 'dxe4', idea: 'Cambia en el centro.' },
      { san: 'Nxe4', idea: 'Recuperan el peón.' },
      { san: 'Bf5', idea: 'El alfil sale ANTES de …e6: la gran diferencia con la Francesa.' },
      { san: 'Ng3', idea: 'Atacan el alfil.' },
      { san: 'Bg6', idea: 'Se retira manteniendo la diagonal.' },
    ],
  },
];

/** Principios universales de apertura (nivel 2). */
export const OPENING_PRINCIPLES = [
  'Controla el centro (e4, d4, e5, d5) con peones y piezas.',
  'Desarrolla caballos y alfiles antes de mover la dama o las torres.',
  'No muevas la misma pieza dos veces sin motivo.',
  'Enroca pronto para poner el rey a salvo y conectar las torres.',
  'No saques la dama demasiado pronto: será perseguida con tiempo.',
  'No hagas demasiadas jugadas de peón; cada una debe tener un propósito.',
  'Ante cada jugada del rival, pregúntate qué amenaza antes de seguir tu plan.',
];
