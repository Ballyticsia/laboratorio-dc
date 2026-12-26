/**
 * Nivel 3 (continuación): golpes tácticos combinados.
 * Desviación, atracción, eliminación del defensor, sobrecarga, interferencia,
 * jugada intermedia y piezas atrapadas.
 *
 * Todas las posiciones y soluciones se revisaron con Stockfish (scripts/lessons/check_lessons.py):
 * la solución es la mejor jugada y no hay otra igual de buena sin aceptar.
 */
import { lesson, m, a } from './build';

export const LEVEL3B = [
  lesson({
    id: 'n3-desviacion', level: 3, module: 'tacticas', concept: 'tac-desviacion', requires: ['n3-clavada'],
    title: 'La desviación: aparta al defensor',
    summary: 'Una pieza rival cumple una tarea importante. Con un jaque o un sacrificio la obligas a abandonarla.',
    intuitive: {
      text: 'Muchas posiciones se sostienen gracias a **una sola pieza** que defiende algo vital. Si la obligas a irse, todo se derrumba.\n\nEn el tablero: las blancas amenazan **Dg7#**. Lo único que lo impide es la dama negra de c7, que vigila g7 por la séptima fila. ¿Cómo la sacas de ahí?',
      fen: '6k1/ppq4p/5P1Q/4N3/8/8/r4PPP/3R2K1 w - - 0 1',
      marks: [m('g7', 'target'), m('c7', 'defend')], arrows: [a('c7', 'g7', 'alt'), a('h6', 'g7', 'threat')],
    },
    technical: {
      text: 'Pasos para encontrar una desviación:\n\n1. Busca **qué casilla o pieza quieres atacar** (una casilla de mate, una pieza valiosa).\n2. Pregunta **quién la defiende**. Si es una sola pieza, es tu objetivo.\n3. Busca una jugada **forzada** que obligue a ese defensor a moverse: un jaque que tenga que capturar, una pieza ofrecida que no pueda rechazar.\n\nLa jugada que desvía suele ser un **sacrificio**: entregas material porque lo que ganas después vale mucho más.',
      terms: { Desviación: 'jugada que obliga a una pieza defensora a abandonar su tarea.', 'Casilla de mate': 'casilla desde la que tu pieza daría jaque mate.' },
    },
    demo: {
      fen: '6k1/ppq4p/5P1Q/4N3/8/8/r4PPP/3R2K1 w - - 0 1', intro: 'La torre se ofrece con jaque para sacar a la dama de la séptima fila.',
      moves: [
        { san: 'Rd8+', text: 'Jaque por la octava fila. El rey no puede moverse (f7 la cubre el caballo, g7 la dama y el peón) y nada puede taparse en e8 o f8.', arrows: [a('d8', 'g8', 'threat'), a('c7', 'd8', 'alt')] },
        { san: 'Qxd8', text: 'Lo único legal es capturar con la dama. Pero así abandona la séptima fila…', marks: [m('g7', 'target')] },
        { san: 'Qg7#', text: 'Mate. La dama blanca, protegida por el peón de f6, llega a g7 y ya nadie la defiende.', marks: [m('g8', 'attack')] },
      ],
    },
    example: {
      fen: '6k1/pp3q1p/5P1Q/8/8/8/5PPP/3R2K1 w - - 0 1', intro: 'Ahora la dama negra defiende g7 desde f7. El mismo golpe funciona.',
      moves: [
        { san: 'Rd8+', text: 'Jaque. Las negras solo pueden tapar con la dama en e8 o en f8.', arrows: [a('d8', 'g8', 'threat')] },
        { san: 'Qe8', text: 'Si tapa en f8, la dama queda clavada por la torre y tampoco podría capturar en g7.' },
        { san: 'Qg7#', text: 'Mate: la dama dejó la séptima fila y g7 quedó sin defensa.' },
      ],
    },
    guided: {
      type: 'move', fen: '1k6/p4qpp/Q1P5/3N4/8/8/PPP4r/1K2R3 w - - 0 1', prompt: 'Las blancas amenazan Db7#. Desvía a la dama que lo impide.',
      solutions: ['Re8+'], line: ['Qxe8', 'Qb7#'], verify: 'mate',
      hints: ['¿Qué pieza negra defiende b7?', 'La dama de f7 defiende b7 por la séptima fila. Ofrécele algo que esté obligada a capturar.', 'Un jaque de la torre en la octava fila.'],
      explanation: 'Te8+ obliga a …Dxe8 (el rey no tiene casillas) y la dama abandona la séptima fila: Db7#.',
      wrong: { Qb7: 'La dama de f7 captura en b7: todavía la defiende.' },
    },
    independent: {
      type: 'move', fen: '1k6/p1q3pp/Q1P5/8/8/8/PPP5/1K2R3 w - - 0 1', prompt: 'Da mate en dos jugadas.',
      solutions: ['Re8+'], line: ['Qd8', 'Qb7#'], verify: 'mate',
      hints: ['La dama negra de c7 defiende b7.', 'Oblígala a salir de la séptima fila con un jaque.'],
      explanation: 'Te8+ obliga a la dama a tapar en d8 o en c8. Si …Dd8, deja de vigilar b7: Db7#. Si …Dc8, Txc8# (la dama de a6 protege c8).',
    },
    transfer: {
      type: 'move', fen: '3r2k1/R4ppp/8/8/4n3/5p1q/PPQ4P/6K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Las negras amenazan …Dg2#. Desvía a la dama blanca.',
      solutions: ['Rd1+'], line: ['Qxd1', 'Qg2#'], verify: 'mate',
      hints: ['La dama blanca de c2 vigila g2 por la segunda fila.', 'Tu torre puede dar jaque en la primera fila.'],
      explanation: '…Td1+ obliga a Dxd1: la dama abandona la segunda fila y …Dg2# (protegida por el peón de f3).',
    },
    assessment: [
      { type: 'move', fen: '3r2k1/5ppp/8/8/8/5p1q/PP3Q1P/6K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en dos.', solutions: ['Rd1+'], line: ['Qe1', 'Qg2#'], verify: 'mate', hints: [], explanation: '…Td1+ y la dama blanca debe tapar en e1 o f1: deja de vigilar g2 y llega …Dg2#.' },
      { type: 'choice', fen: '6k1/ppq4p/5P1Q/4N3/8/8/r4PPP/3R2K1 w - - 0 1', prompt: '¿Por qué Dg7 todavía no es mate en esta posición?', options: [{ text: 'Porque la dama de c7 defiende g7 y la capturaría', correct: true, why: 'Exacto: primero hay que desviar a esa dama.' }, { text: 'Porque el rey negro puede escapar a f8', correct: false, why: 'Con la dama en g7, f8 también quedaría controlada.' }, { text: 'Porque el peón de h7 defiende g7', correct: false, why: 'Los peones negros capturan hacia abajo: h7 defiende g6, no g7.' }] },
      { type: 'choice', prompt: '¿Qué tiene que tener la jugada que desvía para funcionar?', options: [{ text: 'Debe ser forzada: un jaque o una amenaza que el rival no pueda ignorar', correct: true, why: 'Si el rival puede no aceptarla, el defensor se queda en su sitio.' }, { text: 'Debe ganar material de inmediato', correct: false, why: 'Al contrario: muchas veces es un sacrificio.' }, { text: 'Debe hacerla siempre la dama', correct: false, why: 'Cualquier pieza puede desviar; en los ejemplos lo hace la torre.' }] },
    ],
  }),

  lesson({
    id: 'n3-atraccion', level: 3, module: 'tacticas', concept: 'tac-atraccion', requires: ['n3-desviacion'],
    title: 'La atracción: lleva al rey a una casilla mala',
    summary: 'Con un sacrificio obligas a una pieza (casi siempre el rey) a ir a la casilla donde te conviene: allí cae en una horquilla o en un mate.',
    intuitive: {
      text: 'La desviación **saca** a una pieza de su sitio. La atracción hace lo contrario: la **atrae** a una casilla concreta, donde la espera un golpe.\n\nEn el tablero: si el rey negro estuviera en h8, el caballo de e5 podría capturar en f7 dando jaque **y** atacando a la dama de d6 a la vez. ¿Cómo lo llevas a h8?',
      fen: 'r5k1/pp3pp1/3q4/4N3/3P4/3B4/PP3PP1/6KR w - - 0 1',
      marks: [m('h8', 'target'), m('f7', 'target')], arrows: [a('e5', 'f7', 'alt')],
    },
    technical: {
      text: 'Cómo pensar una atracción:\n\n1. Imagina **dónde te gustaría que estuviera** el rey (o la dama) del rival para que funcione una horquilla, una clavada o un mate.\n2. Busca un **sacrificio en esa casilla** que tenga que capturar.\n3. Calcula hasta el final: el sacrificio solo vale si el golpe siguiente recupera más de lo que entregaste.\n\nLos sacrificios de atracción más comunes son con jaque, porque el rival no tiene tiempo de pensar en otra cosa.',
      terms: { Atracción: 'sacrificio que obliga a una pieza a ir a una casilla donde sufrirá un golpe táctico.', Sacrificio: 'entregar material a cambio de una ventaja mayor.' },
    },
    demo: {
      fen: 'r5k1/pp3pp1/3q4/4N3/3P4/3B4/PP3PP1/6KR w - - 0 1', intro: 'La torre se entrega en h8 para atraer al rey.',
      moves: [
        { san: 'Rh8+', text: '¡Sacrificio! El rey está obligado a capturar.', arrows: [a('h1', 'h8', 'main')] },
        { san: 'Kxh8', text: 'Ahora el rey está en h8… justo donde lo queríamos.' },
        { san: 'Nxf7+', text: 'Horquilla: jaque al rey y ataque a la dama de d6.', arrows: [a('f7', 'h8', 'threat'), a('f7', 'd6', 'threat')] },
        { san: 'Kg8', text: 'El rey debe moverse.' },
        { san: 'Nxd6', text: 'Las blancas entregaron una torre (5) y ganaron la dama (9) y un peón.' },
      ],
    },
    example: {
      fen: '5rk1/pp3pp1/1q4B1/8/8/8/PP3PP1/3Q2KR w - - 0 1', intro: 'La atracción también sirve para dar mate.',
      moves: [
        { san: 'Rh8+', text: 'La torre se ofrece en h8. El rey no puede ir a h7 (la torre y el alfil la controlan).', arrows: [a('h1', 'h8', 'main')] },
        { san: 'Kxh8', text: 'El rey queda en la columna h, la columna de la dama blanca.' },
        { san: 'Qh5+', text: 'Jaque. No hay nada que tapar en h6 o h7.', arrows: [a('h5', 'h8', 'threat')] },
        { san: 'Kg8', text: 'Única casilla.' },
        { san: 'Qh7#', text: 'Mate: la dama, protegida por el alfil de g6, y el rey encerrado por su torre de f8.', marks: [m('f8', 'blocked'), m('f7', 'blocked')] },
      ],
    },
    guided: {
      type: 'move', fen: '1k5r/1pp3pp/4q3/3N4/4P3/4B3/1PP3PP/RK6 w - - 0 1', prompt: 'Gana la dama negra con una atracción.',
      solutions: ['Ra8+'], line: ['Kxa8', 'Nxc7+', 'Kb8', 'Nxe6'], verify: 'wins-material',
      hints: ['¿Desde qué casilla tu caballo atacaría al mismo tiempo el rey y la dama?', 'Desde c7, el caballo ataca a8 y e6. Necesitas al rey en a8.', 'Sacrifica la torre en a8.'],
      explanation: 'Ta8+ Rxa8 y Cxc7+ es una horquilla al rey y a la dama: entregas una torre y ganas la dama.',
      wrong: { 'Nxc7': 'Sin el rey en a8 no es jaque: las negras salvan la dama.' },
    },
    independent: {
      type: 'move', fen: '1kr5/1pp3pp/1B4q1/8/8/8/1PP3PP/RK2Q3 w - - 0 1', prompt: 'Mate en tres jugadas.',
      solutions: ['Ra8+'], line: ['Kxa8', 'Qa5+', 'Kb8', 'Qa7#'], verify: 'mate',
      hints: ['Si el rey estuviera en a8, tu dama podría darle jaque por la columna a.', 'Ofrece la torre en a8.'],
      explanation: 'Ta8+ Rxa8, Da5+ Rb8 y Da7#: la dama protegida por el alfil, el rey encerrado por su propia torre de c8.',
    },
    transfer: {
      type: 'move', fen: '6kr/pp3pp1/3b4/3p4/4n3/3Q4/PP3PP1/R5K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana la dama blanca.',
      solutions: ['Rh1+'], line: ['Kxh1', 'Nxf2+', 'Kg1', 'Nxd3'], verify: 'wins-material',
      hints: ['Tu caballo desde f2 atacaría h1 y d3.', 'Lleva al rey blanco a h1.'],
      explanation: '…Th1+ Rxh1 y …Cxf2+ ataca al rey y a la dama de d3 a la vez.',
    },
    assessment: [
      { type: 'move', fen: '3q2kr/pp3pp1/8/8/8/1Q4b1/PP3PP1/5RK1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Mate en tres.', solutions: ['Rh1+'], line: ['Kxh1', 'Qh4+', 'Kg1', 'Qh2#'], verify: 'mate', hints: [], explanation: '…Th1+ Rxh1, …Dh4+ Rg1 y …Dh2#: la dama protegida por el alfil de g3.' },
      { type: 'choice', prompt: '¿En qué se diferencian la desviación y la atracción?', options: [{ text: 'La desviación saca a una pieza de su puesto; la atracción la lleva a una casilla concreta donde sufre un golpe', correct: true, why: 'Son dos caras de la misma idea: controlar dónde está la pieza rival.' }, { text: 'La atracción siempre da mate y la desviación nunca', correct: false, why: 'Las dos pueden ganar material o dar mate.' }, { text: 'Son lo mismo', correct: false, why: 'En la atracción importa la casilla de llegada; en la desviación, la casilla que se abandona.' }] },
      { type: 'choice', fen: 'r5k1/pp3pp1/3q4/4N3/3P4/3B4/PP3PP1/6KR w - - 0 1', prompt: 'Antes de sacrificar la torre en h8, ¿qué debes comprobar?', options: [{ text: 'Que después de …Rxh8 la horquilla Cxf7+ gane la dama', correct: true, why: 'Un sacrificio se calcula hasta el final: entregas 5 y debes ganar más.' }, { text: 'Que la torre esté defendida en h8', correct: false, why: 'Si estuviera defendida, el rey no podría capturarla y no habría atracción.' }, { text: 'Nada: los sacrificios con jaque siempre funcionan', correct: false, why: 'Muchos sacrificios con jaque solo pierden material.' }] },
    ],
  }),

  lesson({
    id: 'n3-eliminacion', level: 3, module: 'tacticas', concept: 'tac-eliminacion', requires: ['n3-desviacion'],
    title: 'Eliminación del defensor',
    summary: 'Si una pieza está defendida por una sola pieza, captura (o cambia) al defensor y la pieza queda colgando.',
    intuitive: {
      text: 'A veces no hace falta desviar al defensor: **basta con capturarlo**.\n\nEn el tablero: la torre de d1 ataca al alfil de d5, pero el caballo de f6 lo defiende. Si el caballo desaparece, el alfil cae.',
      fen: '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w - - 0 1',
      marks: [m('d5', 'target'), m('f6', 'defend')], arrows: [a('d1', 'd5', 'threat'), a('f6', 'd5', 'alt'), a('g5', 'f6', 'main')],
    },
    technical: {
      text: 'Haz siempre el **recuento**: ¿cuántas veces atacas una pieza y cuántas veces está defendida?\n\n- Si los defensores son tantos como los atacantes, **elimina uno** y ganas la pieza.\n- El defensor puede eliminarse con una captura, con un cambio o haciéndolo huir con una amenaza.\n- Vale también para casillas de mate: si un caballo en f6 defiende h7, eliminarlo puede abrir el camino al mate.\n\nOjo: el cambio debe ser favorable o, como mínimo, igualado. Entregar un alfil (3) para ganar un alfil (3) y un peón está bien; entregar la dama, no.',
      terms: { Recuento: 'comparar cuántas piezas atacan una casilla y cuántas la defienden.', Defensor: 'pieza que protege a otra o a una casilla.' },
    },
    demo: {
      fen: '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w - - 0 1', intro: 'El alfil elimina al único defensor del alfil de d5.',
      moves: [
        { san: 'Bxf6', text: 'Las blancas cambian su alfil por el caballo que defendía d5.', arrows: [a('d1', 'd5', 'threat')] },
        { san: 'gxf6', text: 'Las negras recapturan, pero ahora el alfil de d5 está solo.' },
        { san: 'Rxd5', text: 'Las blancas ganan una pieza entera.' },
      ],
    },
    example: {
      fen: '5rk1/5ppp/5n2/8/7Q/3B1R2/5PPP/6K1 w - - 0 1', intro: 'Eliminar al defensor también abre el camino al mate.',
      marks: [m('h7', 'target'), m('f6', 'defend')],
      moves: [
        { san: 'Rxf6', text: 'La dama y el alfil apuntan a h7; el caballo de f6 era el único que lo defendía. Si …gxf6, Dxh7#.', arrows: [a('h4', 'h7', 'threat'), a('d3', 'h7', 'threat')] },
        { san: 'g6', text: 'Las negras no pueden recapturar: tapan la diagonal del alfil para evitar el mate.' },
        { san: 'Qd4', text: 'Las blancas tienen una pieza de más y el ataque sigue: la dama se une por la diagonal larga.' },
      ],
    },
    guided: {
      type: 'move', fen: '1kr3q1/ppp5/2n5/8/Q7/2R1B3/PPP5/1K6 w - - 0 1', prompt: 'Tu dama amenaza mate en a7, pero el caballo de c6 lo defiende. Elimínalo.',
      solutions: ['Rxc6'], verify: 'wins-material',
      hints: ['¿Qué pieza negra defiende a7?', 'El caballo de c6. Tu torre puede capturarlo.'],
      explanation: 'Txc6: si …bxc6, Dxa7+ con un ataque decisivo. Si no recapturan, tienes una pieza de más y la amenaza Dxa7# sigue en pie.',
    },
    independent: {
      type: 'move', fen: '1k6/ppp3pp/2n5/1B2b3/8/8/PPP5/1K2R3 w - - 0 1', prompt: 'Gana una pieza.',
      solutions: ['Bxc6'], line: ['bxc6', 'Rxe5'], verify: 'wins-material',
      hints: ['Tu torre ataca al alfil de e5. ¿Quién lo defiende?', 'Elimina al caballo de c6.'],
      explanation: 'Axc6: el caballo era el único defensor del alfil de e5. Recapturen o no, Txe5 gana una pieza.',
    },
    transfer: {
      type: 'move', fen: '3r2k1/5ppp/8/8/3B2b1/5N2/PP3PPP/6K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana una pieza.',
      solutions: ['Bxf3'], line: ['gxf3', 'Rxd4'], verify: 'wins-material',
      hints: ['Tu torre ataca al alfil de d4.', '¿Qué pieza blanca lo defiende?'],
      explanation: '…Axf3: el caballo era el único defensor de d4. Tras gxf3, …Txd4.',
    },
    assessment: [
      { type: 'move', fen: 'r4rk1/ppq2ppp/5n2/6BQ/8/3B4/PP3PPP/R4RK1 w - - 0 1', prompt: 'La dama y el alfil apuntan a h7. Encuentra la jugada que gana.', solutions: ['Bxf6'], verify: 'wins-material', hints: [], explanation: 'Axf6 elimina al defensor de h7: si …gxf6, Dxh7#, y las negras pierden la pieza o el rey.' },
      { type: 'choice', prompt: 'Atacas una pieza dos veces y está defendida dos veces. ¿Qué buscas?', options: [{ text: 'Eliminar o desviar a uno de los defensores', correct: true, why: 'Así los atacantes superan a los defensores.' }, { text: 'Capturar ya: atacar dos veces siempre gana', correct: false, why: 'Con dos atacantes y dos defensores, el cambio queda igualado.' }, { text: 'Retirarte: no se puede ganar', correct: false, why: 'Basta con quitar un defensor.' }] },
      { type: 'choice', prompt: '¿Cuándo NO conviene eliminar al defensor?', options: [{ text: 'Cuando para capturarlo entregas más material del que vas a ganar', correct: true, why: 'Haz siempre la cuenta completa del cambio.' }, { text: 'Cuando el defensor es un caballo', correct: false, why: 'El tipo de pieza da igual; importa el balance final.' }, { text: 'Nunca: siempre conviene', correct: false, why: 'Si entregas la dama por un caballo para ganar un peón, pierdes.' }] },
    ],
  }),

  lesson({
    id: 'n3-sobrecarga', level: 3, module: 'tacticas', concept: 'tac-sobrecarga', requires: ['n3-eliminacion'],
    title: 'La sobrecarga: un defensor con dos tareas',
    summary: 'Cuando una pieza defiende dos cosas a la vez, no puede cumplir con las dos: ataca una y la otra queda sin defensa.',
    intuitive: {
      text: 'Una pieza **sobrecargada** es como un portero que tiene que cubrir dos arcos: si le tiras a uno, el otro queda vacío.\n\nEn el tablero: la torre de d8 defiende a la dama de d6… y también la octava fila, donde la torre blanca podría dar mate en e8.',
      fen: '3r2k1/5ppp/3q4/8/8/3Q4/5PPP/4R1K1 w - - 0 1',
      marks: [m('d8', 'defend'), m('e8', 'target')], arrows: [a('d8', 'd6', 'alt'), a('d8', 'e8', 'alt'), a('e1', 'e8', 'threat')],
    },
    technical: {
      text: 'Cómo detectarla:\n\n1. Para cada pieza rival, pregúntate **qué defiende**.\n2. Si defiende **dos cosas** (dos piezas, o una pieza y una casilla de mate), está sobrecargada.\n3. Ataca o captura una de ellas: si el defensor responde, abandona la otra.\n\nLas tareas más típicas de una pieza sobrecargada: defender la **última fila**, defender una pieza y vigilar una **casilla de mate**.',
      terms: { Sobrecarga: 'una pieza tiene más tareas defensivas de las que puede cumplir.' },
    },
    demo: {
      fen: '3r2k1/5ppp/3q4/8/8/3Q4/5PPP/4R1K1 w - - 0 1', intro: 'Las blancas capturan la dama: la torre no puede recapturar.',
      moves: [
        { san: 'Qxd6', text: 'La dama de d6 parecía defendida por la torre…', arrows: [a('d8', 'd6', 'alt')] },
        { san: 'Rxd6', text: 'Si la torre recaptura, abandona la octava fila.' },
        { san: 'Re8#', text: 'Mate en la última fila. Por eso, en la partida, las negras no pueden recapturar y quedan con una dama menos.' },
      ],
    },
    example: {
      fen: 'r4rk1/ppq2ppp/5n2/3b4/7Q/2NB4/PP3PPP/R4RK1 w - - 0 1', intro: 'Aquí el sobrecargado es el caballo de f6: defiende al alfil de d5 y la casilla h7.',
      marks: [m('f6', 'defend'), m('h7', 'target'), m('d5', 'target')],
      moves: [
        { san: 'Nxd5', text: 'Si …Cxd5, Dxh7# (la dama y el alfil apuntan a h7). Y además el caballo de d5 ataca a la dama de c7.', arrows: [a('h4', 'h7', 'threat'), a('d5', 'c7', 'threat')] },
        { san: 'h6', text: 'Las negras no pueden recapturar. Juegan …h6 para dar aire al rey.' },
        { san: 'Nxc7', text: 'Las blancas ganan alfil y dama.' },
      ],
    },
    guided: {
      type: 'move', fen: '3r2k1/1b3ppp/2nb4/8/8/8/3Q1PPP/4R1K1 w - - 0 1', prompt: 'La torre de d8 tiene dos tareas. Aprovéchalo.',
      solutions: ['Qxd6'],
      hints: ['¿Qué defiende la torre de d8?', 'Defiende al alfil de d6 y la casilla e8.', 'Captura el alfil: si la torre recaptura, Te8#.'],
      explanation: 'Dxd6: si …Txd6, Te8#. Las negras pierden el alfil.',
    },
    independent: {
      type: 'move', fen: '2r3k1/1b3ppp/8/2n4n/8/2Q5/5PPP/4R1K1 w - - 0 1', prompt: 'Gana una pieza.',
      solutions: ['Qxc5'],
      hints: ['La torre de c8 defiende dos cosas.'],
      explanation: 'Dxc5: la torre no puede recapturar porque dejaría la octava fila y Te8#.',
    },
    transfer: {
      type: 'move', fen: '4r1k1/3q1ppp/8/8/8/2NB4/1B3PPP/3R2K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana una pieza.',
      solutions: ['Qxd3'],
      hints: ['¿Qué defiende la torre blanca de d1?'],
      explanation: '…Dxd3: si Txd3, …Te1#. La torre blanca defendía el alfil y la primera fila.',
    },
    assessment: [
      { type: 'move', fen: 'r4rk1/pp3ppp/2nb4/7q/3B4/5N2/PPQ2PPP/R4RK1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana material.', solutions: ['Nxd4'], hints: [], explanation: '…Cxd4: el caballo de f3 defiende d4 y h2 a la vez. Si Cxd4, …Dxh2#. Y tu caballo de d4 ataca además a la dama de c2.' },
      { type: 'move', fen: '2r3k1/5ppp/8/2q5/8/2Q5/5PPP/4R1K1 w - - 0 1', prompt: 'Gana la dama.', solutions: ['Qxc5'], verify: 'wins-material', hints: [], explanation: 'Dxc5: la torre de c8 no puede recapturar por el mate en e8.' },
      { type: 'choice', prompt: '¿Cuál es la tarea más típica de una pieza sobrecargada?', options: [{ text: 'Defender la última fila y, a la vez, otra pieza', correct: true, why: 'Es el caso de todos los ejercicios de esta lección.' }, { text: 'Atacar dos piezas rivales', correct: false, why: 'Eso es un ataque doble, no una sobrecarga.' }, { text: 'Estar clavada', correct: false, why: 'Una pieza clavada tiene otro problema: no puede moverse.' }] },
    ],
  }),

  lesson({
    id: 'n3-interferencia', level: 3, module: 'tacticas', concept: 'tac-interferencia', requires: ['n3-sobrecarga'],
    title: 'La interferencia: corta la línea de defensa',
    summary: 'Pones una pieza en medio de la línea por la que el rival defiende algo. La defensa queda cortada.',
    intuitive: {
      text: 'Las torres, los alfiles y la dama defienden **a distancia**, a lo largo de una línea. Si colocas una pieza **en medio**, la línea se corta.\n\nEn el tablero: el peón de d7 quiere coronar en d8, pero la torre de a8 lo vigila por la octava fila. ¿Qué pasa si una pieza blanca se pone en c8?',
      fen: 'r7/3P2k1/8/8/8/8/6PK/2R5 w - - 0 1',
      marks: [m('d8', 'target'), m('c8', 'focus')], arrows: [a('a8', 'd8', 'alt'), a('c1', 'c8', 'main')],
    },
    technical: {
      text: 'La interferencia funciona cuando el rival **no puede retirar la pieza que estorba** sin perder otra cosa:\n\n- Si captura la pieza que interfiere, a menudo se abre otra amenaza (por ejemplo, el peón captura y corona).\n- Si no la captura, la línea sigue cortada.\n\nBúscala cuando una pieza de largo alcance (torre, alfil o dama) sea **el único defensor** de una casilla clave.',
      terms: { Interferencia: 'colocar una pieza entre una pieza defensora y lo que defiende.' },
    },
    demo: {
      fen: 'r7/3P2k1/8/8/8/8/6PK/2R5 w - - 0 1', intro: 'La torre se interpone en c8.',
      moves: [
        { san: 'Rc8', text: 'Ahora la torre de a8 ya no vigila d8: amenaza d8=D.', arrows: [a('a8', 'c8', 'alt')] },
        { san: 'Rxc8', text: 'Si la torre negra captura…' },
        { san: 'dxc8=Q', text: '…el peón captura en c8 y corona igual. Las blancas tienen una dama de más.' },
      ],
    },
    example: {
      fen: '5rk1/1pq4p/p4P1Q/8/8/1P6/P4PPP/4R1K1 w - - 0 1', intro: 'Las blancas amenazan Dg7#. La dama de c7 defiende g7 por la séptima fila.',
      marks: [m('g7', 'target')], arrows: [a('c7', 'g7', 'alt')],
      moves: [
        { san: 'Re7', text: 'La torre se pone en e7, protegida por el peón de f6, y corta la séptima fila. Vuelve la amenaza Dg7#.', arrows: [a('f6', 'e7', 'good')] },
        { san: 'Qxe7', text: 'La mejor defensa de las negras es entregar la dama por la torre.' },
        { san: 'fxe7', text: 'Las blancas ganaron la dama a cambio de una torre.' },
      ],
    },
    guided: {
      type: 'move', fen: 'r7/4P2k/8/8/8/8/6PK/3R4 w - - 0 1', prompt: 'El peón de e7 quiere coronar. Corta la defensa de la torre negra.',
      solutions: ['Rd8'], line: ['Rxd8', 'exd8=Q'], verify: 'wins-material',
      hints: ['La torre de a8 vigila e8 por la octava fila.', 'Pon tu torre entre a8 y e8, en una casilla donde, si la capturan, el peón pueda recapturar coronando.'],
      explanation: 'Td8: si …Txd8, exd8=D. Si no captura, e8=D.',
      wrong: { Re1: 'También gana, pero más despacio. Busca la jugada que corta la defensa y corona enseguida.' },
    },
    independent: {
      type: 'move', fen: '7r/1k2P3/8/8/8/8/KP6/5R2 w - - 0 1', prompt: 'Corona el peón.',
      solutions: ['Rf8'], line: ['Rxf8', 'exf8=Q'], verify: 'wins-material',
      hints: ['¿Por dónde vigila la torre negra la casilla e8?'],
      explanation: 'Tf8 corta la octava fila: si …Txf8, exf8=D.',
    },
    transfer: {
      type: 'move', fen: '2r5/6pk/8/8/8/8/3p2K1/R7 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Corona tu peón.',
      solutions: ['Rc1'], line: ['Rxc1', 'dxc1=Q'], verify: 'wins-material',
      hints: ['La torre blanca vigila d1 por la primera fila.'],
      explanation: '…Tc1 corta la primera fila: si Txc1, …dxc1=D.',
    },
    assessment: [
      { type: 'move', fen: '3r4/6pk/8/8/8/8/4p2K/R7 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Corona tu peón.', solutions: ['Rd1'], line: ['Rxd1', 'exd1=Q'], verify: 'wins-material', hints: [], explanation: '…Td1 corta la primera fila: si Txd1, …exd1=D.' },
      { type: 'choice', prompt: '¿Qué piezas pueden sufrir una interferencia?', options: [{ text: 'Las que defienden a distancia: torre, alfil y dama', correct: true, why: 'Solo ellas defienden a lo largo de una línea que se puede cortar.' }, { text: 'El caballo', correct: false, why: 'El caballo salta: no se le puede cortar una línea.' }, { text: 'El rey', correct: false, why: 'El rey defiende solo las casillas vecinas.' }] },
      { type: 'choice', prompt: 'En el ejemplo de coronación, ¿por qué no sirve que la torre negra capture en c8?', options: [{ text: 'Porque el peón captura en c8 y corona igual', correct: true, why: 'La casilla de la interferencia está en diagonal delante del peón.' }, { text: 'Porque la torre blanca está defendida', correct: false, why: 'No lo está: lo que importa es la captura del peón.' }, { text: 'Porque es ilegal', correct: false, why: 'Es legal, pero pierde.' }] },
    ],
  }),

  lesson({
    id: 'n3-intermedia', level: 3, module: 'tacticas', concept: 'tac-intermedia', requires: ['n3-descubierto'],
    title: 'Jugadas intermedias: antes de recapturar, busca un jaque',
    summary: 'En medio de un cambio no siempre hay que recapturar enseguida. Una jugada más fuerte (un jaque o una amenaza) puede ganar material.',
    intuitive: {
      text: 'Cuando el rival captura una pieza, lo natural es recapturar. Pero **la recaptura no se escapa**: si antes tienes un jaque que gana algo, juégalo primero.\n\nEn el tablero: la dama negra acaba de capturar en d1. Las blancas podrían recapturar… o comer antes la torre de e8 dando jaque.',
      fen: '4r1k1/pp3pp1/7p/8/8/7P/PP3PPK/R2qR3 w - - 0 1',
      marks: [m('d1', 'hanging'), m('e8', 'target')], arrows: [a('e1', 'e8', 'main'), a('a1', 'd1', 'alt')],
    },
    technical: {
      text: 'La jugada intermedia (en alemán, *Zwischenzug*) aparece cuando:\n\n- La recaptura **no corre prisa**: la pieza rival no puede escapar o tu recaptura seguirá disponible.\n- Tienes una jugada **forzada** (jaque, captura con amenaza) que gana algo antes.\n\nHábito: antes de recapturar en automático, haz la rutina de **jaques, capturas y amenazas**. Y al revés: cuando calcules un cambio, piensa si el rival tiene una intermedia.',
      terms: { 'Jugada intermedia': 'jugada forzada que se intercala en una secuencia de cambios.', Zwischenzug: 'nombre alemán de la jugada intermedia.' },
    },
    demo: {
      fen: '4r1k1/pp3pp1/7p/8/8/7P/PP3PPK/R2qR3 w - - 0 1', intro: 'Primero el jaque, después la recaptura.',
      moves: [
        { san: 'Rxe8+', text: 'Las blancas capturan la torre dando jaque. La dama negra de d1 sigue atacada por la torre de a1.', arrows: [a('e8', 'g8', 'threat'), a('a1', 'd1', 'alt')] },
        { san: 'Kh7', text: 'Las negras deben atender el jaque: no tienen tiempo de salvar la dama.' },
        { san: 'Rxd1', text: 'Y ahora sí, la recaptura. Las blancas ganaron una torre entera. (Si recapturaban enseguida, …Txe1 y todo igual.)' },
      ],
    },
    example: {
      fen: '4r1k1/pp3pp1/7p/8/8/7P/PP3PPK/2q1R2R w - - 0 1', intro: 'La misma idea, con la dama negra en c1.',
      moves: [
        { san: 'Rxe8+', text: 'Jaque intermedio. Al irse la torre de e1, la de h1 queda mirando a c1.', arrows: [a('h1', 'c1', 'alt')] },
        { san: 'Kh7', text: 'El rey se aparta.' },
        { san: 'Rxc1', text: 'Recaptura: las blancas ganan una torre.' },
      ],
    },
    guided: {
      type: 'squares', fen: '1k1r4/1pp3pp/p7/8/8/P7/KPP3PP/3Rq2R w - - 0 1', prompt: 'La dama negra acaba de capturar en e1. Antes de recapturar, marca tus piezas que pueden dar jaque.',
      answer: 'checks',
      hints: ['Mira la octava fila.', 'La torre de d1 puede capturar en d8.'],
      explanation: 'Txd8+ es un jaque que además captura una torre. Después, Txe1 recupera la dama.',
    },
    independent: {
      type: 'move', fen: '1k1r4/1pp3pp/p7/8/8/P7/KPP3PP/3Rq2R w - - 0 1', prompt: 'La dama negra acaba de capturar en e1. Gana material.',
      solutions: ['Rxd8+'], line: ['Ka7', 'Rxe1'], verify: 'wins-material',
      hints: ['Antes de recapturar, ¿tienes un jaque?'],
      explanation: 'Txd8+ Ra7 y Txe1: ganas una torre. Recapturar enseguida (Thxe1) permitía …Txd1.',
      wrong: { Rhxe1: 'Recuperas la dama, pero tras …Txd1 Txd1 todo queda igual. Primero el jaque.', Rdxe1: 'Así la torre de d8 sobrevive. Primero Txd8+.' },
    },
    transfer: {
      type: 'move', fen: 'r2Qr3/pp3ppk/7p/8/8/7P/PP3PP1/4R1K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. La dama blanca acaba de capturar en d8. Gana material.',
      solutions: ['Rxe1+'], line: ['Kh2', 'Rxd8'], verify: 'wins-material',
      hints: ['La dama de d8 no se escapa: está atacada por tu torre de a8.', '¿Tienes una captura con jaque?'],
      explanation: '…Txe1+ Rh2 y …Txd8: ganas una torre.',
    },
    assessment: [
      { type: 'move', fen: '1k1r4/1pp3pp/p7/8/8/P7/KPP3PP/R2R1q2 w - - 0 1', prompt: 'La dama negra acaba de capturar en f1. Gana material.', solutions: ['Rxd8+'], line: ['Ka7', 'Rxf1'], verify: 'wins-material', hints: [], explanation: 'Txd8+ Ra7 y Txf1.' },
      { type: 'choice', prompt: 'El rival acaba de capturar una pieza tuya. ¿Qué haces antes de recapturar?', options: [{ text: 'Reviso si tengo un jaque, una captura o una amenaza más fuerte', correct: true, why: 'Es la rutina que encuentra las jugadas intermedias.' }, { text: 'Recapturo siempre al instante', correct: false, why: 'A veces regalas la oportunidad de ganar más.' }, { text: 'Busco cómo salvar mis otras piezas', correct: false, why: 'Primero mira si tienes jugadas forzadas a tu favor.' }] },
      { type: 'choice', prompt: '¿Cuándo es arriesgado hacer una jugada intermedia?', options: [{ text: 'Cuando la pieza rival que debías recapturar puede escapar o capturar algo con ventaja', correct: true, why: 'La intermedia solo sirve si la recaptura sigue disponible después.' }, { text: 'Cuando la intermedia es un jaque', correct: false, why: 'El jaque es precisamente lo que la hace forzada.' }, { text: 'Nunca', correct: false, why: 'Si el rival tiene una respuesta con ganancia, la intermedia puede salir cara.' }] },
    ],
  }),

  lesson({
    id: 'n3-atrapadas', level: 3, module: 'tacticas', concept: 'tac-atrapada', requires: ['n3-horquilla'],
    title: 'Piezas atrapadas: sin casillas de escape',
    summary: 'Una pieza que no tiene adónde ir se puede ganar sin prisa. Aprende a encerrarla y a no dejar que te encierren.',
    intuitive: {
      text: 'Una pieza puede estar **atrapada** aunque nadie la ataque todavía: todas sus casillas de salida están ocupadas o controladas.\n\nEn el tablero: el alfil negro acaba de comer el peón de a2. Si las blancas juegan b3, ¿adónde puede ir?',
      fen: '8/5k2/8/8/8/2P5/bPK5/8 w - - 0 1',
      marks: [m('a2', 'hanging'), m('b1', 'controlled'), m('b3', 'target')],
    },
    technical: {
      text: 'Para encerrar una pieza:\n\n1. Cuenta sus **casillas de escape**.\n2. Quítale las que puedas con peones (son los que menos arriesgan).\n3. Cuando no le quede ninguna, **atácala** con calma: muchas veces con el rey.\n\nLas víctimas más típicas: el **alfil** que se come un peón de la columna a o h (Axa2?, b3!), el **caballo** en una esquina (Cxa1) y la **dama** que se adentra a comer peones.',
      terms: { 'Pieza atrapada': 'pieza sin casillas seguras a las que moverse.', 'Casilla de escape': 'casilla a la que una pieza puede ir sin ser capturada.' },
    },
    demo: {
      fen: '8/5k2/8/8/8/2P5/bPK5/8 w - - 0 1', intro: 'Un peón encierra al alfil y el rey lo recoge.',
      moves: [
        { san: 'b3', text: 'Ahora el alfil no tiene salida: b1 la controla el rey y b3 está defendido por el rey.', marks: [m('b1', 'controlled'), m('b3', 'blocked')] },
        { san: 'Ke6', text: 'El rey negro está demasiado lejos para ayudar.' },
        { san: 'Kb2', text: 'El rey blanco ataca al alfil.' },
        { san: 'Bxb3', text: 'Las negras lo entregan por un peón.' },
        { san: 'Kxb3', text: 'Las blancas ganan una pieza por un peón.' },
      ],
    },
    example: {
      fen: '6k1/5ppp/8/8/8/8/P4PPP/n3K3 w - - 0 1', intro: 'Un caballo en la esquina tiene muy pocas salidas.',
      marks: [m('b3', 'controlled'), m('c2', 'target')],
      moves: [
        { san: 'Kd2', text: 'El rey controla c2 y el peón de a2 controla b3: el caballo ya no puede salir.', marks: [m('c2', 'controlled'), m('b3', 'controlled')] },
        { san: 'Kf8', text: 'El rey negro intenta acercarse, pero llega tarde.' },
        { san: 'Kc3', text: 'El rey blanco se acerca a la esquina…' },
        { san: 'Ke7', text: 'Las negras no pueden hacer nada por el caballo.' },
        { san: 'Kb2', text: '…y ataca al caballo, que sigue sin salida.' },
        { san: 'Kd6', text: 'Demasiado tarde.' },
        { san: 'Kxa1', text: 'Las blancas ganan el caballo.' },
      ],
    },
    guided: {
      type: 'move', fen: '8/2k5/8/8/8/5P2/5KPb/8 w - - 0 1', prompt: 'El alfil negro acaba de comer en h2. Atrápalo.',
      solutions: ['g3'],
      hints: ['¿A qué casillas puede escapar el alfil de h2?', 'g1 la controla tu rey. Quítale la otra salida con un peón.'],
      explanation: 'g3 cierra la diagonal. El alfil no tiene salida y Rg2 lo gana.',
      wrong: { Kg1: 'El alfil escapa por g3 o por la diagonal larga. Primero ciérrale la salida.', g4: 'El alfil sale por g3, f4, e5…' },
    },
    independent: {
      type: 'move', fen: '1k6/ppp5/8/8/8/8/PPP4P/3K3n w - - 0 1', prompt: 'El caballo negro está en la esquina. Atrápalo y gánalo.',
      solutions: ['Ke2', 'Ke1'],
      hints: ['El peón de h2 ya controla g3. ¿Qué otra casilla le queda al caballo?', 'Controla f2 con el rey.'],
      explanation: 'Re2 (o Re1) controla f2: el caballo queda sin salida y el rey lo recoge en h1.',
    },
    transfer: {
      type: 'move', fen: '8/Bpk5/2p5/8/8/8/5K2/8 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. El alfil blanco se ha metido en a7. Atrápalo.',
      solutions: ['b6'],
      hints: ['¿Por qué casillas puede salir el alfil de a7?', 'b8 la controla tu rey. Cierra la otra con un peón.'],
      explanation: '…b6 encierra al alfil: b8 la controla el rey y b6 está defendido por el rey. Después, …Rb7 lo gana.',
    },
    assessment: [
      { type: 'move', fen: 'r4k2/p4ppB/1p6/8/8/8/5PPP/R5K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. El alfil blanco comió en h7. Atrápalo para recuperar la pieza.', solutions: ['g6'], hints: [], explanation: '…g6 cierra la diagonal: g8 la controla tu rey. El alfil no puede salir y …Rg7 lo ganará.' },
      { type: 'move', fen: 'r5k1/5ppp/8/8/8/1P6/P4PPb/R4K2 w - - 0 1', prompt: 'El alfil negro comió en h2. Atrápalo para recuperar la pieza.', solutions: ['g3'], hints: [], explanation: 'g3 deja al alfil sin salida (g1 la controla el rey). Rg2 lo ganará.' },
      { type: 'choice', prompt: '¿Por qué es peligroso comerse con el alfil el peón de a2 (o h2)?', options: [{ text: 'Porque un peón en b3 (o g3) puede dejar al alfil sin salida', correct: true, why: 'Es la trampa clásica del alfil encerrado.' }, { text: 'Porque es una jugada ilegal', correct: false, why: 'Es legal; el problema es lo que viene después.' }, { text: 'Porque el peón de a2 vale más que el alfil', correct: false, why: 'El alfil vale unos 3 peones.' }] },
    ],
  }),
];
