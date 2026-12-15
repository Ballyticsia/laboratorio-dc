import { lesson, m, a } from './build';
import { START_FEN } from '../chess/util';

const MATE_POS = '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1';
const STALE_POS = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
const CHECK_POS = '4k3/8/8/8/8/8/8/4R1K1 b - - 0 1';

export const LEVEL0B = [
  lesson({
    id: 'n0-jaque-mate', level: 0, module: 'fundamentos', concept: 'fun-jaque-mate-ahogado', requires: ['n0-movimientos'],
    title: 'Jaque, jaque mate y rey ahogado',
    summary: 'Distingue con seguridad las tres situaciones del rey: está atacado, no tiene salida, o no tiene jugadas sin estar atacado.',
    intuitive: {
      text: '**Jaque**: tu rey está atacado. Es una alarma: estás obligado a resolverlo en tu siguiente jugada.\n\n**Jaque mate**: el rey está atacado y no hay ninguna forma de salvarlo. La partida termina y gana quien dio el mate.\n\n**Rey ahogado**: le toca mover a un jugador, su rey NO está atacado, pero no tiene ninguna jugada legal. La partida termina en **tablas** (empate). ¡Cuidado con ahogar al rival cuando vas ganando!\n\nEn el tablero: la torre blanca da jaque al rey negro por la columna e.',
      fen: CHECK_POS, arrows: [a('e1', 'e8', 'threat')], marks: [m('e8', 'attack')],
    },
    technical: {
      text: 'Hay exactamente **tres formas** de salir de un jaque:\n\n1. **Mover el rey** a una casilla no atacada.\n2. **Capturar** la pieza que da jaque.\n3. **Interponer** una pieza entre el atacante y el rey (no sirve contra caballos ni contra jaques de peón o de pieza pegada al rey).\n\nSi ninguna de las tres es posible, es **jaque mate**. Para comprobar un mate, revisa las tres en orden. Para comprobar un ahogado: el rey no está en jaque y ninguna pieza (ni el rey) tiene jugadas legales.',
      terms: { Jaque: 'ataque directo al rey.', 'Jaque mate': 'jaque del que no se puede escapar: fin de la partida.', 'Rey ahogado': 'sin jaque y sin jugadas legales: tablas.', Interponer: 'poner una pieza en medio para tapar el ataque.' },
    },
    demo: {
      fen: START_FEN, intro: 'El mate más rápido posible (el «mate del loco»): las blancas debilitan su rey y reciben mate en dos jugadas.',
      moves: [
        { san: 'f3', text: 'Mala jugada: abre la diagonal entre la dama negra y el rey blanco.' },
        { san: 'e5', text: 'Las negras liberan a su dama.' },
        { san: 'g4', text: '¡Otro error! La diagonal e1–h4 queda totalmente abierta.', arrows: [a('d8', 'h4', 'threat')] },
        { san: 'Qh4#', text: 'Jaque mate. El rey no puede moverse (f2 y d2 ocupadas, f1 y d1 ocupadas), nadie captura la dama y no hay nada que interponer en g3.', marks: [m('e1', 'attack'), m('g3', 'controlled')] },
      ],
    },
    example: {
      fen: '4k3/8/8/8/8/8/3P1P2/r3K3 w - - 0 1', intro: 'El rey blanco está en jaque por la torre de a1. Revisemos las tres salidas.',
      marks: [m('e1', 'attack')], arrows: [a('a1', 'e1', 'threat')],
      moves: [
        { san: 'Ke2', text: '¿Capturar la torre? Nadie puede. ¿Interponer en b1, c1 o d1? Ninguna pieza llega. Queda mover el rey: d1 y f1 siguen en la línea de la torre, pero e2 está libre. ¡Salvado!', marks: [m('d1', 'controlled'), m('f1', 'controlled'), m('e2', 'escape')] },
        { san: 'Ra2', text: 'La torre negra ataca ahora a lo largo de la fila 2.' },
        { san: 'Kd3', text: 'El rey se aleja con calma y protege su peón.' },
      ],
    },
    guided: {
      type: 'choice', fen: MATE_POS, prompt: 'Juegan las negras. ¿Qué situación hay en el tablero?',
      hints: ['¿Está atacado el rey negro? Mira la fila 8.', '¿Puede moverse a alguna casilla libre? ¿Puede alguien capturar la torre o interponerse?'],
      options: [
        { text: 'Jaque mate', correct: true, why: 'La torre ataca al rey por la fila 8; f8 y h8 también están en esa fila, los peones propios bloquean f7, g7 y h7, y nadie puede capturar ni interponer.' },
        { text: 'Solo jaque', correct: false, why: 'Hay jaque, pero revisa las tres salidas: ninguna funciona.' },
        { text: 'Rey ahogado', correct: false, why: 'En el ahogado el rey NO está atacado. Aquí la torre lo ataca.' },
      ],
    },
    independent: { type: 'move', fen: '4k3/8/8/8/8/1n6/3q4/3RK3 w - - 0 1', prompt: 'Estás en jaque. Encuentra la mejor forma de salir.', solutions: ['Rxd2'], verify: 'wins-material', hints: ['Revisa las tres salidas: mover el rey, capturar, interponer.', '¿Qué pieza tuya ataca a la dama?'], wrong: { Kf1: 'Escapas del jaque, pero dejas la dama negra viva. Capturar la pieza que da jaque es mucho mejor.' }, explanation: 'Capturar la pieza que da jaque es la mejor salida cuando es posible: el rey no podía capturarla porque el caballo de b3 defiende d2, pero la torre sí.' },
    transfer: { type: 'move', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', prompt: 'Da jaque mate en una jugada.', solutions: ['Ra8#'], verify: 'mate', hints: ['El rey negro está encerrado por sus propios peones.', '¿Qué fila no puede abandonar?'], explanation: 'La torre llega a la octava fila: el rey no tiene casillas porque sus peones le tapan la salida. Es el «mate del pasillo».' },
    assessment: [
      { type: 'choice', fen: STALE_POS, prompt: 'Juegan las negras. ¿Qué situación hay?', options: [{ text: 'Rey ahogado: tablas', correct: true, why: 'El rey no está atacado pero g8, g7 y h7 están controladas: no hay jugadas legales.' }, { text: 'Jaque mate', correct: false, why: 'Para que sea mate el rey debe estar atacado, y h8 no lo está.' }, { text: 'Las negras pueden mover', correct: false, why: 'Revisa g8 (dama), g7 y h7 (dama y rey blanco).' }] },
      { type: 'choice', fen: CHECK_POS, prompt: 'Juegan las negras. ¿Qué situación hay?', options: [{ text: 'Jaque', correct: true, why: 'La torre ataca al rey, pero el rey puede ir a d7, d8, f7 o f8.' }, { text: 'Jaque mate', correct: false, why: 'El rey tiene varias casillas libres a los lados.' }, { text: 'Ahogado', correct: false, why: 'El rey está atacado: no puede ser ahogado.' }] },
      { type: 'move', fen: '7k/8/6K1/8/8/8/8/Q7 w - - 0 1', prompt: 'Da jaque mate en una jugada.', solutions: ['Qa8#'], verify: 'mate', hints: [], explanation: 'La dama ataca por la fila 8 y el rey blanco cubre g7 y h7.' },
      { type: 'choice', prompt: '¿Cuál NO es una forma válida de salir de un jaque?', options: [{ text: 'Enrocar', correct: true, why: 'Está prohibido enrocar estando en jaque.' }, { text: 'Interponer una pieza', correct: false, why: 'Sí es válida contra torres, alfiles y damas a distancia.' }, { text: 'Capturar la pieza que da jaque', correct: false, why: 'Sí es válida.' }] },
    ],
  }),

  lesson({
    id: 'n0-enroque', level: 0, module: 'fundamentos', concept: 'fun-enroque', requires: ['n0-jaque-mate'],
    title: 'El enroque',
    summary: 'La única jugada en la que mueves dos piezas: pone a salvo al rey y activa una torre. Conoce sus condiciones.',
    intuitive: {
      text: 'El rey en el centro es vulnerable: por ahí se abren las líneas primero. El **enroque** lo lleva a una esquina protegida por peones y, de paso, saca la torre hacia el centro.\n\nSe hace moviendo el rey **dos casillas** hacia una torre y pasando la torre al otro lado del rey. **Enroque corto** (hacia la torre de h): el rey va a g1. **Enroque largo** (hacia la torre de a): el rey va a c1.',
      fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', arrows: [a('e1', 'g1'), a('h1', 'f1', 'alt'), a('e1', 'c1'), a('a1', 'd1', 'alt')],
    },
    technical: {
      text: 'Condiciones para enrocar:\n\n1. Ni el rey ni esa torre se han movido antes en la partida.\n2. No hay piezas entre el rey y la torre.\n3. El rey **no está en jaque**.\n4. El rey no **pasa** por una casilla atacada ni **llega** a una casilla atacada. (La torre sí puede pasar por casillas atacadas.)\n\nEn notación: **O-O** es el enroque corto y **O-O-O** el largo.',
      terms: { 'Enroque corto': 'O-O: rey a g1/g8, torre a f1/f8.', 'Enroque largo': 'O-O-O: rey a c1/c8, torre a d1/d8.', 'Derechos de enroque': 'la posibilidad de enrocar; se pierden al mover el rey o la torre.' },
    },
    demo: {
      fen: START_FEN, intro: 'Una apertura natural que termina con el enroque corto.',
      moves: [
        { san: 'e4', text: 'Abre paso al alfil de f1.' }, { san: 'e5', text: 'Las negras responden simétricamente.' },
        { san: 'Nf3', text: 'Sale el caballo: ya solo queda el alfil entre el rey y la torre.' }, { san: 'Nc6', text: 'Las negras desarrollan.' },
        { san: 'Bc4', text: 'Sale el alfil: la fila está despejada entre e1 y h1.' }, { san: 'Bc5', text: 'Las negras imitan.' },
        { san: 'O-O', text: '¡Enroque corto! El rey se refugia en g1 y la torre llega a f1, lista para actuar en la columna f.', marks: [m('g1', 'good'), m('f1', 'good')] },
      ],
    },
    example: {
      fen: 'rn1qkb1r/pppp1ppp/5n2/4p3/2b1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5', intro: 'Aquí las blancas quieren enrocar… ¿pueden? Observa el alfil negro de c4.',
      arrows: [a('c4', 'f1', 'threat')], marks: [m('f1', 'controlled')],
      moves: [
        { san: 'd3', text: 'No pueden enrocar: el rey pasaría por f1, atacada por el alfil. El peón de d3 ataca al alfil y, a la vez, tapa la diagonal.' },
        { san: 'Bb5', text: 'El alfil se retira. La diagonal hacia f1 queda bloqueada por el peón de d3.' },
        { san: 'O-O', text: 'Ahora sí: f1 y g1 no están atacadas y el rey enroca.' },
      ],
    },
    guided: { type: 'move', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', prompt: 'Pon tu rey a salvo con el enroque.', solutions: ['O-O'], verify: 'castles', hints: ['¿Hay piezas entre el rey y la torre de h1?', 'El rey se mueve dos casillas hacia la torre: de e1 a g1.'], explanation: 'Has enrocado corto: el rey queda protegido por los peones f2, g2 y h2, y la torre entra en juego en f1.' },
    independent: {
      type: 'choice', fen: 'rn1qkbnr/pppp1ppp/8/4p3/2b1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', prompt: '¿Pueden enrocar corto las blancas en esta posición?',
      options: [
        { text: 'No, porque el rey pasaría por f1, atacada por el alfil de c4', correct: true, why: 'Exacto: el rey no puede pasar por una casilla atacada.' },
        { text: 'Sí, no hay piezas entre el rey y la torre', correct: false, why: 'Esa condición se cumple, pero falta revisar si las casillas que recorre el rey están atacadas.' },
        { text: 'No, porque el rey está en jaque', correct: false, why: 'El rey no está en jaque: el alfil apunta a f1, no a e1.' },
      ],
    },
    transfer: { type: 'move', fen: 'r3kbnr/pppqpppp/2n5/3p1b2/3P1B2/2N5/PPPQPPPP/R3KBNR b KQkq - 5 5', prompt: 'Juegan las negras: enroca largo.', solutions: ['O-O-O'], verify: 'castles', hints: ['El enroque largo es hacia la torre de a8.', 'El rey negro va de e8 a c8.'], explanation: 'El rey negro va a c8 y la torre a d8, donde apoya la columna d.' },
    assessment: [
      { type: 'choice', prompt: 'Has movido tu rey de e1 a f1 y de vuelta a e1. ¿Puedes enrocar más adelante?', options: [{ text: 'No, nunca más en esta partida', correct: true, why: 'Mover el rey hace perder para siempre los derechos de enroque.' }, { text: 'Sí, porque volvió a su casilla', correct: false, why: 'No importa que vuelva: ya se movió.' }] },
      { type: 'choice', prompt: '¿Puede la torre pasar por una casilla atacada durante el enroque?', options: [{ text: 'Sí, la restricción solo afecta al rey', correct: true, why: 'Por ejemplo, en el enroque largo b1 puede estar atacada.' }, { text: 'No', correct: false, why: 'Solo el rey no puede pasar ni llegar a casillas atacadas.' }] },
      { type: 'move', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5', prompt: 'Haz la jugada que pone a salvo al rey.', solutions: ['O-O'], verify: 'castles', hints: [], explanation: 'Enroque corto: rey seguro y torre activa.' },
    ],
  }),

  lesson({
    id: 'n0-al-paso', level: 0, module: 'fundamentos', concept: 'fun-al-paso', requires: ['n0-movimientos'],
    title: 'La captura al paso',
    summary: 'Una regla especial del peón que sorprende a muchos principiantes. Aprende cuándo existe y que solo dura una jugada.',
    intuitive: {
      text: 'Cuando un peón avanza **dos casillas** desde su posición inicial y queda **justo al lado** de un peón rival, ese peón rival puede capturarlo **como si solo hubiera avanzado una casilla**.\n\nEs como si el peón dijera «paso rápido para evitarte», y el rival respondiera «te atrapo al pasar».',
      fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', arrows: [a('e5', 'd6', 'good')], marks: [m('d5', 'attack'), m('d6', 'target')],
    },
    technical: {
      text: 'Condiciones de la captura **al paso** (en passant):\n\n1. Tu peón está en la **quinta fila** (blancas) o en la **cuarta** (negras).\n2. Un peón rival de una columna vecina avanza **dos casillas** en una sola jugada y queda a su lado.\n3. Debes capturarlo **inmediatamente**, en tu siguiente jugada. Si haces otra cosa, pierdes el derecho.\n\nTu peón termina en la casilla que el peón rival «saltó» y el peón rival desaparece del tablero.',
      terms: { 'Al paso': 'traducción de en passant: captura especial de peón contra peón.' },
    },
    demo: {
      fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', intro: 'El peón blanco está en la quinta fila. Mira qué ocurre cuando el peón negro avanza dos casillas.',
      moves: [
        { san: 'd5', text: 'El peón negro salta de d7 a d5 y queda al lado del peón blanco de e5.', marks: [m('d6', 'target')] },
        { san: 'exd6', text: '¡Captura al paso! El peón blanco va a d6 (la casilla saltada) y el peón de d5 desaparece.', marks: [m('d6', 'good')] },
      ],
    },
    example: {
      fen: '4k3/8/8/8/2p5/8/1P1P4/4K3 w - - 0 1', intro: 'Ahora le toca capturar al paso a las negras, en la cuarta fila.',
      moves: [
        { san: 'd4', text: 'El peón blanco avanza dos casillas y queda junto al peón negro de c4.' },
        { san: 'cxd3', text: 'Las negras capturan al paso: su peón va a d3.' },
        { san: 'Kd2', text: 'Las blancas atacan el peón que se ha adelantado.' },
      ],
    },
    guided: { type: 'move', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', prompt: 'El peón negro acaba de jugar d7–d5. Captúralo al paso.', solutions: ['exd6'], verify: 'en-passant', hints: ['Tu peón de e5 captura en diagonal hacia delante.', 'La casilla de llegada es d6, aunque esté vacía.'], explanation: 'Capturaste al paso: el peón que saltó dos casillas queda eliminado.' },
    independent: { type: 'move', fen: '4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1', prompt: 'Juegan las negras. Las blancas acaban de jugar e2–e4. Captura al paso.', solutions: ['dxe3'], verify: 'en-passant', hints: ['Para las negras, la captura al paso ocurre en la cuarta fila.'], explanation: 'El peón negro captura en e3 y el peón de e4 desaparece.' },
    transfer: {
      type: 'choice', fen: '4k3/8/8/3pP3/8/8/7P/4K3 w - - 0 3', prompt: 'El peón negro llegó a d5 con un salto doble hace DOS jugadas, y desde entonces ambos bandos movieron otra cosa. ¿Puedes capturarlo al paso ahora?',
      options: [
        { text: 'No: la captura al paso solo es posible en la jugada inmediatamente siguiente', correct: true, why: 'Exacto: el derecho se pierde si no se usa enseguida.' },
        { text: 'Sí, mientras siga a mi lado', correct: false, why: 'El derecho caduca tras la primera oportunidad.' },
      ],
    },
    assessment: [
      { type: 'move', fen: '4k3/8/8/2Pp4/8/8/8/4K3 w - d6 0 1', prompt: 'Captura al paso.', solutions: ['cxd6'], verify: 'en-passant', hints: [], explanation: 'El peón de c5 captura en d6.' },
      { type: 'choice', prompt: '¿En qué fila debe estar un peón blanco para poder capturar al paso?', options: [{ text: 'En la quinta', correct: true, why: 'Solo desde la quinta fila puede encontrarse con un peón negro que salta de la séptima a la quinta.' }, { text: 'En la cuarta', correct: false, why: 'Esa es la fila de las negras.' }, { text: 'En cualquiera', correct: false, why: 'Solo en la quinta.' }] },
      { type: 'move', fen: '4k3/8/8/8/5pP1/8/8/4K3 b - g3 0 1', prompt: 'Juegan las negras: captura al paso.', solutions: ['fxg3'], verify: 'en-passant', hints: [], explanation: 'El peón de f4 captura en g3.' },
    ],
  }),

  lesson({
    id: 'n0-promocion', level: 0, module: 'fundamentos', concept: 'fun-promocion', requires: ['n0-movimientos'],
    title: 'La promoción del peón',
    summary: 'Un peón que llega al final del tablero se transforma. Aprende a elegir la pieza correcta.',
    intuitive: {
      text: 'Cuando un peón llega a la última fila (la 8 para las blancas, la 1 para las negras), **se convierte** en la pieza que tú elijas: dama, torre, alfil o caballo. Casi siempre se elige la **dama**, la pieza más poderosa: por eso también se llama **coronar**.\n\nUn peón que avanza sin que ningún peón rival pueda detenerlo es una amenaza enorme.',
      fen: '8/4P3/8/8/8/k7/8/4K3 w - - 0 1', arrows: [a('e7', 'e8', 'good')],
    },
    technical: {
      text: 'La promoción es obligatoria: el peón no puede quedarse como peón en la última fila. Puedes elegir cualquier pieza (excepto rey), aunque ya tengas una igual.\n\nA veces conviene **subpromocionar**: elegir un caballo para dar jaque y atacar otra pieza a la vez, o una torre para evitar ahogar al rival.\n\nAntes de coronar, comprueba que la nueva pieza no pueda ser capturada inmediatamente.',
      terms: { Coronar: 'promocionar un peón (normalmente a dama).', Subpromoción: 'promocionar a una pieza distinta de la dama.' },
    },
    demo: {
      fen: '8/4P3/8/8/8/k7/8/4K3 w - - 0 1', intro: 'El peón de e7 está a un paso de la octava fila.',
      moves: [
        { san: 'e8=Q', text: 'El peón llega a e8 y se convierte en dama. Las blancas pasan a tener una ventaja decisiva.', marks: [m('e8', 'good')] },
        { san: 'Kb3', text: 'El rey negro no puede hacer nada.' },
        { san: 'Qe4', text: 'La nueva dama centraliza y empieza a encerrar al rey rival.' },
      ],
    },
    example: {
      fen: '3r4/4P3/8/8/8/k7/8/4K3 w - - 0 1', intro: 'Cuidado: aquí hay una torre negra que vigila la octava fila.', marks: [m('e8', 'controlled')],
      moves: [
        { san: 'exd8=Q', text: 'En lugar de avanzar a e8 (donde la torre capturaría la nueva dama), el peón captura la torre en diagonal y corona al mismo tiempo.', marks: [m('d8', 'good')] },
        { san: 'Ka2', text: 'Las negras se quedan solo con el rey.' },
      ],
    },
    guided: { type: 'move', fen: '8/1P6/8/8/8/k7/8/4K3 w - - 0 1', prompt: 'Corona el peón.', solutions: ['b8=Q'], verify: 'promotes', hints: ['Avanza el peón a la octava fila.', 'Al llegar, elige la dama en el menú.'], explanation: 'Coronaste: ahora tienes dama y rey contra rey solo, una ventaja ganadora.' },
    independent: { type: 'move', fen: '3r4/4P3/8/8/8/k7/8/4K3 w - - 0 1', prompt: 'Corona de la mejor manera posible.', solutions: ['exd8=Q'], verify: 'promotes', hints: ['¿Qué pasaría si avanzas a e8?', 'El peón también puede capturar en diagonal.'], wrong: { 'e8=Q': 'La torre de d8 capturaría tu nueva dama.' }, explanation: 'Capturar la torre al coronar gana todo: la torre y una dama nueva.' },
    transfer: { type: 'move', fen: '8/3q1P2/6k1/8/8/8/7P/K7 w - - 0 1', prompt: 'Coronar en dama no gana nada especial aquí. Busca una promoción que gane la dama negra.', solutions: ['f8=N+'], verify: 'fork', hints: ['Mira qué casillas atacaría un caballo desde f8.', 'Un caballo en f8 ataca g6 y d7.'], wrong: { 'f8=Q': 'Tendrías dama contra dama: la posición quedaría igualada.' }, explanation: 'Subpromoción a caballo con jaque doble de objetivos (horquilla): el rey debe moverse y el caballo captura la dama.' },
    assessment: [
      { type: 'move', fen: '8/8/8/8/8/K7/6p1/7k b - - 0 1', prompt: 'Juegan las negras: corona.', solutions: ['g1=Q'], verify: 'promotes', hints: [], explanation: 'Las negras coronan en la primera fila.' },
      { type: 'choice', prompt: '¿Puedes tener dos damas a la vez?', options: [{ text: 'Sí', correct: true, why: 'Puedes promocionar a dama aunque ya tengas una.' }, { text: 'No', correct: false, why: 'No hay límite de piezas iguales por promoción.' }] },
      { type: 'move', fen: 'r7/1P6/8/8/8/k7/8/4K3 w - - 0 1', prompt: 'Corona de la mejor manera.', solutions: ['bxa8=Q'], verify: 'promotes', hints: [], explanation: 'Si avanzas a b8, la torre de a8 captura. Capturar la torre al coronar lo gana todo.' },
    ],
  }),

  lesson({
    id: 'n0-notacion', level: 0, module: 'fundamentos', concept: 'fun-notacion', requires: ['n0-coordenadas'],
    title: 'La notación algebraica',
    summary: 'Escribir y leer jugadas te permite estudiar partidas, analizar tus errores y comunicarte con el profesor.',
    intuitive: {
      text: 'Cada jugada se escribe como **letra de la pieza + casilla de llegada**.\n\nEn español: **R** = rey, **D** = dama, **T** = torre, **A** = alfil, **C** = caballo. Los peones no llevan letra: «e4» significa «un peón va a e4».\n\nEjemplos: **Cf3** (caballo a f3), **Ab5** (alfil a b5), **e4** (peón a e4).',
    },
    technical: {
      text: 'Símbolos adicionales:\n\n**x** = captura (Cxe5, exd5). **+** = jaque. **#** = jaque mate. **O-O** = enroque corto, **O-O-O** = enroque largo. **=D** = promoción a dama (e8=D).\n\nSi dos piezas iguales pueden ir a la misma casilla, se añade la columna o fila de origen: **Cbd2** (el caballo de la columna b). En los libros internacionales verás las letras en inglés (K, Q, R, B, N); puedes cambiarlo en Configuración.',
      terms: { 'Notación algebraica': 'sistema estándar para escribir jugadas con coordenadas.', PGN: 'formato de archivo para guardar partidas completas.' },
    },
    demo: {
      fen: START_FEN, intro: 'Lee cada jugada en notación y mira cómo se corresponde con el tablero.',
      moves: [
        { san: 'e4', text: '«e4»: un peón va a e4.' }, { san: 'e5', text: '«e5»: el peón negro va a e5.' },
        { san: 'Nf3', text: '«Cf3»: el caballo va a f3.' }, { san: 'd6', text: '«d6»: peón a d6.' },
        { san: 'd4', text: '«d4»: peón a d4.' }, { san: 'Bg4', text: '«Ag4»: el alfil negro va a g4 y clava el caballo de f3.' },
        { san: 'dxe5', text: '«dxe5»: el peón de la columna d captura en e5.' },
      ],
    },
    example: {
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', intro: 'Sigue estas jugadas leyendo solo la notación.',
      moves: [
        { san: 'Bc4', text: '«Ac4»: alfil a c4.' }, { san: 'Be7', text: '«Ae7»: alfil a e7.' },
        { san: 'O-O', text: '«O-O»: enroque corto.' }, { san: 'Nf6', text: '«Cf6»: caballo a f6.' },
        { san: 'Nc3', text: '«Cc3»: caballo a c3.' },
      ],
    },
    guided: { type: 'move', fen: START_FEN, prompt: 'Juega «Cc3».', solutions: ['Nc3'], hints: ['C = caballo.', 'El caballo debe llegar a la casilla c3.'], explanation: 'Cc3: el caballo de b1 va a c3.' },
    independent: { type: 'move', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', prompt: 'Juegan las negras. Juega «Cc6».', solutions: ['Nc6'], hints: ['El caballo negro de b8.'], explanation: 'Cc6 defiende el peón de e5.' },
    transfer: {
      type: 'choice', prompt: '¿Qué significa «Axf7+»?',
      options: [
        { text: 'Un alfil captura en f7 dando jaque', correct: true, why: 'A = alfil, x = captura, + = jaque.' },
        { text: 'Un alfil va a f7 y da mate', correct: false, why: 'El mate se escribe con #.' },
        { text: 'Un peón de la columna a captura en f7', correct: false, why: 'Los peones no llevan letra mayúscula; la A mayúscula es el alfil.' },
      ],
    },
    assessment: [
      { type: 'move', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', prompt: 'Juega «Ab5».', solutions: ['Bb5'], hints: [], explanation: 'El alfil de f1 va a b5: es la apertura española.' },
      { type: 'choice', prompt: '¿Cómo se escribe el enroque largo?', options: [{ text: 'O-O-O', correct: true, why: 'Tres O para el largo, dos para el corto.' }, { text: 'O-O', correct: false, why: 'Ese es el corto.' }, { text: 'R-c1', correct: false, why: 'El enroque tiene su propio símbolo.' }] },
      { type: 'choice', prompt: '¿Qué indica el símbolo «#»?', options: [{ text: 'Jaque mate', correct: true, why: 'Correcto.' }, { text: 'Jaque', correct: false, why: 'El jaque es +.' }, { text: 'Captura', correct: false, why: 'La captura es x.' }] },
    ],
  }),
];
