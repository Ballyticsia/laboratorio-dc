/**
 * Nivel 5 (continuación): patrones de mate con nombre propio, uno por uno.
 * Mate árabe, mate de Anastasia, mate de Boden y mate asfixiado (incluida la «coz de Philidor»).
 * Posiciones revisadas con Stockfish (scripts/lessons/check_lessons.py).
 */
import { lesson, m, a } from './build';

export const LEVEL5B = [
  lesson({
    id: 'n5-arabe-anastasia', level: 5, module: 'mate', concept: 'mate-torre-caballo', requires: ['n5-patrones'],
    title: 'Mate árabe y mate de Anastasia: torre y caballo',
    summary: 'Dos mates en los que el caballo encierra al rey y la torre da el golpe final.',
    intuitive: {
      text: 'La torre y el caballo forman un equipo perfecto: **la torre da el jaque** y **el caballo tapa las salidas** (y protege a la torre).\n\nEn el tablero, el **mate árabe**: la torre de h7 da jaque pegada al rey. El rey no puede capturarla porque el caballo de f6 la protege, y el caballo también controla g8.',
      fen: '7k/7R/5N2/8/8/8/8/6K1 b - - 0 1',
      marks: [m('h8', 'attack'), m('g8', 'controlled'), m('g7', 'controlled')], arrows: [a('f6', 'h7', 'good'), a('f6', 'g8', 'alt')],
    },
    technical: {
      text: '- **Mate árabe**: rey en la esquina, torre a su lado (en h7 o g8), protegida por un caballo que además cubre la otra casilla de escape. Es uno de los mates más antiguos que se conocen.\n- **Mate de Anastasia**: un caballo en **e7** cubre g8 y g6; el rey está en h7, encerrado por su propio peón de g7, y la torre da mate por la **columna h**. Muchas veces se prepara con un sacrificio de dama en h7: Cxe7+ (o Ce7+), …Rh8, Dxh7+! Rxh7, Th3#.\n\nEn los dos, cuenta las casillas del rey: el caballo se encarga de las que la torre no ve.',
      terms: { 'Mate árabe': 'torre junto al rey en la esquina, protegida por un caballo.', 'Mate de Anastasia': 'caballo en e7 y torre en la columna h contra el rey en h7.' },
    },
    demo: {
      fen: '6rk/1R5p/5N2/8/8/8/6PP/6K1 w - - 0 1', intro: 'El caballo de f6 protege h7 y ataca g8. La torre llega por la séptima fila.',
      marks: [m('h7', 'target')], arrows: [a('f6', 'h7', 'good')],
      moves: [
        { san: 'Rxh7#', text: 'Mate árabe: la torre captura en h7, protegida por el caballo. g7 la controla la torre y g8 está ocupada por la torre negra.', marks: [m('h8', 'attack'), m('g7', 'controlled'), m('g8', 'blocked')] },
      ],
    },
    example: {
      fen: 'rq3rk1/ppp2ppp/8/3N3Q/8/5R2/PPP2PPP/6K1 w - - 0 1', intro: 'El mate de Anastasia, con su sacrificio típico.',
      moves: [
        { san: 'Ne7+', text: 'El caballo da jaque desde e7 y se queda vigilando g8 y g6.', marks: [m('g8', 'controlled'), m('g6', 'controlled')] },
        { san: 'Kh8', text: 'Única casilla (f8 está ocupada por la torre).' },
        { san: 'Qxh7+', text: '¡Sacrificio de dama! Abre la columna h.' },
        { san: 'Kxh7', text: 'Obligado.' },
        { san: 'Rh3#', text: 'Mate de Anastasia: g8 y g6 las cubre el caballo, g7 es un peón negro y nada puede taparse en la columna h.', arrows: [a('h3', 'h7', 'threat')] },
      ],
    },
    guided: {
      type: 'move', fen: 'kr6/p5R1/2N5/8/8/8/PP6/1K6 w - - 0 1', prompt: 'Mate árabe en una jugada.',
      solutions: ['Rxa7#'], verify: 'mate',
      hints: ['¿Qué casilla junto al rey negro protege tu caballo?', 'El caballo de c6 protege a7.', 'Tu torre puede llegar a a7 por la séptima fila.'],
      explanation: 'Txa7#: la torre, protegida por el caballo, da jaque pegada al rey; b8 está ocupada y b7 la controla la torre.',
    },
    independent: {
      type: 'move', fen: '2r5/kppN4/8/8/8/3R4/8/7K w - - 0 1', prompt: 'Da mate en una jugada.',
      solutions: ['Ra3#'], verify: 'mate',
      hints: ['El caballo de d7 ya controla b8 y b6.', 'Falta el jaque por la columna a.'],
      explanation: 'Ta3#: el mate de Anastasia hacia el otro lado. El caballo cubre b8 y b6; el peón de b7 encierra al rey.',
    },
    transfer: {
      type: 'move', fen: '6k1/ppp2ppp/5r2/8/3n3q/8/PPP2PPP/RQ3RK1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en tres jugadas.',
      solutions: ['Ne2+'], line: ['Kh1', 'Qxh2+', 'Kxh2', 'Rh6#'], verify: 'mate',
      hints: ['Desde e2 tu caballo cubriría g1 y g3.', 'Después, sacrifica la dama para abrir la columna h.'],
      explanation: '…Ce2+ Rh1, …Dxh2+! Rxh2 y …Th6#: el mate de Anastasia con negras.',
    },
    assessment: [
      { type: 'move', fen: '6k1/6pp/8/8/8/5n2/1r5P/6RK b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en una.', solutions: ['Rxh2#'], verify: 'mate', hints: [], explanation: '…Txh2#: mate árabe; el caballo de f3 protege h2 y la torre de g1 tapa la salida.' },
      { type: 'move', fen: '7k/8/3r4/8/8/8/KPPn4/2R5 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en una.', solutions: ['Ra6#'], verify: 'mate', hints: [], explanation: '…Ta6#: el caballo de d2 cubre b1 y b3, y el peón de b2 encierra al rey.' },
      { type: 'choice', prompt: 'En el mate de Anastasia (rey en h7, caballo en e7), ¿qué casillas cubre el caballo?', options: [{ text: 'g8 y g6', correct: true, why: 'Las dos salidas que la torre de la columna h no controla.' }, { text: 'h8 y h6', correct: false, why: 'Esas las controla la torre, por la columna h.' }, { text: 'g7', correct: false, why: 'En g7 está el propio peón negro: el rey no puede ir allí.' }] },
    ],
  }),

  lesson({
    id: 'n5-boden-asfixiado', level: 5, module: 'mate', concept: 'mate-boden-asfixiado', requires: ['n5-patrones'],
    title: 'Mate de Boden y mate asfixiado',
    summary: 'Dos alfiles en diagonales cruzadas contra el rey enrocado largo, y el caballo que da mate a un rey rodeado por sus propias piezas.',
    intuitive: {
      text: 'Dos patrones en los que **las piezas del propio rey son su cárcel**.\n\nEn el tablero, el **mate de Boden**: el alfil de a6 da jaque por b7 y el de f4 controla b8 y c7. El caballo y la torre negros ocupan d7 y d8: el rey no tiene adónde ir.',
      fen: '2kr3r/p2nqppp/B1p5/8/5B2/8/PPP2PPP/6K1 b - - 0 1',
      marks: [m('c8', 'attack'), m('b8', 'controlled'), m('c7', 'controlled'), m('b7', 'controlled'), m('d7', 'blocked'), m('d8', 'blocked')],
      arrows: [a('a6', 'c8', 'threat'), a('f4', 'b8', 'alt')],
    },
    technical: {
      text: '- **Mate de Boden**: dos alfiles en **diagonales que se cruzan** (a6–c8 y h2–b8, por ejemplo) contra un rey enrocado largo. Suele llegar después de un sacrificio que abre la diagonal: Dxc6+! bxc6, Aa6#.\n- **Mate asfixiado**: el caballo da jaque a un rey que no puede moverse porque **todas sus casillas están ocupadas por sus propias piezas**. Contra el jaque de caballo no se puede tapar.\n- **La coz de Philidor**: Cf7+ Rg8, Ch6+ (jaque doble) Rh8, Dg8+!! Txg8 y Cf7#. La dama se sacrifica para que la torre tape la última salida.',
      terms: { 'Mate asfixiado': 'mate de caballo a un rey rodeado por sus propias piezas.', 'Diagonales cruzadas': 'dos diagonales de distinto sentido que se cortan cerca del rey.' },
    },
    demo: {
      fen: '2kr3r/pp1nqppp/2p5/8/5B2/5Q2/PPP2PPP/5BK1 w - - 0 1', intro: 'El sacrificio que abre la diagonal.',
      moves: [
        { san: 'Qxc6+', text: '¡La dama se entrega! El rey no puede ir a b8 (el alfil de f4) y solo el peón de b7 puede capturar.', arrows: [a('f4', 'b8', 'alt')] },
        { san: 'bxc6', text: 'Al capturar, el peón deja libre la diagonal a6–c8.' },
        { san: 'Ba6#', text: 'Mate de Boden: el alfil de a6 da jaque por b7 y el de f4 controla b8 y c7.', marks: [m('c8', 'attack'), m('b8', 'controlled'), m('c7', 'controlled')] },
      ],
    },
    example: {
      fen: 'r6k/6pp/8/6N1/2Q5/8/6PP/6K1 w - - 0 1', intro: 'La coz de Philidor: el mate asfixiado más famoso.',
      moves: [
        { san: 'Nf7+', text: 'Jaque de caballo. El rey solo puede ir a g8.' },
        { san: 'Kg8', text: '' },
        { san: 'Nh6+', text: 'Jaque doble: el caballo y la dama (por la diagonal c4–g8). Solo vale mover el rey.', arrows: [a('c4', 'g8', 'threat')] },
        { san: 'Kh8', text: 'Si …Rf8, Df7#.' },
        { san: 'Qg8+', text: '¡Sacrificio! El rey no puede capturar: el caballo de h6 protege g8.' },
        { san: 'Rxg8', text: 'La torre captura… y tapa la última salida de su rey.' },
        { san: 'Nf7#', text: 'Mate asfixiado: el rey está rodeado por su torre y sus peones.', marks: [m('h8', 'attack'), m('g8', 'blocked'), m('g7', 'blocked'), m('h7', 'blocked')] },
      ],
    },
    guided: {
      type: 'move', fen: '4rk2/4n2p/5p2/8/2B5/8/8/1KB5 w - - 0 1', prompt: 'Mate de Boden en una jugada.',
      solutions: ['Bh6#'], verify: 'mate',
      hints: ['El alfil de c4 ya controla g8 y f7.', 'Falta un jaque del otro alfil por la diagonal que pasa por g7.'],
      explanation: 'Ah6#: los dos alfiles se cruzan. g8 y f7 las cubre el alfil de c4; g7, el de h6; e7 y e8 están ocupadas.',
    },
    independent: {
      type: 'move', fen: '3r3k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1', prompt: 'Mate en dos jugadas.',
      solutions: ['Qg8+'], line: ['Rxg8', 'Nf7#'], verify: 'mate',
      hints: ['Tu caballo de h6 protege g8.', 'Si la torre negra captura en g8, ¿qué casilla queda para el caballo?'],
      explanation: 'Dg8+! Txg8 y Cf7#: la torre tapa la última salida y el caballo da mate asfixiado.',
    },
    transfer: {
      type: 'move', fen: '5bk1/ppp2ppp/5q2/5b2/8/2P5/PP1NQPPP/2KR3R b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en dos.',
      solutions: ['Qxc3+'], line: ['bxc3', 'Ba3#'], verify: 'mate',
      hints: ['Tu alfil de f5 ya controla b1 y c2.', 'Abre la diagonal a3–c1 con un sacrificio.'],
      explanation: '…Dxc3+! bxc3 y …Aa3#: mate de Boden con negras. Es la misma idea con la que Boden ganó a Schulder en Londres, en 1853.',
    },
    assessment: [
      { type: 'move', fen: '6k1/6pp/1q6/8/8/7n/6PP/3R3K b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en dos.', solutions: ['Qg1+'], line: ['Rxg1', 'Nf2#'], verify: 'mate', hints: [], explanation: '…Dg1+! Txg1 y …Cf2#: mate asfixiado.' },
      { type: 'move', fen: 'kr6/pp6/8/1N6/8/8/8/1K6 w - - 0 1', prompt: 'Da mate en una.', solutions: ['Nc7#'], verify: 'mate', hints: [], explanation: 'Cc7#: el rey está rodeado por su torre y sus peones.' },
      { type: 'move', fen: '5bk1/8/8/5b2/8/2P5/P2N4/2KR4 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en una.', solutions: ['Ba3#'], verify: 'mate', hints: [], explanation: '…Aa3#: el alfil de f5 cubre b1 y c2; el de a3 da jaque por b2.' },
      { type: 'choice', prompt: '¿Por qué contra un mate asfixiado no hay defensa posible una vez que llega el jaque?', options: [{ text: 'Porque el jaque de caballo no se puede tapar y el rey no tiene casillas libres', correct: true, why: 'Solo quedaría capturar al caballo, y en el patrón nadie puede.' }, { text: 'Porque el caballo está defendido', correct: false, why: 'En el mate asfixiado el caballo suele estar suelto: lo importante es que nadie puede capturarlo.' }, { text: 'Porque siempre es jaque doble', correct: false, why: 'El jaque doble aparece en la preparación (Ch6+), no en el mate final.' }] },
    ],
  }),
];
