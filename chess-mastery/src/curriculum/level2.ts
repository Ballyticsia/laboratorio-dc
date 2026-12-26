/** Nivel 2 (aperturas: principios y castigo de errores) y nivel 3 (tácticas fundamentales). */
import { lesson, m, a } from './build';

const AFTER_E4E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
const ITA_NF6 = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
const QGAMBIT = 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2';
const SCAND = 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3';
const ITA_BC5 = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
const PASTOR_QH5 = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
const PASTOR_QF3 = 'rnbqk1nr/pppp1ppp/8/2b1p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
const PASTOR_G6_QF3 = 'r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 4';
const PASTOR_MATE = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
const PASTOR_NC6_QF3 = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
const SCOTCH4N = 'r1bqkb1r/pppp1ppp/2n2n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5';

export const LEVEL2 = [
  lesson({
    id: 'n2-principios', level: 2, module: 'aperturas', concept: 'ape-principios', requires: ['n1-candidatas'],
    title: 'Los principios de la apertura',
    summary: 'Centro, desarrollo y rey seguro. Con estas tres ideas sabrás qué jugar en los primeros movimientos sin memorizar nada.',
    intuitive: {
      text: 'La apertura es como preparar un equipo antes del partido: **todos los jugadores al campo** (desarrollo), **ocupar el medio** (centro) y **proteger al portero** (rey seguro).\n\nEl jugador que saca sus piezas más rápido suele tener la iniciativa: sus piezas atacan y las del rival todavía duermen.\n\nEn el tablero: las cuatro casillas centrales. Quien las controla tiene más espacio para maniobrar.',
      fen: AFTER_E4E5, marks: [m('d4', 'target'), m('e4', 'target'), m('d5', 'target'), m('e5', 'target')],
    },
    technical: {
      text: 'Los principios, en orden de importancia:\n\n1. **Control del centro** con peones (e4, d4) y piezas.\n2. **Desarrollo**: caballos antes que alfiles, y ambos antes que la dama y las torres.\n3. **No muevas dos veces la misma pieza** sin un motivo concreto (ganar material, evitar una amenaza).\n4. **Enroca pronto**: rey seguro y torres conectadas.\n5. **No saques la dama demasiado pronto**: el rival la perseguirá desarrollando piezas con ganancia de **tiempo**.\n\nUn **tiempo** es una jugada útil. Si el rival tiene que mover su dama tres veces mientras tú desarrollas tres piezas, ganaste tres tiempos.',
      terms: { Desarrollo: 'sacar las piezas de su casilla inicial a casillas activas.', Tiempo: 'una jugada; ganar un tiempo es hacer una jugada útil obligando al rival a hacer una inútil.', Iniciativa: 'capacidad de crear amenazas que el rival debe atender.' },
    },
    demo: {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', title: 'Demostración: la Partida de la Ópera (Morphy, 1858)',
      intro: 'Una de las partidas más famosas de la historia. Fíjate en cómo las blancas desarrollan con tiempo mientras las negras pierden jugadas.',
      moves: [
        { san: 'e4', text: 'Centro.' },
        { san: 'e5', text: 'Centro.' },
        { san: 'Nf3', text: 'Desarrolla atacando e5.' },
        { san: 'd6', text: 'Defensa Philidor: sólida pero pasiva; encierra el alfil de f8.' },
        { san: 'd4', text: 'Las blancas atacan el centro.' },
        { san: 'Bg4', text: 'Clava el caballo de f3.' },
        { san: 'dxe5', text: 'Abren el juego.' },
        { san: 'Bxf3', text: 'Las negras entregan la pareja de alfiles para no perder un peón.' },
        { san: 'Qxf3', text: 'La dama recaptura y queda activa.' },
        { san: 'dxe5', text: 'Material igualado, pero cuenta las piezas desarrolladas: blancas 2, negras 0.' },
        { san: 'Bc4', text: 'Amenaza Dxf7#. ¡Desarrollo con amenaza!', arrows: [a('c4', 'f7', 'threat'), a('f3', 'f7', 'threat')] },
        { san: 'Nf6', text: 'Las negras tapan.' },
        { san: 'Qb3', text: 'Ataque doble: f7 y b7.', arrows: [a('b3', 'f7', 'threat'), a('b3', 'b7', 'threat')] },
        { san: 'Qe7', text: 'Defiende f7, pero la dama encierra al alfil de f8.' },
        { san: 'Nc3', text: 'Morphy prefiere desarrollar antes que comer b7. Su ventaja en desarrollo decidirá la partida.' },
      ],
    },
    example: {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', intro: 'Una apertura que sigue todos los principios, jugada a jugada.',
      moves: [
        { san: 'e4', text: 'Ocupa el centro y abre la diagonal del alfil de f1 y de la dama.' },
        { san: 'e5', text: 'Las negras hacen lo mismo.' },
        { san: 'Nf3', text: 'Caballo al centro con ataque a e5.' },
        { san: 'Nc6', text: 'Desarrolla defendiendo.' },
        { san: 'Bc4', text: 'El alfil a una diagonal activa.' },
        { san: 'Bc5', text: 'Igual.' },
        { san: 'O-O', text: 'Rey seguro en la jugada 4. La torre se acerca al centro.' },
        { san: 'Nf6', text: 'Las negras desarrollan y atacan e4.' },
        { san: 'd3', text: 'Defiende e4 y abre el alfil de c1. Ya casi todas las piezas blancas están en juego.' },
      ],
    },
    guided: { type: 'move', fen: AFTER_E4E5, prompt: 'Tras 1.e4 e5, juega una jugada que siga los principios de apertura.', solutions: ['Nf3', 'Nc3', 'Bc4', 'd4'], acceptWithinCp: 60, hints: ['¿Qué pieza puede salir y además atacar algo en el centro?', 'Los caballos se desarrollan hacia el centro: f3 y c3.'], explanation: 'Cf3 desarrolla una pieza, controla el centro y ataca el peón de e5. Cumple tres objetivos en una jugada.', wrong: { Qh5: 'Sacar la dama tan pronto permite que el rival la ataque con ganancia de tiempo (…Cc6, …Cf6).', h4: 'Una jugada de peón en el flanco no ayuda al desarrollo ni al centro.', a4: 'Una jugada de peón en el flanco no ayuda al desarrollo ni al centro.' } },
    independent: { type: 'move', fen: ITA_NF6, prompt: 'Italiana. Elige una jugada que respete los principios (desarrollo o seguridad del rey).', solutions: ['O-O', 'd3', 'Nc3', 'd4'], acceptWithinCp: 60, hints: ['Tu rey sigue en el centro. ¿Puedes ponerlo a salvo ya?'], explanation: 'El enroque pone el rey a salvo y conecta las torres. d3 y Cc3 también son buenas: defienden e4 desarrollando.', wrong: { Ng5: 'Cg5 ataca f7, pero mueve por segunda vez el caballo y tras …d5 las negras desarrollan con tiempo. Hay que conocerla bien para jugarla.' } },
    transfer: { type: 'move', fen: QGAMBIT, orientation: 'b', prompt: 'Juegas con negras: 1.d4 d5 2.c4. Elige una jugada sana de apertura.', solutions: ['e6', 'c6', 'Nf6', 'dxc4'], acceptWithinCp: 60, hints: ['Puedes defender el peón de d5 con otro peón.', '…e6 y …c6 mantienen el centro firme.'], explanation: '…e6 (Gambito de Dama Rehusado) y …c6 (Eslava) defienden d5 con un peón. …dxc4 (Aceptado) también es correcto si después desarrollas rápido.' },
    assessment: [
      { type: 'move', fen: SCAND, prompt: 'Las negras sacaron la dama pronto. Desarrolla una pieza ganando un tiempo.', solutions: ['Nc3'], acceptWithinCp: 50, hints: [], explanation: 'Cc3 desarrolla y ataca la dama: las negras deben moverla otra vez.' },
      { type: 'move', fen: ITA_BC5, prompt: 'Pon tu rey a salvo.', solutions: ['O-O'], verify: 'castles', hints: [], explanation: 'El enroque corto protege al rey y conecta las torres.' },
      { type: 'choice', prompt: 'Llevas 6 jugadas: movimiste los peones a, h y g y la dama dos veces. El rival tiene 4 piezas desarrolladas. ¿Cuál es tu problema principal?', options: [{ text: 'Estoy atrasado en desarrollo: el rival tendrá la iniciativa', correct: true, why: 'Cada jugada que no desarrolla es un tiempo regalado.' }, { text: 'Ninguno: los peones de flanco controlan casillas', correct: false, why: 'Controlan casillas poco importantes y no ponen piezas en juego.' }, { text: 'Que no he cambiado ninguna pieza', correct: false, why: 'Cambiar piezas no es un objetivo en sí mismo en la apertura.' }] },
      { type: 'choice', prompt: '¿Por qué no conviene sacar la dama en las primeras jugadas?', options: [{ text: 'Porque el rival la ataca con piezas menores mientras se desarrolla, ganando tiempos', correct: true, why: 'La dama es tan valiosa que debe huir de cualquier ataque.' }, { text: 'Porque está prohibido por las reglas', correct: false, why: 'Es legal, solo suele ser mala idea.' }, { text: 'Porque la dama no puede volver a su casilla', correct: false, why: 'Sí puede volver; el problema es el tiempo perdido.' }] },
    ],
  }),

  lesson({
    id: 'n2-pastor', level: 2, module: 'aperturas', concept: 'ape-errores', requires: ['n2-principios'],
    title: 'El mate del pastor y cómo castigarlo',
    summary: 'El ataque más común contra principiantes apunta a f7. Aprende a defenderlo y a aprovechar la dama adelantada.',
    intuitive: {
      text: 'Al comienzo, la casilla **f7** (f2 para las blancas) solo está defendida por el rey. Si la dama y el alfil la atacan juntos, amenazan **mate en una jugada**.\n\nLa defensa es sencilla si **la ves venir**: tapa la diagonal o defiende f7 con otra pieza, y después **ataca la dama** desarrollando tus piezas.',
      fen: PASTOR_QH5, arrows: [a('h5', 'f7', 'threat'), a('c4', 'f7', 'threat')], marks: [m('f7', 'hanging')],
    },
    technical: {
      text: 'El esquema del pastor: **Ac4 + Dh5/Df3** atacando f7.\n\nDefensas correctas:\n- **…g6** (contra Dh5): ataca la dama y tapa su camino; ojo, comprueba antes que e5 quede defendido.\n- **…De7** o **…Df6**: defienden f7.\n- **…Cf6** (contra Df3): tapa la columna f.\n\nError típico: **…Cf6??** contra Dh5, que defiende h7 pero no f7: Dxf7# inmediato.\n\nTras defender, la dama blanca adelantada es un **blanco**: desarrolla tus piezas atacándola.',
      terms: { 'Punto débil': 'casilla que solo defiende el rey y que el rival puede atacar con varias piezas.' },
    },
    demo: {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', title: 'Demostración: la defensa correcta',
      intro: 'Las blancas intentan el mate del pastor. Las negras se defienden y después castigan la dama adelantada.',
      moves: [
        { san: 'e4', text: 'Centro.' },
        { san: 'e5', text: 'Centro.' },
        { san: 'Qh5', text: 'La dama sale pronto: ataca e5 y apunta a f7.', arrows: [a('h5', 'f7', 'threat'), a('h5', 'e5', 'threat')] },
        { san: 'Nc6', text: 'Defiende e5 desarrollando.' },
        { san: 'Bc4', text: 'Amenaza Dxf7#.', arrows: [a('c4', 'f7', 'threat')] },
        { san: 'g6', text: 'Ataca la dama y tapa la diagonal. e5 está defendido por el caballo.', arrows: [a('g6', 'h5', 'good')] },
        { san: 'Qf3', text: 'La dama vuelve a amenazar f7.' },
        { san: 'Nf6', text: 'Tapa la columna f y desarrolla. La amenaza desapareció.' },
        { san: 'Qb3', text: 'La dama insiste por otra diagonal…' },
        { san: 'Nd4', text: '…y las negras la atacan otra vez, desarrollando y amenazando c2. La dama blanca ha jugado cuatro veces; las negras tienen ventaja de desarrollo.', arrows: [a('d4', 'b3', 'threat'), a('d4', 'c2', 'threat')] },
      ],
    },
    example: {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', intro: 'Así termina cuando no se ve la amenaza.',
      moves: [
        { san: 'e4', text: 'Centro.' },
        { san: 'e5', text: 'Centro.' },
        { san: 'Bc4', text: 'El alfil apunta a f7.' },
        { san: 'Nc6', text: 'Desarrollo normal.' },
        { san: 'Qh5', text: 'Segundo atacante sobre f7. Pregunta de la rutina: ¿qué amenaza el rival?', arrows: [a('h5', 'f7', 'threat'), a('c4', 'f7', 'threat')] },
        { san: 'Nf6', text: 'Las negras atacan la dama… pero no miraron f7.' },
        { san: 'Qxf7#', text: 'Jaque mate. Una sola pregunta («¿qué amenaza?») lo habría evitado.', marks: [m('e8', 'attack')] },
      ],
    },
    guided: { type: 'move', fen: PASTOR_QH5, orientation: 'b', prompt: 'Juegas con negras. Las blancas amenazan mate. Defiéndete.', solutions: ['g6', 'Qe7', 'Qf6'], verify: 'safe', hints: ['¿Qué casilla atacan a la vez la dama y el alfil?', 'Puedes defender f7 o atacar la dama tapando su camino.'], explanation: '…g6 ataca la dama y tapa su camino hacia f7; …De7 y …Df6 defienden f7 directamente.', wrong: { Nf6: '…Cf6 ataca la dama, pero no defiende f7: Dxf7# es mate.' } },
    independent: { type: 'move', fen: PASTOR_QF3, orientation: 'b', prompt: 'Juegas con negras. Las blancas amenazan Dxf7#. Encuentra una defensa que además desarrolle.', solutions: ['Nf6', 'Qf6', 'Qe7'], verify: 'safe', hints: ['Un caballo en f6 tapa la columna f.'], explanation: '…Cf6 desarrolla y tapa la columna: la dama ya no llega a f7.' },
    transfer: { type: 'move', fen: PASTOR_MATE, prompt: 'Ahora juegas con blancas y las negras no vieron la amenaza. Castígalo.', solutions: ['Qxf7#'], verify: 'mate', hints: ['¿Qué casilla atacan la dama y el alfil a la vez?'], explanation: 'Dxf7#: f7 solo lo defendía el rey, y el alfil protege a la dama.' },
    assessment: [
      { type: 'move', fen: PASTOR_NC6_QF3, orientation: 'b', prompt: 'Negras juegan. Detecta la amenaza y defiéndete.', solutions: ['Nf6', 'Qf6', 'Qe7'], verify: 'safe', hints: [], explanation: 'Las blancas amenazaban Dxf7#. …Cf6 tapa la columna desarrollando.' },
      { type: 'move', fen: PASTOR_G6_QF3, orientation: 'b', prompt: 'Negras juegan. La dama blanca volvió a f3. ¿Qué haces?', solutions: ['Nf6', 'Qf6', 'Qe7'], verify: 'safe', hints: [], explanation: 'De nuevo amenaza Dxf7#: …Cf6 es la defensa natural.' },
      { type: 'choice', prompt: '¿Qué casilla es el punto más débil del bando negro al comienzo de la partida?', options: [{ text: 'f7, porque solo la defiende el rey', correct: true, why: 'Por eso los primeros ataques apuntan allí.' }, { text: 'e5, porque es el centro', correct: false, why: 'e5 puede defenderse con muchas piezas.' }, { text: 'a7, porque está en la esquina', correct: false, why: 'Está lejos de la acción y bien cubierta por la torre.' }] },
    ],
  }),
];

