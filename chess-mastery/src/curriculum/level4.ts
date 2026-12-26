/** Niveles 4 (estrategia), 5 (academia de mate), 6 (finales) y 7 (pensamiento avanzado). */
import { lesson, m, a } from './build';

const QUIET = 'r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/N1PB1N2/PP3PPP/R1BQ1RK1 w - - 0 9';
const FRENCH_ADV = 'r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 3 6';
const OPENFILES = 'r4rk1/pp3ppp/2n1b3/8/8/2N1B3/PP3PPP/R4RK1 w - - 0 15';
// Con …h6 el rey negro tiene una casilla de escape: así Td8 no es mate y la lección trata de la séptima fila.
const SEVENTH = '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - - 0 25';
const OPERA_16 = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16';
const OPERA_13 = '3rkb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 3 13';

export const LEVEL4 = [
  lesson({
    id: 'n4-peor-pieza', level: 4, module: 'estrategia', concept: 'est-plan', requires: ['n3-horquilla'],
    title: 'Hacer un plan: mejora tu peor pieza',
    summary: 'Cuando no hay táctica, busca la pieza que menos trabaja y llévala a una casilla mejor.',
    intuitive: {
      text: 'En un equipo, si un jugador está parado en una esquina, el equipo juega con uno menos. En ajedrez pasa igual: **una pieza que no participa es como no tenerla**.\n\nCuando no sabes qué hacer, pregúntate: **¿cuál es mi peor pieza?** Y luego: **¿dónde estaría mejor y cómo llego allí?**\n\nEn el tablero: el caballo de a3 controla pocas casillas («caballo en la banda, triste andanza»).',
      fen: QUIET, marks: [m('a3', 'hanging'), m('c2', 'target'), m('e3', 'target')], arrows: [a('a3', 'c2', 'alt'), a('c2', 'e3', 'alt')],
    },
    technical: {
      text: 'Un **plan** sencillo y eficaz tiene tres pasos:\n\n1. **Diagnóstico**: cuenta cuántas casillas útiles controla cada pieza (su **movilidad**). La que menos tiene suele ser la peor.\n2. **Destino**: busca una casilla central, segura (que no puedan atacar peones rivales) y desde la que ataque algo.\n3. **Ruta**: planea el camino jugada a jugada, comprobando en cada paso que no dejas nada colgado.\n\nOtras ideas de plan: llevar las torres a columnas abiertas, crear debilidades en el campo rival, cambiar tu pieza mala por una buena del rival.',
      terms: { Movilidad: 'número de jugadas útiles que tiene una pieza.', 'Pieza mala': 'pieza con poca movilidad, normalmente bloqueada por sus propios peones.', 'Puesto avanzado': 'casilla protegida por tu peón que ningún peón rival puede atacar.' },
    },
    demo: {
      fen: QUIET, intro: 'El caballo de a3 hace un viaje hacia el centro.',
      moves: [
        { san: 'Nc2', text: 'Primer paso: el caballo sale de la banda. Desde c2 vigila d4 y e3.', arrows: [a('c2', 'e3', 'alt')] },
        { san: 'Bd6', text: 'Las negras también mejoran su alfil hacia una diagonal más activa.' },
        { san: 'Re1', text: 'La torre va a la columna e, preparando e4 en el futuro.' },
        { san: 'Qc7', text: 'Las negras conectan sus torres.' },
        { san: 'Ne3', text: 'El caballo llega a e3: desde aquí presiona d5 y puede ir a f5 o g4. Un caballo que controlaba 3 casillas ahora controla 8.', arrows: [a('e3', 'd5', 'threat'), a('e3', 'f5', 'alt')] },
      ],
    },
    example: {
      fen: FRENCH_ADV, intro: 'En la Francesa del avance, el alfil de c8 de las negras está encerrado por sus peones e6 y d5: es su pieza mala.',
      marks: [m('c8', 'hanging')],
      moves: [
        { san: 'a3', text: 'Las blancas preparan b4 para ganar espacio y evitar …Ab4.' },
        { san: 'Bd7', text: 'Las negras planean sacar el alfil por d7 hacia b5 o cambiarlo: mejorar la peor pieza.' },
        { san: 'b4', text: 'Las blancas ganan espacio en el flanco de dama.' },
      ],
    },
    guided: { type: 'squares', fen: QUIET, prompt: 'Marca todas las casillas a las que puede ir el caballo de a3.', answer: 'targets:a3', hints: ['El caballo salta en forma de L.', 'Desde la banda, muchas casillas caen fuera del tablero o están ocupadas por tus piezas.'], explanation: 'Solo tiene b5, c2 y c4 (b1 también está libre, pero es hacia atrás). Un caballo en el centro tendría hasta 8.' },
    independent: { type: 'move', fen: QUIET, prompt: 'Haz una jugada que mejore tu peor pieza o active tus piezas.', solutions: ['Nc2', 'Nb5', 'Re1', 'Qe2', 'Bg5', 'Bf4'], acceptWithinCp: 60, hints: ['¿Qué pieza blanca está más lejos de la acción?'], explanation: 'Cc2 lleva el caballo hacia e3; Te1 y De2 activan piezas pesadas. Todas mejoran la posición sin crear debilidades.' },
    transfer: { type: 'choice', fen: FRENCH_ADV, orientation: 'b', prompt: 'Juegas con negras. ¿Cuál es tu peor pieza en esta posición?', options: [{ text: 'El alfil de c8, encerrado por los peones de e6 y d5', correct: true, why: 'Sus diagonales están bloqueadas por sus propios peones.' }, { text: 'La dama de b6', correct: false, why: 'Está muy activa: presiona d4 y b2.' }, { text: 'El caballo de c6', correct: false, why: 'Presiona d4, que es justo el plan de las negras.' }] },
    assessment: [
      { type: 'squares', fen: '6k1/5ppp/8/8/8/8/5PPP/N5K1 w - - 0 1', prompt: 'Marca las casillas a las que puede ir el caballo de a1.', answer: 'targets:a1', hints: [], explanation: 'Desde la esquina solo tiene b3 y c2: es la peor casilla del tablero para un caballo.' },
      { type: 'choice', prompt: 'No hay ninguna táctica en la posición. ¿Qué es lo más útil que puedes hacer?', options: [{ text: 'Mejorar la pieza que menos trabaja', correct: true, why: 'Es el plan más fiable cuando no hay nada concreto.' }, { text: 'Mover un peón cualquiera para esperar', correct: false, why: 'Los peones no vuelven atrás: cada avance crea debilidades.' }, { text: 'Atacar con la dama sola', correct: false, why: 'Un ataque con una sola pieza se rechaza fácilmente y pierde tiempo.' }] },
      { type: 'choice', prompt: '¿Qué es un puesto avanzado?', options: [{ text: 'Una casilla en campo rival, protegida por tu peón, que los peones rivales no pueden atacar', correct: true, why: 'Ideal para un caballo: nadie puede echarlo con un peón.' }, { text: 'Cualquier casilla de la octava fila', correct: false, why: 'No tiene que ver con la fila sino con quién puede atacarla.' }, { text: 'La casilla donde está el rey enrocado', correct: false, why: 'Eso es el enroque, no un puesto avanzado.' }] },
    ],
  }),

  lesson({
    id: 'n4-columnas', level: 4, module: 'estrategia', concept: 'est-columnas', requires: ['n4-peor-pieza'],
    title: 'Torres en columnas abiertas y en la séptima',
    summary: 'Las torres necesitan líneas abiertas. Ocúpalas antes que el rival y entra en su campo.',
    intuitive: {
      text: 'Una torre detrás de sus peones está **dormida**. Necesita una **columna abierta** (sin peones) para recorrer el tablero.\n\nCuando una torre llega a la **séptima fila** (la segunda del rival) ataca sus peones desde el lado y encierra al rey.\n\nEn el tablero: las columnas c, d y e están abiertas.',
      fen: OPENFILES, marks: [m('c4', 'target'), m('d4', 'target'), m('e4', 'target')],
    },
    technical: {
      text: '- **Columna abierta**: sin peones de ningún bando.\n- **Columna semiabierta**: sin peones propios, pero con un peón rival (un objetivo para atacar).\n- **Doblar torres**: poner las dos en la misma columna multiplica su fuerza.\n- **Séptima fila**: la torre ataca peones que no pueden defenderse con otros peones y corta al rey.\n\nRegla práctica: ocupa primero la columna abierta más importante (la que permite entrar en el campo rival).',
      terms: { 'Columna abierta': 'columna sin peones.', 'Columna semiabierta': 'columna con peones solo del rival.', 'Séptima fila': 'para las blancas, la fila 7; para las negras, la 2.' },
    },
    demo: {
      fen: OPENFILES, intro: 'La lucha por la columna abierta.',
      moves: [
        { san: 'Rfd1', text: 'Las blancas ocupan la columna d.' },
        { san: 'Rfd8', text: 'Las negras la disputan.' },
        { san: 'Rxd8+', text: 'Cambio de torres con jaque.' },
        { san: 'Rxd8', text: 'Las negras recapturan y ahora controlan la columna.' },
        { san: 'Rd1', text: 'Las blancas la vuelven a disputar: quien se retire, la pierde.' },
      ],
    },
    example: {
      fen: SEVENTH, intro: 'La torre en la séptima.',
      moves: [
        { san: 'Rd7', text: 'La torre entra en la séptima: ataca b7 y f7.', arrows: [a('d7', 'b7', 'threat'), a('d7', 'f7', 'threat')] },
        { san: 'b6', text: 'Las negras salvan un peón…' },
        { san: 'Rxa7', text: '…pero cae otro. La torre en la séptima devora peones.' },
      ],
    },
    guided: { type: 'move', fen: OPENFILES, prompt: 'Lleva una torre a una columna abierta.', solutions: ['Rfd1', 'Rad1', 'Rac1', 'Rfc1', 'Rfe1'], acceptWithinCp: 60, hints: ['¿Qué columnas no tienen peones?', 'Las columnas c, d y e están abiertas.'], explanation: 'Td1 (o Tc1, Tfe1) pone la torre en una línea abierta desde la que podrá entrar en el campo rival. Tae1 deja sin defensa el peón de a2.' },
    independent: { type: 'choice', fen: OPENFILES, prompt: '¿Qué columnas están abiertas en esta posición?', options: [{ text: 'c, d y e', correct: true, why: 'No hay peones de ningún bando en esas columnas.' }, { text: 'a y b', correct: false, why: 'Hay peones en a2, b2, a7 y b7.' }, { text: 'f, g y h', correct: false, why: 'Están llenas de peones.' }] },
    transfer: { type: 'move', fen: '3r2k1/pp3ppp/8/8/8/8/PP3PPP/5RK1 b - - 0 25', orientation: 'b', prompt: 'Juegas con negras. Activa tu torre al máximo.', solutions: ['Rd2'], acceptWithinCp: 60, hints: ['¿Cuál es la séptima fila para las negras?'], explanation: '…Td2 entra en la segunda fila: ataca b2 y f2.' },
    assessment: [
      { type: 'move', fen: SEVENTH, prompt: 'Activa tu torre al máximo.', solutions: ['Rd7'], acceptWithinCp: 60, hints: [], explanation: 'Td7: la torre en la séptima ataca los peones b7 y f7.' },
      { type: 'choice', prompt: '¿Qué es una columna semiabierta?', options: [{ text: 'Una columna sin peones propios pero con un peón rival', correct: true, why: 'Ese peón rival es un objetivo natural para tus torres.' }, { text: 'Una columna con un solo peón de cada bando', correct: false, why: 'Eso es una columna cerrada.' }, { text: 'La columna donde está el rey', correct: false, why: 'No tiene que ver con el rey.' }] },
      { type: 'choice', prompt: '¿Por qué es tan fuerte una torre en la séptima fila?', options: [{ text: 'Ataca peones que no se pueden defender con otros peones y corta al rey en la última fila', correct: true, why: 'Por eso se dice que «la torre en séptima vale un peón».' }, { text: 'Porque puede coronar', correct: false, why: 'Las torres no coronan.' }, { text: 'Porque desde allí no puede ser atacada', correct: false, why: 'Sí puede ser atacada; su fuerza está en lo que ataca.' }] },
    ],
  }),
];

