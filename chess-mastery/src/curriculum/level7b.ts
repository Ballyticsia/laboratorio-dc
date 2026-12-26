/**
 * Nivel 7 (continuación): medio juego.
 * Ataque al rey enrocado (piezas coordinadas, sacrificio griego, enroques opuestos)
 * y rupturas de peones (base de la cadena, ataque de minorías).
 * Posiciones revisadas con Stockfish (scripts/lessons/check_lessons.py).
 */
import { lesson, m, a } from './build';

/** Gambito de dama, variante del cambio, tras 11.Tab1: la estructura Carlsbad con todas las piezas. */
const CARLSBAD_11 = 'r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/1R3RK1 b - - 10 11';
/** Ataque Yugoslavo contra el Dragón tras 9.O-O-O: enroques en lados opuestos. */
const YUGOSLAVO_9 = 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R b - - 4 9';
/** Francesa: 1.e4 e6 2.d4 d5 3.Nc3 Nf6 4.e5 Nfd7 5.Nf3 Bb4 6.Bd3 O-O. */
const GRIEGO_7 = 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 5 7';

export const LEVEL7B = [
  lesson({
    id: 'n7-ataque-rey', level: 7, module: 'avanzado', concept: 'av-ataque-rey', requires: ['n7-calculo'],
    title: 'Ataque al rey enrocado: piezas coordinadas',
    summary: 'Un ataque necesita varias piezas a la vez. El sacrificio griego en h7 y el ataque con peones cuando los reyes están en lados opuestos.',
    intuitive: {
      text: 'Una pieza sola no da mate: el ataque al rey necesita **varias piezas coordinadas**.\n\nAquí el alfil apunta a h7, el caballo puede saltar a g5 y la dama llegar a h5. Y el peón de e5 quita al caballo negro la casilla f6, la mejor para defender h7. Es la receta del **sacrificio griego**.',
      fen: GRIEGO_7,
      marks: [m('h7', 'target'), m('f6', 'controlled')], arrows: [a('d3', 'h7', 'threat'), a('f3', 'g5', 'alt'), a('d1', 'h5', 'alt')],
    },
    technical: {
      text: '- **Coordinación**: cuenta atacantes y defensores cerca del rey. Si atacas con más piezas de las que defienden, busca el golpe.\n- **Sacrificio griego (Axh7+)**: hace falta un alfil que apunte a h7, un caballo que llegue a g5 con jaque y una dama que llegue a h5 (o a la columna h). Funciona peor si un caballo negro defiende desde f6 o si una pieza negra puede eliminar al caballo de g5.\n- **Enroques en lados opuestos**: avanza tus peones contra el rey rival. No debilitas el tuyo y abres líneas para tus torres. Suele ganar quien llega antes.\n- **No cambies a tus atacantes**: elimina o desvía a los defensores.',
      terms: { 'Sacrificio griego': 'Axh7+ seguido de Cg5+ y Dh5 contra el rey enrocado.', 'Enroques opuestos': 'un rey enrocado en cada flanco.' },
    },
    demo: {
      fen: GRIEGO_7, intro: 'El sacrificio griego, paso a paso.',
      moves: [
        { san: 'Bxh7+', text: '¡El alfil se sacrifica en h7 con jaque!', marks: [m('h7', 'target')] },
        { san: 'Kxh7', text: 'Si el rey no captura, las blancas se quedan con el peón y siguen atacando.' },
        { san: 'Ng5+', text: 'El caballo entra con jaque, protegido por el alfil de c1.', arrows: [a('c1', 'g5', 'alt')] },
        { san: 'Kg8', text: 'El rey vuelve a g8. (…Dxg5 Axg5 entregaba la dama por el caballo.)' },
        { san: 'Qh5', text: 'La dama llega a h5 y amenaza Dh7#. Tres piezas blancas atacan y casi nada negro defiende.', arrows: [a('h5', 'h7', 'threat')] },
        { san: 'Qxg5', text: 'La mejor defensa que encuentra el motor: entregar la dama por el caballo.' },
        { san: 'Bxg5', text: 'Las blancas dieron alfil y caballo, y ganaron la dama y un peón.' },
      ],
    },
    example: {
      fen: YUGOSLAVO_9, intro: 'Enroques opuestos: las blancas enrocaron largo y van a lanzar sus peones contra el rey negro.',
      marks: [m('c1', 'focus'), m('g8', 'target')],
      moves: [
        { san: 'Bd7', text: 'Las negras desarrollan. (Según el motor, …d5 era más precisa.)' },
        { san: 'h4', text: 'El peón de h avanza hacia h5 para abrir la columna h, donde ya espera la torre de h1.', arrows: [a('h4', 'h5', 'good')] },
        { san: 'Rc8', text: 'Las negras preparan su propio ataque por la columna c, hacia el rey blanco.' },
        { san: 'g4', text: 'Otro peón al ataque: g4 apoya h5. Con enroques opuestos, gana quien llega antes con peones y piezas.', arrows: [a('g4', 'g5', 'good')] },
      ],
    },
    guided: {
      type: 'choice', fen: GRIEGO_7, prompt: '¿Qué detalle de esta posición hace posible el sacrificio en h7?',
      options: [
        { text: 'El caballo negro ya no está en f6: el peón de e5 lo echó', correct: true, why: 'Un caballo en f6 defendería h7 y vigilaría h5, la casilla de la dama.' },
        { text: 'Las negras tienen menos peones', correct: false, why: 'El material está igualado.' },
        { text: 'El rey blanco está enrocado', correct: false, why: 'El rey blanco aún no ha enrocado; lo importante son las piezas que atacan h7.' },
      ],
    },
    independent: {
      type: 'move', fen: 'r1bq1rk1/pppn1ppp/2n1p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 8', prompt: 'Ataca al rey enrocado.',
      solutions: ['Bxh7+'],
      hints: ['¿Qué casilla junto al rey negro solo está defendida por el rey?', 'El alfil, el caballo y la dama pueden atacar juntos.'],
      explanation: 'Axh7+! Rxh7, Cg5+ y Dh5: el sacrificio griego. Las piezas blancas llegan antes que las defensoras.',
    },
    transfer: {
      type: 'move', fen: 'r1bqk2r/ppp2ppp/2nb1n2/1B1p4/3Pp3/4P3/PPPN1PPP/RNBQ1RK1 b kq - 0 7', orientation: 'b', prompt: 'Juegas con negras. Ataca al rey enrocado.',
      solutions: ['Bxh2+'],
      hints: ['Tu alfil de d6 apunta a h2.', 'Después, el caballo de f6 puede saltar a g4 con jaque.'],
      explanation: '…Axh2+! Rxh2 y …Cg4+: el sacrificio griego con negras. La dama se suma al ataque por la columna h.',
    },
    assessment: [
      { type: 'move', fen: 'r1bqk2r/ppp2ppp/2nb1n2/1B1p4/3Pp3/2N1P3/PPPN1PPP/R1BQ1RK1 b kq - 0 8', orientation: 'b', prompt: 'Juegas con negras. Busca el golpe contra el enroque.', solutions: ['Bxh2+'], hints: [], explanation: '…Axh2+ Rxh2 …Cg4+ y la dama entra por la columna h.' },
      { type: 'choice', prompt: 'Los reyes están enrocados en lados opuestos. ¿Qué plan es típico?', options: [{ text: 'Avanzar los peones contra el rey rival para abrir líneas', correct: true, why: 'Esos peones no protegen a tu rey, así que puedes lanzarlos.' }, { text: 'Avanzar los peones de delante de tu propio rey', correct: false, why: 'Eso debilita tu propio enroque.' }, { text: 'Cambiar las damas enseguida', correct: false, why: 'La dama es una pieza clave del ataque.' }] },
      { type: 'choice', prompt: 'Vas a atacar al rey. ¿Qué cuentas primero?', options: [{ text: 'Cuántas piezas mías atacan y cuántas suyas defienden', correct: true, why: 'Si atacas con más piezas de las que defienden, el golpe suele funcionar.' }, { text: 'Cuántos peones tengo', correct: false, why: 'En un ataque al rey importan más las piezas que llegan a la zona.' }, { text: 'Qué piezas puedo cambiar', correct: false, why: 'Al atacar, los cambios suelen ayudar al defensor.' }] },
    ],
  }),

  lesson({
    id: 'n7-rupturas', level: 7, module: 'avanzado', concept: 'av-rupturas', requires: ['n4-estructuras'],
    title: 'Rupturas de peones y el ataque de minorías',
    summary: 'Cómo abrir líneas con un avance de peón: atacar la base de la cadena rival y usar dos peones contra tres para crear una debilidad.',
    intuitive: {
      text: 'La estructura **Carlsbad**: en el flanco de dama, las blancas tienen dos peones (a y b) contra tres negros (a, b y c).\n\nAvanzar esos dos peones, b4 y b5, sirve para **crear una debilidad** en c6 o abrir la columna c. Se llama **ataque de minorías**.',
      fen: '6k1/pp3ppp/2p5/3p4/3P4/4P3/PP3PPP/6K1 w - - 0 1',
      marks: [m('c6', 'target')], arrows: [a('b2', 'b5', 'good'), a('a2', 'a4', 'alt')],
    },
    technical: {
      text: '- **Ruptura**: avance de peón que ataca la cadena rival y abre líneas. Hazla en el flanco donde tus piezas están mejor preparadas.\n- **Ataca la base de la cadena**: en una cadena d4-e5, el peón de d4 es la base; …c5 lo ataca. …f6 también rompe, pero contra la punta.\n- **Ataque de minorías**: dos peones contra tres para dejar al rival con un peón débil (aislado o retrasado) que después atacas con piezas.\n- **Prepara antes de romper**: torres detrás de los peones y piezas apuntando a esa zona. Una ruptura sin piezas detrás suele quedarse en nada.',
      terms: { Ruptura: 'avance de peón que abre líneas contra la estructura rival.', 'Ataque de minorías': 'avanzar los peones del flanco en el que tienes menos para crear una debilidad.' },
    },
    demo: {
      fen: CARLSBAD_11, intro: 'Gambito de dama, variante del cambio: la estructura Carlsbad con todas las piezas.',
      moves: [
        { san: 'Ng6', text: 'Las negras reagrupan el caballo hacia el flanco de rey.' },
        { san: 'b4', text: 'Empieza el ataque de minorías. La torre de b1 ya está detrás del peón.', arrows: [a('b4', 'b5', 'good')] },
        { san: 'a6', text: 'Las negras frenan b5 por ahora.' },
        { san: 'a4', text: 'a4 prepara b5 de todas formas.' },
        { san: 'Bd6', text: 'Las negras buscan juego contra el rey blanco. El plan blanco sigue: b5 abrirá líneas en el flanco de dama.' },
      ],
    },
    example: {
      fen: '2r3k1/pppn1ppp/4p3/3pP3/3P4/2P2N2/PP3PPP/2R3K1 b - - 0 1', intro: 'Una cadena blanca d4-e5, como en la Defensa Francesa. ¿Por dónde romper?',
      marks: [m('d4', 'target')],
      moves: [
        { san: 'c5', text: '…c5 ataca la base de la cadena: el peón de d4.', arrows: [a('c5', 'd4', 'threat')] },
        { san: 'dxc5', text: 'Si las blancas cambian…' },
        { san: 'Rxc5', text: '…la columna c se abre para la torre negra y el peón de e5 se queda sin el apoyo de d4.' },
      ],
    },
    guided: {
      type: 'choice', fen: '2r3k1/pppn1ppp/4p3/3pP3/3P4/2P2N2/PP3PPP/2R3K1 b - - 0 1', prompt: 'Las negras quieren romper la cadena blanca d4-e5. ¿Qué ruptura ataca su base?',
      options: [
        { text: '…c5', correct: true, why: 'Ataca d4, el peón que sostiene a e5.' },
        { text: '…f6', correct: false, why: '…f6 también es una ruptura, pero ataca la punta de la cadena (e5), no la base.' },
        { text: '…g5', correct: false, why: 'No toca la cadena de peones.' },
      ],
    },
    independent: {
      type: 'move', fen: '2r3k1/pp3ppp/2p5/3p4/3P4/4P3/PP3PPP/1R4K1 w - - 0 1', prompt: 'Empieza el ataque de minorías.',
      solutions: ['b4'],
      hints: ['Tienes dos peones contra tres en el flanco de dama.', 'Tu torre ya está detrás del peón de b.'],
      explanation: 'b4 gana espacio y prepara b5, la idea del ataque de minorías contra c6.',
    },
    transfer: {
      type: 'move', fen: '1r4k1/pp3ppp/4p3/3p4/3P4/2P5/PP3PPP/2R3K1 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Empieza el ataque de minorías.',
      solutions: ['b5'],
      hints: ['Ahora el flanco con menos peones es el tuyo.'],
      explanation: '…b5 prepara …b4 contra el peón de c3.',
    },
    assessment: [
      { type: 'move', fen: '2r3k1/pp3ppp/2p2n2/3p4/3Pp3/4P3/PPPN1PPP/2R3K1 w - - 0 1', prompt: 'Rompe la cadena negra d5-e4 por su base.', solutions: ['c4'], hints: [], explanation: 'c4 ataca d5, el peón que sostiene a e4.' },
      { type: 'choice', prompt: 'En el ataque de minorías, ¿qué buscas?', options: [{ text: 'Dejar al rival con un peón débil y atacarlo después con piezas', correct: true, why: 'Por ejemplo, un peón retrasado en c6 o aislado en d5.' }, { text: 'Coronar un peón enseguida', correct: false, why: 'Dos peones contra tres no coronan: el objetivo es crear una debilidad.' }, { text: 'Cambiar todos los peones', correct: false, why: 'Lo que buscas es una debilidad que dure.' }] },
      { type: 'choice', prompt: '¿Qué conviene hacer antes de una ruptura de peones?', options: [{ text: 'Preparar las piezas: torres detrás y piezas apuntando a esa zona', correct: true, why: 'La ruptura abre líneas: tus piezas tienen que estar listas para usarlas.' }, { text: 'Romper cuanto antes, sin esperar', correct: false, why: 'Una ruptura prematura suele quedarse en nada o crear debilidades propias.' }, { text: 'Cambiar las torres', correct: false, why: 'Las torres son justo las piezas que aprovechan las líneas abiertas.' }] },
    ],
  }),
];