export const LEVEL3 = [
  lesson({
    id: 'n3-horquilla', level: 3, module: 'tacticas', concept: 'tac-horquilla', requires: ['n1-desprotegidas'],
    title: 'Ataque doble y horquilla',
    summary: 'Una pieza que ataca dos objetivos a la vez: el rival solo puede salvar uno.',
    intuitive: {
      text: 'Imagina que amenazas dos cosas a la vez. El rival solo tiene **una jugada** para responder, así que **una de las dos cae**.\n\nEso es un **ataque doble**. Cuando lo hace un caballo (o un peón) se llama **horquilla**, por la forma de tenedor.\n\nEn el tablero: el caballo de c7 ataca a la vez al rey y a la torre.',
      fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows: [a('c7', 'e8', 'threat'), a('c7', 'a8', 'threat')],
    },
    technical: {
      text: 'Para encontrar ataques dobles busca **objetivos**:\n\n- El **rey** (un jaque obliga a responder).\n- Piezas **sueltas** (sin defensa).\n- Piezas **más valiosas** que la que ataca.\n\nDespués busca una casilla desde la que una pieza tuya ataque **dos** de esos objetivos. El caballo es el especialista porque ataca en todas direcciones y su ataque no puede taparse.\n\nCuando la horquilla incluye un **jaque**, es aún más fuerte: el rival está obligado a atender al rey.',
      terms: { 'Ataque doble': 'jugada que crea dos amenazas a la vez.', Horquilla: 'ataque doble de un caballo o un peón.', 'Horquilla real': 'horquilla que ataca al rey y a la dama.' },
    },
    demo: {
      fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', intro: 'El caballo salta a la casilla que toca a la vez rey y torre.',
      moves: [
        { san: 'Nc7+', text: 'Jaque y ataque a la torre: horquilla.', arrows: [a('c7', 'e8', 'threat'), a('c7', 'a8', 'threat')] },
        { san: 'Kd7', text: 'El rey debe salir del jaque.' },
        { san: 'Nxa8', text: 'Y la torre cae.' },
      ],
    },
    example: {
      fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 5 4', intro: 'La horquilla de peón: un truco de apertura muy común.',
      moves: [
        { san: 'Nxe4', text: 'El caballo negro come en e4. ¿Pierde una pieza?' },
        { san: 'Nxe4', text: 'Las blancas recapturan.' },
        { san: 'd5', text: '¡Horquilla de peón! Ataca a la vez el alfil de c4 y el caballo de e4.', arrows: [a('d5', 'c4', 'threat'), a('d5', 'e4', 'threat')] },
        { san: 'Bd3', text: 'Las blancas salvan el alfil…' },
        { san: 'dxe4', text: '…y las negras recuperan la pieza. Material igualado y buen centro.' },
      ],
    },
    guided: { type: 'move', fen: 'q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', prompt: 'Busca una horquilla real (rey y dama).', solutions: ['Nc7+'], verify: 'fork', hints: ['¿Desde qué casilla el caballo toca a la vez e8 y a8?', 'Prueba c7.'], explanation: 'Cc7+ ataca rey y dama. Tras mover el rey, Cxa8.' },
    independent: { type: 'move', fen: 'r3k3/8/8/8/8/3Q4/8/4K3 w - - 0 1', prompt: 'Gana la torre con un ataque doble de la dama.', solutions: ['Qe4+'], verify: 'fork', hints: ['Busca un jaque que, además, mire hacia a8 por una diagonal.', 'Cuidado: si te pones en la columna a, la torre te captura.'], explanation: 'De4+ da jaque por la columna e y ataca la torre de a8 por la diagonal.' },
    transfer: { type: 'move', fen: '6k1/5ppp/8/4n3/8/8/3Q1P1P/6K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana la dama.', solutions: ['Nf3+'], verify: 'fork', hints: ['El caballo puede dar jaque.', '¿Qué casilla toca a la vez g1 y d2?'], explanation: '…Cf3+ ataca rey y dama: tras mover el rey, …Cxd2.' },
    assessment: [
      { type: 'move', fen: '4k3/7r/8/8/4N3/8/P7/4K3 w - - 0 1', prompt: 'Gana material.', solutions: ['Nf6+'], verify: 'fork', hints: [], explanation: 'Cf6+ ataca al rey y a la torre de h7.' },
      { type: 'move', fen: '3qk3/8/8/7N/8/8/8/4K3 b - - 0 1', orientation: 'b', prompt: 'Negras juegan y ganan una pieza.', solutions: ['Qa5+', 'Qh4+'], verify: 'fork', hints: [], explanation: '…Da5+ da jaque y ataca el caballo de h5 por la quinta fila. …Dh4+ también vale: jaque por la diagonal y ataque al caballo, que está al lado.' },
      { type: 'move', fen: '4k3/8/8/2n1b3/8/3PK3/8/8 w - - 0 1', prompt: 'Una horquilla de peón.', solutions: ['d4'], verify: 'fork', hints: [], explanation: 'd4 ataca caballo y alfil; el peón está defendido por el rey.' },
      { type: 'choice', prompt: '¿Por qué una horquilla con jaque es más fuerte que una horquilla normal?', options: [{ text: 'Porque el rival está obligado a atender el jaque y no puede salvar la otra pieza', correct: true, why: 'El jaque quita al rival la libertad de elegir.' }, { text: 'Porque el jaque gana puntos extra', correct: false, why: 'El jaque no vale material por sí mismo.' }, { text: 'Porque el caballo no puede ser capturado', correct: false, why: 'Sí puede serlo si hay una pieza que lo ataque.' }] },
    ],
  }),

  lesson({
    id: 'n3-clavada', level: 3, module: 'tacticas', concept: 'tac-clavada', requires: ['n3-horquilla'],
    title: 'La clavada',
    summary: 'Una pieza que no puede (o no debe) moverse porque dejaría expuesta a otra más valiosa detrás.',
    intuitive: {
      text: 'Una **clavada** es como sujetar una pieza con un alfiler: si se mueve, queda al descubierto algo más valioso que está detrás.\n\nEn el tablero: el caballo de c6 no puede moverse, porque el alfil daría jaque al rey de e8. Es una **clavada absoluta**.',
      fen: 'r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 1 4', arrows: [a('b5', 'e8', 'threat')], marks: [m('c6', 'focus')],
    },
    technical: {
      text: 'Hay dos tipos:\n\n- **Absoluta**: detrás está el rey. La pieza clavada **no puede moverse** legalmente.\n- **Relativa**: detrás hay otra pieza valiosa (la dama). Moverse es legal, pero cuesta material.\n\nSolo clavan las piezas de largo alcance: **alfil, torre y dama**.\n\nCómo aprovecharla: **ataca la pieza clavada** otra vez (a menudo con un peón): no puede escapar. Cómo defenderse: aparta la pieza de atrás o interpone otra.',
      terms: { 'Clavada absoluta': 'detrás de la pieza clavada está el rey.', 'Clavada relativa': 'detrás hay otra pieza (no el rey).' },
    },
    demo: {
      fen: '4k3/4q3/8/8/8/8/3K4/R7 w - - 0 1', intro: 'La torre clava la dama contra su propio rey.',
      moves: [
        { san: 'Re1', text: 'La dama no puede apartarse de la columna e: quedaría su rey en jaque.', arrows: [a('e1', 'e8', 'threat')] },
        { san: 'Qxe1+', text: 'Lo único que puede hacer la dama es capturar la torre…' },
        { san: 'Kxe1', text: '…y el rey recaptura. Las blancas cambiaron torre (5) por dama (9).' },
      ],
    },
    example: {
      fen: 'r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', intro: 'En la apertura las clavadas aparecen constantemente.',
      moves: [
        { san: 'd4', text: 'Las blancas presionan e5. El caballo de c6, clavado, no ayuda de verdad a la defensa.' },
        { san: 'Bd7', text: 'Las negras deshacen la clavada interponiendo el alfil: ahora el caballo puede moverse.' },
        { san: 'Nc3', text: 'Las blancas siguen desarrollando.' },
      ],
    },
    guided: { type: 'move', fen: '4k3/4q3/8/8/8/8/3K4/R7 w - - 0 1', prompt: 'Clava la dama negra contra su rey.', solutions: ['Re1'], verify: 'pin', hints: ['La dama y el rey están en la misma columna.', 'Pon la torre en esa columna; el rey blanco la defiende.'], explanation: 'Te1 clava la dama: tras …Dxe1+ Rxe1, ganas dama por torre.' },
    independent: { type: 'move', fen: '6k1/6pp/4q3/8/8/1P6/5PPP/5BK1 w - - 0 1', prompt: 'Gana la dama con una clavada.', solutions: ['Bc4'], verify: 'pin', hints: ['La dama y el rey negro comparten una diagonal.'], explanation: 'Ac4 clava la dama contra el rey. Si …Dxc4, bxc4.' },
    transfer: { type: 'move', fen: SCOTCH4N, orientation: 'b', prompt: 'Juegas con negras (Escocesa de cuatro caballos). Clava una pieza blanca.', solutions: ['Bb4'], verify: 'pin', hints: ['¿Qué pieza blanca está entre tu alfil y el rey blanco?'], explanation: '…Ab4 clava el caballo de c3 contra el rey: ya no defiende e4.' },
    assessment: [
      { type: 'move', fen: '7k/6p1/8/7q/8/8/P5K1/R7 w - - 0 1', prompt: 'Gana material con una clavada.', solutions: ['Rh1'], verify: 'pin', hints: [], explanation: 'Th1 clava la dama contra el rey en la columna h.' },
      { type: 'move', fen: 'r3k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', prompt: 'Inmoviliza el caballo negro.', solutions: ['Bb5'], verify: 'pin', hints: [], explanation: 'Ab5 clava el caballo contra el rey.' },
      { type: 'choice', prompt: '¿Qué diferencia hay entre una clavada absoluta y una relativa?', options: [{ text: 'En la absoluta la pieza de atrás es el rey y moverse es ilegal; en la relativa es legal pero pierde material', correct: true, why: 'Exacto.' }, { text: 'La absoluta la hace la dama y la relativa el alfil', correct: false, why: 'Depende de lo que hay detrás, no de quién clava.' }, { text: 'No hay diferencia', correct: false, why: 'La diferencia es enorme: una pieza clavada al rey no puede ni defender.' }] },
    ],
  }),

  lesson({
    id: 'n3-enfilada', level: 3, module: 'tacticas', concept: 'tac-enfilada', requires: ['n3-clavada'],
    title: 'La enfilada',
    summary: 'Una clavada al revés: atacas la pieza valiosa de delante; cuando se aparta, capturas la de atrás.',
    intuitive: {
      text: 'En la **enfilada** la pieza más valiosa está **delante**. Al atacarla, tiene que apartarse… y deja desprotegida la pieza que estaba detrás.\n\nEn el tablero: el alfil da jaque y, cuando el rey se aparte, captura la dama.',
      fen: '6B1/8/4k3/8/8/1q6/8/K7 b - - 0 1', arrows: [a('g8', 'e6', 'threat'), a('e6', 'b3', 'alt')],
    },
    technical: {
      text: 'Patrón: **atacante → pieza valiosa → pieza que capturas**, todas en la misma línea.\n\nLa enfilada más común es con **jaque**: el rey debe apartarse sí o sí. Búscala en los finales, cuando rey y torres o dama quedan alineados.\n\nComo en la clavada, solo la ejecutan **alfil, torre y dama**.',
      terms: { Enfilada: 'ataque a una pieza valiosa que, al apartarse, deja expuesta otra en la misma línea.' },
    },
    demo: {
      fen: '8/7B/4k3/8/8/1q6/8/K7 w - - 0 1', intro: 'El alfil busca la diagonal del rey y la dama.',
      moves: [
        { san: 'Bg8+', text: 'Jaque por la diagonal g8–b3. Detrás del rey está la dama.', arrows: [a('g8', 'b3', 'threat')] },
        { san: 'Kd6', text: 'El rey se aparta…' },
        { san: 'Bxb3', text: '…y la dama cae.' },
      ],
    },
    example: {
      fen: '8/8/8/8/3k3r/8/8/R5K1 w - - 0 1', intro: 'Enfilada con torre en una fila.',
      moves: [
        { san: 'Ra4+', text: 'Jaque por la cuarta fila. Detrás del rey, la torre de h4.', arrows: [a('a4', 'h4', 'threat')] },
        { san: 'Ke5', text: 'El rey sale de la fila.' },
        { san: 'Rxh4', text: 'Y la torre negra cae.' },
      ],
    },
    guided: { type: 'move', fen: '8/4bp1p/2k5/8/8/8/6r1/Q3K3 w - - 0 1', prompt: 'Gana la torre con una enfilada.', solutions: ['Qa8+'], verify: 'skewer', hints: ['El rey negro y la torre están en la misma diagonal.', 'Da jaque desde el extremo de esa diagonal.'], wrong: { 'Qa6+': 'Es jaque, pero todavía no gana la torre. Busca el jaque desde el extremo de la diagonal donde están el rey y la torre.' }, explanation: 'Da8+ y, cuando el rey se aparte, Dxg2.' },
    independent: { type: 'move', fen: '7R/8/8/4k3/8/8/K7/4r3 w - - 0 1', prompt: 'Gana la torre negra.', solutions: ['Re8+'], verify: 'skewer', hints: ['Rey y torre negros comparten columna.'], explanation: 'Te8+ y tras mover el rey, Txe1.' },
    transfer: { type: 'move', fen: 'q7/6R1/7p/8/8/2K3P1/4BP2/7k b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana la torre blanca.', solutions: ['Qa1+', 'Qh8'], verify: 'skewer', hints: ['El rey blanco y la torre comparten diagonal.'], explanation: '…Da1+ es la enfilada: el rey tiene que apartarse y cae la torre de g7. …Dh8 también gana: clava la torre contra su rey en la misma diagonal.' },
    assessment: [
      { type: 'move', fen: '8/B7/3k4/8/8/6q1/8/K7 w - - 0 1', prompt: 'Gana la dama.', solutions: ['Bb8+'], verify: 'skewer', hints: [], explanation: 'Ab8+ y tras apartarse el rey, Axg3.' },
      { type: 'move', fen: '8/8/8/8/8/2k3q1/8/R6K w - - 0 1', prompt: 'Gana la dama.', solutions: ['Ra3+'], verify: 'skewer', hints: [], explanation: 'Ta3+ por la tercera fila; tras mover el rey, Txg3.' },
      { type: 'choice', prompt: '¿En qué se diferencia una enfilada de una clavada?', options: [{ text: 'En la enfilada la pieza valiosa está delante; en la clavada, detrás', correct: true, why: 'Es la misma geometría con el orden invertido.' }, { text: 'La enfilada solo la hace el caballo', correct: false, why: 'El caballo no ataca en línea: no puede enfilar.' }, { text: 'Son exactamente lo mismo', correct: false, why: 'El orden de las piezas cambia por completo la respuesta del rival.' }] },
    ],
  }),

  lesson({
    id: 'n3-descubierto', level: 3, module: 'tacticas', concept: 'tac-descubierto', requires: ['n3-clavada'],
    title: 'Ataque descubierto y jaque doble',
    summary: 'Una pieza se aparta y libera el ataque de otra: dos amenazas con una sola jugada.',
    intuitive: {
      text: 'Cuando una pieza se aparta de una línea, **la pieza de detrás empieza a atacar**. Si además la pieza que se mueve crea su propia amenaza, el rival tiene **dos problemas a la vez**.\n\nEn el tablero: el caballo de e4 tapa la torre. Si salta con amenaza, la torre da jaque al rey.',
      fen: '4k3/3q4/8/8/4N3/8/8/4RK2 w - - 0 1', arrows: [a('e1', 'e8', 'alt')], marks: [m('e4', 'focus')],
    },
    technical: {
      text: '- **Ataque descubierto**: al moverse una pieza, otra de largo alcance que estaba detrás ataca algo.\n- **Jaque descubierto**: el ataque liberado es un jaque. La pieza que se mueve puede ir a donde quiera (¡incluso a una casilla atacada!) porque el rival debe atender el jaque.\n- **Jaque doble**: la pieza que se mueve también da jaque. Contra un jaque doble **solo sirve mover el rey**: no se pueden tapar ni capturar dos atacantes a la vez.',
      terms: { 'Ataque descubierto': 'ataque que aparece al apartarse una pieza.', 'Jaque doble': 'jaque de dos piezas a la vez; obliga a mover el rey.' },
    },
    demo: {
      fen: '3q2k1/ppp2ppp/n7/8/8/3B4/PPP2PPP/3Q2K1 w - - 0 1', intro: 'El alfil se aparta con jaque y libera a la dama.',
      moves: [
        { san: 'Bxh7+', text: 'Jaque del alfil… y la dama de d1 ahora ataca a la dama de d8.', arrows: [a('d1', 'd8', 'threat')] },
        { san: 'Kxh7', text: 'Las negras deben atender el jaque.' },
        { san: 'Qxd8', text: 'Las blancas ganan la dama.' },
      ],
    },
    example: {
      fen: '4k3/3q4/8/8/4N3/8/8/4RK2 w - - 0 1', intro: 'Jaque descubierto con ataque a la dama.',
      moves: [
        { san: 'Nf6+', text: 'El caballo se aparta: la torre da jaque… y el caballo también. Es jaque doble, y además el caballo ataca a la dama.', arrows: [a('e1', 'e8', 'threat'), a('f6', 'e8', 'threat'), a('f6', 'd7', 'threat')] },
        { san: 'Kd8', text: 'Contra un jaque doble solo sirve mover el rey: no se puede tapar.' },
        { san: 'Nxd7', text: 'La dama cae. (Ojo: Cc5+ no bastaba; las negras taparían con …De7.)' },
      ],
    },
    guided: { type: 'move', fen: '3k4/4q3/8/8/3N4/8/8/3R1K2 w - - 0 1', prompt: 'Gana la dama con un jaque descubierto.', solutions: ['Nc6+'], verify: 'discovered', hints: ['Si el caballo se aparta, ¿quién da jaque?', 'Busca una casilla desde la que el caballo dé jaque y ataque e7 a la vez.'], explanation: 'Cc6+ es jaque doble (torre y caballo) y ataca la dama: el rey debe moverse y cae la dama. Cf5 también ataca e7, pero las negras taparían con …Dd7.' },
    independent: { type: 'move', fen: '8/4q3/8/k7/8/4B3/8/4R1K1 w - - 0 1', prompt: 'Gana la dama negra.', solutions: ['Bb6+', 'Bd2+'], verify: 'discovered', hints: ['El alfil tapa la columna de tu torre.', 'Apártalo con jaque.'], explanation: 'Ab6+ (o Ad2+) da jaque y a la vez descubre el ataque de la torre a la dama. Las negras deben atender el jaque y después Txe7.' },
    transfer: { type: 'move', fen: '4r1k1/8/8/4n3/8/8/1Q6/4K3 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana la dama blanca.', solutions: ['Nd3+'], verify: 'discovered', hints: ['Tu torre está detrás del caballo, apuntando al rey blanco.'], explanation: '…Cd3+ descubre el jaque de la torre y ataca la dama de b2.' },
    assessment: [
      { type: 'move', fen: '3q2k1/ppp2ppp/n7/8/8/3B4/PPP2PPP/3Q2K1 w - - 0 1', prompt: 'Gana la dama.', solutions: ['Bxh7+'], verify: 'discovered', hints: [], explanation: 'Axh7+ y la dama de d1 queda atacando a la de d8.' },
      { type: 'move', fen: '4k3/8/8/8/8/8/4B3/4RK2 w - - 0 1', prompt: 'Da un jaque doble.', solutions: ['Bb5+', 'Bh5+'], verify: 'double-check', hints: [], explanation: 'El alfil da jaque y descubre el de la torre: dos jaques a la vez.' },
      { type: 'choice', prompt: 'Te dan un jaque doble. ¿Qué puedes hacer?', options: [{ text: 'Solo mover el rey', correct: true, why: 'No se pueden tapar ni capturar dos atacantes con una jugada.' }, { text: 'Capturar una de las piezas que dan jaque', correct: false, why: 'La otra seguiría dando jaque.' }, { text: 'Interponer una pieza', correct: false, why: 'Solo taparías uno de los dos jaques.' }] },
    ],
  }),
];