export const LEVEL5 = [
  lesson({
    id: 'n5-escape', level: 5, module: 'mate', concept: 'mate-escape', requires: ['n0-jaque-mate'],
    title: 'Casillas de escape y el mate del pasillo',
    summary: 'Dar mate es quitarle al rey todas sus casillas. Aprende a contarlas y a cerrarlas.',
    intuitive: {
      text: 'Un rey en jaque tiene tres salidas: **huir, tapar o capturar**. El mate llega cuando no tiene ninguna.\n\nPor eso, antes de dar jaque, mira las **casillas de escape**: las que el rey puede usar. Tu trabajo es **quitárselas una a una**.\n\nEn el tablero: el rey negro está encerrado por sus propios peones. Solo le quedan f8 y h8 (puntos verdes).',
      fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', marks: [m('f8', 'escape'), m('h8', 'escape'), m('f7', 'blocked'), m('g7', 'blocked'), m('h7', 'blocked')],
    },
    technical: {
      text: 'Para cada casilla alrededor del rey, pregúntate:\n\n- ¿Está ocupada por una pieza suya? → **bloqueada** (le estorba).\n- ¿La ataca alguna pieza mía? → **controlada**.\n- Si no, es una **casilla de escape**.\n\nEl **mate del pasillo** aparece cuando el rey está detrás de sus peones sin hacer «luft» (una salida, como h6 o g6): una torre o dama en la última fila da mate.\n\nPrevención: cuando tengas tiempo, juega h3 (o …h6) para dar aire a tu rey.',
      terms: { 'Casilla de escape': 'casilla libre y no atacada a la que puede ir el rey.', 'Mate del pasillo': 'mate en la última fila a un rey encerrado por sus peones.', Luft: 'casilla de escape que se crea avanzando un peón delante del rey.' },
    },
    demo: {
      fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', intro: 'El mate del pasillo.',
      moves: [
        { san: 'Rd8#', text: 'La torre controla toda la octava fila: f8 y h8 están cubiertas, y f7, g7, h7 bloqueadas por los propios peones. Mate.', marks: [m('f8', 'controlled'), m('h8', 'controlled')] },
      ],
    },
    example: {
      fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', intro: 'Con dos torres: una corta, la otra da mate.',
      moves: [
        { san: 'Ra7', text: 'La torre corta la séptima fila: el rey no puede bajar.', marks: [m('f7', 'controlled'), m('g7', 'controlled'), m('h7', 'controlled')] },
        { san: 'Kh8', text: 'El rey solo puede moverse por la octava.' },
        { san: 'Rb8#', text: 'La otra torre da jaque en la octava. Sin casillas de escape: mate.' },
      ],
    },
    guided: { type: 'squares', fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', prompt: 'Marca las casillas de escape del rey negro.', answer: 'escape:b', hints: ['Mira las 5 casillas alrededor del rey.', 'Las ocupadas por sus peones no cuentan.'], explanation: 'Solo f8 y h8. Si una torre controla la octava fila, ninguna de las dos sirve: mate del pasillo.' },
    independent: { type: 'move', fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', prompt: 'Da mate en una jugada.', solutions: ['Re8#'], verify: 'mate', hints: ['¿Qué fila no puede abandonar el rey?'], explanation: 'Te8#: mate del pasillo.' },
    transfer: { type: 'move', fen: '4r1k1/8/8/8/8/8/5PPP/6K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Da mate en una.', solutions: ['Re1#'], verify: 'mate', hints: ['El rey blanco tampoco tiene luft.'], explanation: '…Te1#: el rey blanco está encerrado por sus peones.' },
    assessment: [
      { type: 'squares', fen: '6k1/8/6K1/8/8/8/8/R7 b - - 0 1', prompt: 'Marca las casillas alrededor del rey negro que controla el rey blanco.', answer: 'controlled:b', hints: [], explanation: 'El rey blanco en g6 controla f7, g7 y h7.' },
      { type: 'move', fen: '6k1/8/6K1/8/8/8/8/R7 w - - 0 1', prompt: 'Da mate en una.', solutions: ['Ra8#'], verify: 'mate', hints: [], explanation: 'Ta8#: el rey blanco quita la séptima fila y la torre la octava.' },
      { type: 'move', fen: 'r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', orientation: 'b', prompt: 'Negras dan mate en una.', solutions: ['Ra1#'], verify: 'mate', hints: [], explanation: '…Ta1#: mate del pasillo.' },
      { type: 'choice', prompt: '¿Para qué sirve jugar h3 cuando tu rey está enrocado en g1?', options: [{ text: 'Para darle una casilla de escape (h2) y evitar el mate del pasillo', correct: true, why: 'Eso es hacer luft.' }, { text: 'Para atacar el enroque rival', correct: false, why: 'Un solo peón no ataca nada allí.' }, { text: 'Para preparar el enroque largo', correct: false, why: 'No tiene relación con el enroque.' }] },
    ],
  }),

  lesson({
    id: 'n5-patrones', level: 5, module: 'mate', concept: 'mate-patrones', requires: ['n5-escape'],
    title: 'Patrones clásicos de mate',
    summary: 'Árabe, Anastasia, Boden, asfixiado y la dama apoyada: dibujos que se repiten en miles de partidas.',
    intuitive: {
      text: 'Los mates se repiten. Los jugadores fuertes no calculan cada mate desde cero: **reconocen el dibujo**.\n\nEl más sencillo: **la dama apoyada**. La dama se pega al rey rival y otra pieza la defiende, así el rey no puede capturarla.\n\nEn el tablero: Db7 es mate porque el rey blanco protege a la dama.',
      fen: 'k7/1Q6/1K6/8/8/8/8/8 b - - 0 1', marks: [m('a8', 'attack'), m('b6', 'defend')],
    },
    technical: {
      text: '- **Dama apoyada («beso de la muerte»)**: dama junto al rey, defendida.\n- **Mate árabe**: torre y caballo; la torre da jaque al lado del rey y el caballo la protege y cubre la otra salida.\n- **Mate de Anastasia**: caballo en e7 (cubre g8 y g6) y torre en la columna h.\n- **Mate de Boden**: dos alfiles en diagonales cruzadas contra el rey enrocado largo.\n- **Mate asfixiado**: el caballo da mate a un rey rodeado por sus propias piezas.\n\nEn todos, la clave es la misma: **quién controla cada casilla de escape**.',
      terms: { 'Mate asfixiado': 'mate de caballo a un rey bloqueado por sus propias piezas.', 'Red de mate': 'conjunto de piezas que controla todas las casillas de escape.' },
    },
    demo: {
      fen: 'r6k/6pp/7N/3Q4/8/8/6PP/6K1 w - - 0 1', title: 'Demostración: el mate asfixiado', intro: 'Un sacrificio de dama para encerrar al rey con su propia torre.',
      moves: [
        { san: 'Qg8+', text: '¡Sacrificio! El rey no puede capturar porque el caballo de h6 defiende g8.', arrows: [a('h6', 'g8', 'alt')] },
        { san: 'Rxg8', text: 'La torre está obligada a capturar… y tapa la última salida del rey.' },
        { san: 'Nf7#', text: 'Mate asfixiado: el rey está rodeado por sus propias piezas.', marks: [m('h8', 'attack'), m('g8', 'blocked'), m('g7', 'blocked'), m('h7', 'blocked')] },
      ],
    },
    example: {
      fen: '5r2/4Nppk/8/8/8/4R3/8/K7 w - - 0 1', title: 'Ejemplo: mate de Anastasia', intro: 'El caballo de e7 cubre g8 y g6; la torre da mate por la columna h.',
      marks: [m('g8', 'controlled'), m('g6', 'controlled')],
      moves: [
        { san: 'Rh3#', text: 'Jaque por la columna h. g8 y g6 los controla el caballo; g7 está ocupada. Mate.' },
      ],
    },
    guided: { type: 'move', fen: '7k/R7/5N2/8/8/8/8/6K1 w - - 0 1', prompt: 'Mate árabe: da mate en una.', solutions: ['Rh7#'], verify: 'mate', hints: ['El caballo de f6 protege una casilla junto al rey.', 'La torre puede ir a h7 protegida por el caballo.'], explanation: 'Th7#: el caballo protege la torre y controla g8.' },
    independent: { type: 'move', fen: '2kr4/p2n4/2p5/8/5B2/8/8/5BK1 w - - 0 1', prompt: 'Mate de Boden: da mate en una.', solutions: ['Ba6#'], verify: 'mate', hints: ['El alfil de f4 ya controla b8 y c7.', 'El otro alfil puede dar jaque por la diagonal a6–c8.'], explanation: 'Aa6#: los dos alfiles en diagonales cruzadas cubren todas las salidas.' },
    transfer: { type: 'move', fen: '6k1/8/8/8/4n3/8/6PP/6RK b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate asfixiado en una.', solutions: ['Nf2#'], verify: 'mate', hints: ['El rey blanco está rodeado por sus piezas.'], explanation: '…Cf2#: el rey no puede moverse y nadie puede capturar el caballo.' },
    assessment: [
      { type: 'move', fen: 'r6k/6pp/7N/3Q4/8/8/6PP/6K1 w - - 0 1', prompt: 'Mate en dos jugadas.', solutions: ['Qg8+'], line: ['Rxg8', 'Nf7#'], verify: 'mate', hints: [], explanation: 'Dg8+ Txg8 Cf7#: mate asfixiado.' },
      { type: 'move', fen: 'k7/7Q/1K6/8/8/8/8/8 w - - 0 1', prompt: 'Da mate en una.', solutions: ['Qb7#', 'Qa7#'], verify: 'mate', hints: [], explanation: 'Db7#: la dama apoyada por el rey.' },
      { type: 'move', fen: '5r2/4Nppk/8/8/8/4R3/8/K7 w - - 0 1', prompt: 'Da mate en una.', solutions: ['Rh3#'], verify: 'mate', hints: [], explanation: 'Th3#: mate de Anastasia.' },
      { type: 'choice', prompt: '¿Qué tienen en común todos los patrones de mate?', options: [{ text: 'Cada casilla de escape está ocupada por piezas del propio rey o controlada por el atacante', correct: true, why: 'Es la definición práctica de una red de mate.' }, { text: 'Siempre hace falta la dama', correct: false, why: 'El árabe, Anastasia o Boden no usan la dama.' }, { text: 'El rey tiene que estar en una esquina', correct: false, why: 'Hay mates en el centro del tablero.' }] },
    ],
  }),

  lesson({
    id: 'n5-basicos', level: 5, module: 'mate', concept: 'mate-dama', requires: ['n5-escape'],
    title: 'Mates básicos: dama y torre contra rey',
    summary: 'La técnica de la caja: encierra al rey en un espacio cada vez más pequeño. Y cuidado con el ahogado.',
    intuitive: {
      text: 'Con dama (o torre) y rey contra rey solo, **siempre se gana**… si conoces la técnica.\n\nImagina que la dama dibuja una **caja** alrededor del rey rival. Cada jugada la caja se hace más pequeña, hasta que el rey queda en el borde. Entonces tu rey se acerca y das mate.\n\nLa trampa: si el rey rival **no tiene ninguna jugada legal y no está en jaque**, es **ahogado** y la partida es tablas.',
      fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1',
    },
    technical: {
      text: '**Dama y rey contra rey**:\n1. Coloca la dama a un salto de caballo del rey rival: lo encierra sin darle jaque.\n2. Sigue al rey con la dama, manteniendo esa distancia, hasta empujarlo al borde.\n3. Acerca tu rey (la dama sola no puede dar mate).\n4. Da mate en el borde, comprobando antes que no sea ahogado.\n\n**Torre y rey contra rey**: la torre corta al rey en una fila o columna. Tu rey se coloca **en oposición** (frente al rival, con una casilla en medio) y entonces la torre da jaque para empujarlo. Si no hay oposición, haz una **jugada de espera** con la torre.',
      terms: { Ahogado: 'el bando que mueve no tiene jugadas legales y no está en jaque: tablas.', Oposición: 'los reyes enfrentados con una casilla en medio.' },
    },
    demo: {
      fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', intro: 'El momento crítico: mate… o ahogado.',
      marks: [m('h8', 'focus')],
      moves: [
        { san: 'Qg7#', text: 'Mate: la dama, apoyada por el rey, cubre g8, h7 y h8. Ojo: Dg6?? habría sido ahogado (el rey negro no tendría jugadas y no estaría en jaque).' },
      ],
    },
    example: {
      fen: '3k4/8/4K3/8/8/8/8/7R w - - 0 1', intro: 'Torre y rey: la jugada de espera.',
      moves: [
        { san: 'Rh7', text: 'Los reyes no están en oposición, así que la torre hace una jugada útil de espera: corta la séptima fila.' },
        { san: 'Ke8', text: 'El rey negro se pone frente al blanco (oposición).' },
        { san: 'Rh8#', text: '¡Ahora sí! Jaque en la octava con los reyes enfrentados: mate.' },
      ],
    },
    guided: { type: 'goal', fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', prompt: 'Da mate con dama y rey.', goal: 'mate', maxMoves: 20, level: 10, hints: ['Pon la dama a un salto de caballo del rey negro.', 'Empújalo al borde sin darle jaque innecesario.', 'Acerca tu rey antes de dar el golpe final. Antes de cada jugada, comprueba que el rey negro tenga al menos una jugada (ahogado).'], explanation: 'Caja, borde, rey cerca y mate.' },
    independent: { type: 'goal', fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', prompt: 'Da mate con torre y rey.', goal: 'mate', maxMoves: 30, level: 10, hints: ['La torre corta al rey en una columna o fila.', 'Lleva tu rey frente al rival y da jaque con la torre.', 'Si los reyes no están en oposición, juega una espera con la torre.'], explanation: 'Corta, oposición, jaque: el rey retrocede una fila cada vez.' },
    transfer: { type: 'goal', fen: '4k2q/8/8/8/8/3K4/8/8 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras: da mate con dama y rey.', goal: 'mate', maxMoves: 20, level: 10, hints: ['La misma técnica de la caja, ahora con negras.'], explanation: 'La técnica no depende del color.' },
    assessment: [
      { type: 'move', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', prompt: 'Da mate (cuidado con el ahogado).', solutions: ['Qg7#'], verify: 'mate', hints: [], explanation: 'Dg7#. Dg6 sería ahogado.' },
      { type: 'move', fen: '6k1/8/6K1/8/8/8/8/R7 w - - 0 1', prompt: 'Da mate con la torre.', solutions: ['Ra8#'], verify: 'mate', hints: [], explanation: 'Ta8#: reyes en oposición y jaque en la última fila.' },
      { type: 'choice', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', prompt: '¿Qué pasaría tras Dg6?', options: [{ text: 'Ahogado: tablas, porque el rey negro no tiene jugadas y no está en jaque', correct: true, why: 'g8, g7, h7 quedarían controladas sin dar jaque.' }, { text: 'Mate', correct: false, why: 'Para que sea mate el rey debe estar en jaque.' }, { text: 'Las negras ganan la dama', correct: false, why: 'El rey no puede capturar una dama protegida por el rey.' }] },
      { type: 'goal', fen: '8/8/3k4/8/8/8/8/2Q1K3 w - - 0 1', prompt: 'Da mate en un máximo de 14 jugadas.', goal: 'mate', maxMoves: 14, level: 10, hints: [], explanation: 'Técnica de la caja.' },
    ],
  }),
];

export const LEVEL6 = [
  lesson({
    id: 'n6-oposicion', level: 6, module: 'finales', concept: 'fin-oposicion', requires: ['n5-basicos'],
    title: 'La oposición: rey y peón contra rey',
    summary: 'En los finales de peones, a veces gana quien NO tiene que mover. La oposición decide.',
    intuitive: {
      text: 'Dos reyes no pueden tocarse. Cuando están **enfrentados con una casilla en medio**, el que tiene que mover debe **ceder el paso**.\n\nEso es la **oposición**: tenerla significa que es el rival quien debe apartarse.\n\nEn el tablero: le toca a las negras. Deben apartarse, y el rey blanco avanza para escoltar a su peón.',
      fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', marks: [m('e7', 'controlled'), m('d7', 'controlled'), m('f7', 'controlled')],
    },
    technical: {
      text: 'Reglas clave del final de rey y peón contra rey:\n\n1. **El rey va delante del peón**, no detrás.\n2. **Oposición directa**: reyes en la misma columna con una casilla en medio; la tiene quien **no** mueve.\n3. Si el rey del bando fuerte llega a la **sexta fila delante de su peón**, gana siempre (salvo con el peón de torre).\n4. El defensor debe ir **en línea recta hacia atrás** para recuperar la oposición cuando el peón avance.',
      terms: { Oposición: 'reyes enfrentados con una casilla en medio; la tiene el bando que no está obligado a mover.', 'Casillas clave': 'casillas que, si las alcanza tu rey, aseguran la coronación del peón.' },
    },
    demo: {
      fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', intro: 'Las negras deben ceder el paso.',
      moves: [
        { san: 'Kd8', text: 'El rey negro se aparta hacia un lado.' },
        { san: 'Kf7', text: 'El rey blanco ocupa la casilla que controla la coronación.' },
        { san: 'Kd7', text: 'Las negras intentan volver.' },
        { san: 'e6+', text: 'El peón avanza con jaque, protegido por su rey.' },
        { san: 'Kd8', text: 'El rey negro se retira.' },
        { san: 'e7+', text: 'El peón llega a la séptima.' },
        { san: 'Kc7', text: 'Las negras no pueden impedir la coronación.' },
        { san: 'e8=Q', text: '¡Corona!' },
      ],
    },
    example: {
      fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', intro: 'Los reyes están en oposición y mueven las blancas… pero tienen una jugada de peón de reserva para cederle el turno al rival.',
      moves: [
        { san: 'e3', text: '¡Jugada de espera con el peón! Ahora son las negras las que deben ceder el paso: las blancas ganan la oposición.' },
        { san: 'Kd6', text: 'El rey negro se aparta hacia un lado…' },
        { san: 'Kf5', text: '…y el blanco avanza por el otro (esto se llama «rodear»).' },
        { san: 'Kd5', text: 'Las negras intentan frenar el peón.' },
        { san: 'e4+', text: 'El peón avanza con su rey al lado. Las blancas siguen ganando terreno hasta llevar el rey delante del peón.' },
      ],
    },
    guided: { type: 'choice', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', orientation: 'b', prompt: 'Juegan negras. ¿Quién tiene la oposición?', options: [{ text: 'Las blancas: las negras están obligadas a apartarse', correct: true, why: 'Los reyes están enfrentados y mueve el negro.' }, { text: 'Las negras, porque mueven', correct: false, why: 'Tener que mover es justamente la desventaja.' }, { text: 'Nadie', correct: false, why: 'Rey en e6 y rey en e8 con e7 en medio: oposición directa.' }] },
    independent: { type: 'goal', fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', prompt: 'Corona el peón contra la mejor defensa.', goal: 'promote', maxMoves: 20, level: 10, hints: ['Lleva el rey por delante del peón.', 'Busca la oposición.'], explanation: 'e3 gana la oposición; después el rey blanco rodea al negro, se coloca delante de su peón y corona.' },
    transfer: { type: 'goal', fen: '8/8/8/8/8/4k3/4p3/4K3 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras: corona el peón.', goal: 'promote', maxMoves: 10, level: 10, hints: ['Tu rey debe controlar la casilla de coronación o sus vecinas.', 'Rodea al rey blanco: …Rf3 y …Rf2.'], explanation: '…Rf3 (o …Rd3) y …Rf2: el rey negro controla e1 y el peón corona. Si le tocara a las blancas, sería tablas: por eso importa quién mueve.' },
    assessment: [
      { type: 'choice', prompt: '¿Dónde debe ir el rey del bando que tiene el peón?', options: [{ text: 'Delante de su peón', correct: true, why: 'Así le abre camino y gana casillas clave.' }, { text: 'Detrás de su peón, para protegerlo', correct: false, why: 'Desde atrás no impide que el rey rival bloquee.' }, { text: 'Lo más lejos posible', correct: false, why: 'El peón solo no puede coronar si el rey rival está cerca.' }] },
      { type: 'move', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', prompt: 'Juegan blancas. Encuentra una jugada que gane: no pierdas la oposición.', solutions: ['Kd6', 'Kf6'], acceptWithinCp: 200, hints: [], explanation: 'Rd6 o Rf6: el rey se coloca al lado de la casilla de coronación; después e6 y e7, y el peón corona.' },
      { type: 'choice', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', prompt: 'Rey blanco en la sexta fila delante de su peón central. ¿Resultado?', options: [{ text: 'Las blancas ganan, mueva quien mueva', correct: true, why: 'Es la regla de la sexta fila.' }, { text: 'Tablas', correct: false, why: 'Con el rey en sexta delante del peón (no de torre) siempre se gana.' }, { text: 'Depende de quién mueva', correct: false, why: 'Con el rey ya en sexta no depende.' }] },
    ],
  }),

  lesson({
    id: 'n6-cuadrado', level: 6, module: 'finales', concept: 'fin-cuadrado', requires: ['n6-oposicion'],
    title: 'La regla del cuadrado y los peones pasados',
    summary: 'Sin contar jugadas: un cuadrado imaginario te dice si el rey alcanza al peón.',
    intuitive: {
      text: 'Un **peón pasado** (sin peones rivales que lo frenen) corre hacia la coronación. ¿Lo alcanza el rey rival?\n\nDibuja un **cuadrado** desde el peón hasta la última fila. Si el rey rival puede **entrar en el cuadrado** en su turno, alcanza al peón. Si no, el peón corona solo.\n\nEn el tablero: el cuadrado del peón de b5 (b5-b8-e8-e5). El rey negro está fuera.',
      fen: '8/8/8/1P6/8/8/6k1/K7 w - - 0 1', marks: [m('b5', 'focus'), m('b8', 'target'), m('e8', 'target'), m('e5', 'target')],
    },
    technical: {
      text: '**Regla del cuadrado**: el lado del cuadrado es la distancia del peón a la casilla de coronación.\n\n- Si **mueve el bando del peón**, el peón avanza y el cuadrado se encoge: cuenta desde la casilla siguiente.\n- Si **mueve el rey**, basta con que pueda entrar en el cuadrado con esa jugada.\n\nCuidado: el peón en su casilla inicial puede avanzar dos casillas; cuenta el cuadrado desde la tercera fila.\n\nUn **peón pasado protegido** (defendido por otro peón) es aún más fuerte: el rey rival no puede capturarlo.',
      terms: { 'Peón pasado': 'peón sin peones rivales delante ni en las columnas vecinas.', 'Regla del cuadrado': 'método visual para saber si un rey alcanza a un peón pasado.' },
    },
    demo: {
      fen: '8/8/8/1P6/8/8/6k1/K7 w - - 0 1', intro: 'El rey está fuera del cuadrado: el peón corona solo.',
      moves: [
        { san: 'b6', text: 'El cuadrado se encoge: ahora es b6-b8-d8-d6.' },
        { san: 'Kf3', text: 'El rey negro corre…' },
        { san: 'b7', text: '…pero ya no llega.' },
        { san: 'Ke4', text: 'Todavía lejos.' },
        { san: 'b8=Q', text: 'Corona.' },
      ],
    },
    example: {
      fen: '8/8/8/1P6/5k2/8/8/K7 b - - 0 1', intro: 'Ahora el rey negro está a tiempo: puede entrar en el cuadrado.',
      moves: [
        { san: 'Ke5', text: 'Con esta jugada el rey entra en el cuadrado b5-e8.' },
        { san: 'b6', text: 'El peón avanza.' },
        { san: 'Kd6', text: 'El rey sigue dentro del cuadrado, cada vez más pequeño.' },
        { san: 'b7', text: 'El peón llega a la séptima.' },
        { san: 'Kc7', text: 'El rey controla b8.' },
        { san: 'b8=Q+', text: 'Si corona…' },
        { san: 'Kxb8', text: '…el rey lo captura.' },
      ],
    },
    guided: { type: 'choice', fen: '8/8/8/1P6/8/8/6k1/K7 w - - 0 1', prompt: 'Juegan blancas. ¿Alcanza el rey negro al peón?', options: [{ text: 'No: está fuera del cuadrado', correct: true, why: 'El cuadrado (con el peón avanzando a b6) es b6-d8; el rey en g2 está muy lejos.' }, { text: 'Sí, porque los reyes van en diagonal', correct: false, why: 'Aun en diagonal no llega a tiempo.' }, { text: 'Depende de lo que haga el rey blanco', correct: false, why: 'El rey blanco no hace falta: el peón corre solo.' }] },
    independent: { type: 'move', fen: '8/8/8/1P6/8/8/6k1/K7 w - - 0 1', prompt: 'Juega para ganar.', solutions: ['b6'], acceptWithinCp: 300, hints: ['El rey negro está fuera del cuadrado.'], explanation: 'b6 y el peón corona sin ayuda.' },
    transfer: { type: 'move', fen: '8/8/8/1P6/5k2/8/8/K7 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Alcanza al peón.', solutions: ['Ke5'], hints: ['Entra en el cuadrado del peón (b5-b8-e8-e5).'], explanation: '…Re5 entra en el cuadrado: el rey atrapará al peón.' },
    assessment: [
      { type: 'choice', fen: '8/8/8/1P6/5k2/8/8/K7 w - - 0 1', prompt: 'Igual que antes, pero juegan blancas. ¿Corona el peón?', options: [{ text: 'Sí: tras b6 el cuadrado es b6-d8 y el rey negro (f4) no puede entrar', correct: true, why: 'El turno cambia el resultado.' }, { text: 'No: el rey lo alcanza', correct: false, why: 'Tras b6 el rey necesita llegar a la columna d y la sexta fila en una jugada: imposible.' }, { text: 'Es tablas por ahogado', correct: false, why: 'No hay ahogado.' }] },
      { type: 'goal', fen: '8/8/8/1P6/8/8/6k1/K7 w - - 0 1', prompt: 'Corona el peón.', goal: 'promote', maxMoves: 4, level: 10, hints: [], explanation: 'El rey negro está fuera del cuadrado.' },
      { type: 'choice', prompt: 'El peón está en su casilla inicial (segunda fila). ¿Cómo cambia la regla del cuadrado?', options: [{ text: 'Se cuenta desde la tercera fila, porque puede avanzar dos casillas', correct: true, why: 'El primer paso doble acorta el camino.' }, { text: 'No cambia nada', correct: false, why: 'El avance doble cambia la cuenta.' }, { text: 'El peón no puede ser alcanzado nunca', correct: false, why: 'Claro que puede, si el rey está cerca.' }] },
    ],
  }),

  lesson({
    id: 'n6-torres', level: 6, module: 'finales', concept: 'fin-torres', requires: ['n6-oposicion'],
    title: 'Finales de torres: Lucena y Philidor',
    summary: 'Las dos posiciones más importantes de los finales de torre: cómo ganar (Lucena) y cómo hacer tablas (Philidor).',
    intuitive: {
      text: 'Los finales de torres son los más frecuentes. Dos posiciones lo explican casi todo:\n\n- **Lucena** (para ganar): el peón está en la séptima y tu rey delante. El problema: los jaques de la torre rival. La solución: **construir un puente** con tu torre para tapar los jaques.\n- **Philidor** (para hacer tablas): con la torre en la **sexta fila** (tercera para las blancas) impides que el rey rival avance; cuando el peón avance, das jaques **desde atrás**.\n\nEn el tablero: posición de Lucena.',
      fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', marks: [m('b7', 'focus')],
    },
    technical: {
      text: '**Lucena** (rey en la casilla de coronación, peón en séptima):\n1. Aparta al rey rival con un jaque de torre (Td1+).\n2. Lleva la torre a la **cuarta fila** (Td4).\n3. Saca tu rey; cuando lleguen los jaques laterales, tapa con la torre en la cuarta fila: el **puente**.\n\n**Philidor** (defensa):\n1. Rey defensor en la casilla de coronación.\n2. Torre en la sexta fila (tercera para las blancas), cortando al rey rival.\n3. Cuando el peón llega a la sexta, la torre se va a la primera fila y da jaques desde atrás: el rey rival ya no tiene dónde esconderse.',
      terms: { Puente: 'en la Lucena, la torre que tapa los jaques laterales.', 'Jaques desde atrás': 'jaques desde lejos que el rey no puede evitar acercándose a la torre.' },
    },
    demo: {
      fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', title: 'Demostración: construir el puente',
      intro: 'La técnica de Lucena paso a paso.',
      moves: [
        { san: 'Rd1+', text: 'Primero, alejar el rey negro de la columna del peón.' },
        { san: 'Ke7', text: 'El rey se aparta.' },
        { san: 'Rd4', text: '¡La torre a la cuarta fila! Prepara el puente.' },
        { san: 'Rb2', text: 'Las negras esperan.' },
        { san: 'Kc7', text: 'El rey sale de b8.' },
        { san: 'Rc2+', text: 'Empiezan los jaques.' },
        { san: 'Kb6', text: 'El rey baja hacia la torre.' },
        { san: 'Rb2+', text: 'Otro jaque.' },
        { san: 'Kc6', text: 'El rey sigue.' },
        { san: 'Rc2+', text: 'Jaque.' },
        { san: 'Kb5', text: 'Y ahora…' },
        { san: 'Rb2+', text: '…el último jaque.' },
        { san: 'Rb4', text: '¡El puente! La torre tapa el jaque y el peón coronará.' },
      ],
    },
    example: {
      fen: '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1', title: 'Ejemplo: la defensa de Philidor', intro: 'La torre negra en la sexta fila impide que el rey blanco avance.',
      moves: [
        { san: 'Rb6', text: 'Las negras esperan en la sexta fila: el rey blanco no puede pasar a d6 ni f6.' },
        { san: 'e6', text: 'Para avanzar, el peón tiene que ir a la sexta… y deja de proteger a su rey.' },
        { san: 'Rb1', text: '¡Ahora la torre se va lejos, a la primera fila!' },
        { san: 'Kd6', text: 'El rey blanco avanza (amenaza Th8#)…' },
        { san: 'Rd1+', text: '…pero empiezan los jaques desde atrás y el rey no tiene dónde esconderse: tablas.' },
      ],
    },
    guided: { type: 'move', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', prompt: 'Lucena: primer paso. Aparta al rey negro.', solutions: ['Rd1+'], acceptWithinCp: 400, hints: ['Un jaque de torre por la columna d.'], explanation: 'Td1+ empuja al rey lejos de la columna c; después Td4 prepara el puente.' },
    independent: { type: 'move', fen: '1K6/1P2k3/8/8/8/8/r7/3R4 w - - 0 1', prompt: 'Lucena: segundo paso. Prepara el puente.', solutions: ['Rd4'], acceptWithinCp: 400, hints: ['¿En qué fila debe estar tu torre para tapar los jaques?'], explanation: 'Td4: cuando el rey baje por la columna b, la torre tapará en b4.' },
    transfer: { type: 'choice', fen: '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1', orientation: 'b', prompt: 'Philidor. Juegan negras. ¿Qué hace la torre de a6?', options: [{ text: 'Espera en la sexta fila; si el peón avanza a e6, irá a la primera fila a dar jaques desde atrás', correct: true, why: 'Es la técnica de Philidor.' }, { text: 'Va a dar jaques al rey blanco desde cerca ya', correct: false, why: 'Desde cerca el rey se acerca a la torre y los jaques se acaban.' }, { text: 'Captura el peón', correct: false, why: 'No puede: está defendido.' }] },
    assessment: [
      { type: 'choice', prompt: 'En la posición de Lucena, ¿para qué sirve la torre en la cuarta fila?', options: [{ text: 'Para tapar los jaques laterales cuando el rey salga: el puente', correct: true, why: 'Así el rey queda protegido y el peón corona.' }, { text: 'Para atacar al rey rival', correct: false, why: 'No hay mate; su función es defensiva.' }, { text: 'Para defender el peón', correct: false, why: 'El peón ya lo defiende el rey.' }] },
      { type: 'choice', prompt: 'Defiendes un final de torre y peón contra torre. ¿Dónde pones la torre según Philidor?', options: [{ text: 'En tu tercera fila (la sexta del rival), cortando a su rey', correct: true, why: 'Impide que el rey rival avance delante de su peón.' }, { text: 'Delante del peón, bloqueándolo', correct: false, why: 'Una torre bloqueadora es pasiva y suele perder.' }, { text: 'Junto a tu rey', correct: false, why: 'Una torre pasiva no defiende nada.' }] },
      { type: 'move', fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', prompt: 'Lucena. Elige la jugada correcta.', solutions: ['Rd1+'], acceptWithinCp: 400, hints: [], explanation: 'Td1+ aparta al rey: luego Td4 y el puente.' },
    ],
  }),
];

export const LEVEL7 = [
  lesson({
    id: 'n7-calculo', level: 7, module: 'avanzado', concept: 'av-calculo', requires: ['n3-descubierto', 'n5-patrones'],
    title: 'Calcular: jaques, capturas y amenazas',
    summary: 'Un orden fijo para calcular sin perderte: primero las jugadas forzantes, y cada variante hasta una posición tranquila.',
    intuitive: {
      text: 'Calcular no es imaginar todas las jugadas posibles: son demasiadas. Los buenos jugadores miran primero las **jugadas forzantes**, las que obligan al rival a responder de una forma concreta:\n\n1. **Jaques**\n2. **Capturas**\n3. **Amenazas**\n\nComo el rival tiene pocas respuestas, puedes seguir la variante varias jugadas sin perderte.',
      fen: OPERA_16, marks: [m('b8', 'target'), m('d8', 'target')],
    },
    technical: {
      text: 'Método de cálculo:\n\n1. Haz la lista de **candidatas forzantes** (jaques, capturas, amenazas), también las que parecen absurdas, como sacrificios.\n2. Para cada una, busca **todas** las respuestas del rival (con un jaque suelen ser pocas).\n3. Sigue la variante hasta una **posición tranquila** y evalúa: material, seguridad del rey, actividad.\n4. **Comprueba** la jugada final antes de tocar la pieza: ¿se te olvidó alguna defensa?\n\nVisualizar es clave: intenta ver la posición final sin mover las piezas (entrénalo en el Laboratorio de visualización).',
      terms: { 'Jugada forzante': 'jaque, captura o amenaza que limita las respuestas del rival.', 'Posición tranquila': 'posición sin capturas ni jaques pendientes, donde se puede evaluar.' },
    },
    demo: {
      fen: OPERA_13, title: 'Demostración: el final de la Partida de la Ópera', intro: 'Morphy calcula una serie de jugadas forzantes hasta el mate.',
      moves: [
        { san: 'Rxd7', text: 'Captura (sacrificio de calidad): elimina un defensor.' },
        { san: 'Rxd7', text: 'Las negras recapturan.' },
        { san: 'Rd1', text: 'Amenaza: más presión sobre la torre clavada de d7.' },
        { san: 'Qe6', text: 'Las negras desclavan defendiendo d7.' },
        { san: 'Bxd7+', text: 'Captura con jaque.' },
        { san: 'Nxd7', text: 'Recapturan.' },
        { san: 'Qb8+', text: '¡Jaque con sacrificio de dama!' },
        { san: 'Nxb8', text: 'Forzado.' },
        { san: 'Rd8#', text: 'Mate. Todas las jugadas blancas fueron forzantes.' },
      ],
    },
    example: {
      fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', intro: 'Una amenaza también es forzante: obliga al rival a defenderse.',
      moves: [
        { san: 'Ra7', text: 'Amenaza Tb8#. El rey negro solo puede moverse por la octava.' },
        { san: 'Kf8', text: 'Cualquier jugada pierde.' },
        { san: 'Rb8#', text: 'Mate.' },
      ],
    },
    guided: { type: 'move', fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', prompt: 'Mate en dos jugadas.', solutions: ['Ra7', 'Rb7'], line: ['Kh8', 'Rb8#'], verify: 'mate', hints: ['Primero corta al rey en la octava fila.', 'Una torre en la séptima, la otra dará mate en la octava.'], explanation: 'Ta7 (o Tb7) y la otra torre da mate en la octava.' },
    independent: { type: 'move', fen: OPERA_16, prompt: 'Morphy, 1858. Mate en dos.', solutions: ['Qb8+'], line: ['Nxb8', 'Rd8#'], verify: 'mate', hints: ['Empieza por los jaques, incluso los que regalan la dama.', 'Si el caballo se va de d7, ¿qué pasa en la columna d?'], explanation: 'Db8+! Cxb8 Td8#: el caballo abandona la defensa de d8.' },
    transfer: { type: 'move', fen: '1r5k/r7/8/8/8/8/8/6K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en dos.', solutions: ['Rb2', 'Ra2'], line: ['Kh1', 'Ra1#'], verify: 'mate', hints: ['Corta al rey en la segunda fila.'], explanation: '…Tb2 y …Ta1#: la escalera.' },
    assessment: [
      { type: 'move', fen: 'r6k/6pp/7N/3Q4/8/8/6PP/6K1 w - - 0 1', prompt: 'Mate en dos.', solutions: ['Qg8+'], line: ['Rxg8', 'Nf7#'], verify: 'mate', hints: [], explanation: 'Dg8+ Txg8 Cf7#.' },
      { type: 'move', fen: OPERA_16, prompt: 'Mate en dos.', solutions: ['Qb8+'], line: ['Nxb8', 'Rd8#'], verify: 'mate', hints: [], explanation: 'Db8+ Cxb8 Td8#.' },
      { type: 'choice', prompt: '¿En qué orden conviene revisar las candidatas al calcular?', options: [{ text: 'Jaques, capturas y amenazas', correct: true, why: 'Son las jugadas que más limitan al rival.' }, { text: 'Jugadas de peón, luego piezas', correct: false, why: 'No es un orden útil para calcular.' }, { text: 'La primera que se me ocurra', correct: false, why: 'Así se pierden las combinaciones.' }] },
    ],
  }),

  lesson({
    id: 'n7-evaluacion', level: 7, module: 'avanzado', concept: 'av-evaluacion', requires: ['n4-columnas'],
    title: 'Evaluar una posición',
    summary: 'Material, seguridad del rey, actividad y estructura: cómo decidir quién está mejor y qué plan seguir.',
    intuitive: {
      text: 'Evaluar es responder: **¿quién está mejor y por qué?** La respuesta te dice qué hacer: si estás mejor, buscas ganar; si estás peor, buscas complicar o defender.\n\nNo basta con contar material: un rey expuesto o piezas sin jugar pueden valer más que un peón.',
      fen: OPERA_13,
    },
    technical: {
      text: 'Orden práctico de evaluación:\n\n1. **Material** (con los valores 1-3-3-5-9).\n2. **Seguridad de los reyes**: ¿hay amenazas de mate o un rey en el centro?\n3. **Actividad de las piezas**: desarrollo, columnas abiertas, casillas fuertes.\n4. **Estructura de peones**: peones aislados, doblados, pasados.\n5. **Quién tiene la iniciativa**: quién crea las amenazas.\n\nLa evaluación del motor (en peones: +1,0 ≈ un peón de ventaja blanca) resume todo esto en un número. En esta app lo verás siempre traducido a palabras.',
      terms: { Iniciativa: 'capacidad de crear amenazas.', Compensación: 'ventajas no materiales que equilibran el material entregado.' },
    },
    demo: {
      fen: OPERA_13, intro: 'Evaluemos la Partida de la Ópera tras 12…Td8.',
      moves: [
        { san: 'Rxd7', text: 'Material: las blancas tienen una pieza menos tras el sacrificio, pero las negras tienen el rey en el centro y casi nada desarrollado. La actividad vale más que el material aquí.' },
        { san: 'Rxd7', text: 'Las negras recuperan.' },
        { san: 'Rd1', text: 'Todas las piezas blancas atacan; las negras no pueden moverse sin perder algo.' },
      ],
    },
    example: {
      fen: SEVENTH, intro: 'Un final igualado en material: ¿quién está mejor?',
      moves: [
        { san: 'Rd7', text: 'Material igual, pero la torre blanca es mucho más activa: entra en la séptima y gana peones.' },
        { san: 'b5', text: 'Las negras intentan reaccionar.' },
        { san: 'Rxa7', text: 'La actividad se convierte en material.' },
      ],
    },
    guided: { type: 'choice', fen: OPERA_13, prompt: 'Juegan blancas. Material igualado. ¿Qué factor es el más importante aquí?', options: [{ text: 'El rey negro en el centro y el atraso de desarrollo negro', correct: true, why: 'Las blancas tienen todas las piezas en juego y atacan.' }, { text: 'La estructura de peones', correct: false, why: 'Es secundaria cuando hay un ataque directo.' }, { text: 'Nada: está igualado', correct: false, why: 'El material es igual, pero la posición no.' }] },
    independent: { type: 'choice', fen: SEVENTH, prompt: 'Material igual. ¿Quién está mejor?', options: [{ text: 'Las blancas, por la actividad de su torre', correct: true, why: 'La torre blanca controla la columna abierta y puede entrar en la séptima.' }, { text: 'Las negras, por tener el rey más cerca', correct: false, why: 'Los reyes están igual de lejos.' }, { text: 'Igualado, porque el material es el mismo', correct: false, why: 'La actividad también cuenta.' }] },
    transfer: { type: 'choice', fen: FRENCH_ADV, prompt: 'Francesa del avance. ¿Qué plan corresponde a las negras según la estructura?', options: [{ text: 'Atacar la cadena de peones blanca por su base (d4)', correct: true, why: 'Por eso las negras presionan d4 con …c5, …Cc6 y …Db6.' }, { text: 'Atacar el rey blanco con …h5-h4', correct: false, why: 'No hay ningún objetivo allí.' }, { text: 'Cambiar todas las piezas', correct: false, why: 'Cambiar sin plan no mejora nada.' }] },
    assessment: [
      { type: 'choice', prompt: '¿Qué significa una evaluación de +1,5?', options: [{ text: 'Las blancas tienen una ventaja equivalente a peón y medio', correct: true, why: 'Las evaluaciones se miden en peones.' }, { text: 'Las negras ganan', correct: false, why: 'El signo positivo favorece a las blancas.' }, { text: 'Faltan 1,5 jugadas para el mate', correct: false, why: 'El mate se indica aparte.' }] },
      { type: 'choice', prompt: 'Tienes un peón más, pero tu rey está en el centro y el rival tiene todas sus piezas desarrolladas. ¿Qué haces?', options: [{ text: 'Priorizo poner el rey a salvo y desarrollar, aunque tenga que devolver el peón', correct: true, why: 'La seguridad del rey pesa más que un peón.' }, { text: 'Busco ganar más peones', correct: false, why: 'Con el rey expuesto, perder tiempo puede costar la partida.' }, { text: 'Cambio la dama por una pieza menor', correct: false, why: 'No tiene sentido regalar material.' }] },
      { type: 'choice', fen: OPERA_16, prompt: 'Las blancas tienen menos material. ¿Cómo evalúas la posición?', options: [{ text: 'Ganan las blancas: hay un mate forzado', correct: true, why: 'Db8+ Cxb8 Td8#. La seguridad del rey decide.' }, { text: 'Ganan las negras por el material', correct: false, why: 'El material no importa si hay mate.' }, { text: 'Igualado', correct: false, why: 'Hay un mate en dos.' }] },
    ],
  }),
];
