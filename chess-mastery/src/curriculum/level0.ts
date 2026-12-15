import { lesson, m, a } from './build';
import { START_FEN } from '../chess/util';

const KK = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

export const LEVEL0 = [
  lesson({
    id: 'n0-coordenadas', level: 0, module: 'fundamentos', concept: 'fun-coordenadas',
    title: 'El mapa del tablero: coordenadas',
    summary: 'Cada casilla tiene nombre propio. Saber nombrarlas es la base para leer, calcular y hablar de ajedrez.',
    intuitive: {
      text: 'Piensa en el tablero como en el juego de **batalla naval** o en un mapa con cuadrícula. Las **columnas** (verticales) se nombran con letras de la **a** a la **h**, de izquierda a derecha desde el lado de las blancas. Las **filas** (horizontales) se numeran del **1** al **8**, empezando por el lado de las blancas.\n\nAsí, cada casilla se nombra con letra + número: la casilla marcada es **e4**: columna e, fila 4.',
      fen: START_FEN, marks: [m('e4', 'target', 'e4'), m('a1', 'focus', 'a1'), m('h8', 'focus', 'h8')],
    },
    technical: {
      text: 'El tablero tiene 64 casillas: 8 columnas × 8 filas. Las blancas empiezan en las filas 1 y 2; las negras, en las filas 7 y 8. La casilla de la esquina inferior derecha (**h1**) siempre es **clara**: «blanca a la derecha». Si el tablero está colocado al revés, las coordenadas no cambian: e4 sigue siendo e4 aunque lo mires desde el lado de las negras.\n\nAdemás de filas y columnas existen las **diagonales**: líneas de casillas del mismo color que se tocan por las esquinas, como a1–h8.',
      terms: { Columna: 'línea vertical de 8 casillas (de la a a la h).', Fila: 'línea horizontal de 8 casillas (del 1 al 8).', Diagonal: 'línea de casillas del mismo color unidas por sus esquinas.', 'Flanco de rey': 'columnas e–h. El de dama: columnas a–d.' },
    },
    demo: {
      fen: START_FEN, intro: 'Observa cómo cada jugada se describe con la casilla de llegada. Pulsa «Siguiente jugada».',
      moves: [
        { san: 'e4', text: 'El peón de la columna e avanza dos casillas: de e2 a e4.', marks: [m('e2', 'focus'), m('e4', 'target')] },
        { san: 'e5', text: 'Las negras responden: su peón va de e7 a e5.', marks: [m('e7', 'focus'), m('e5', 'target')] },
        { san: 'Nf3', text: 'El caballo de g1 salta a f3 (columna f, fila 3).', marks: [m('g1', 'focus'), m('f3', 'target')] },
      ],
    },
    example: {
      fen: START_FEN, intro: 'Otro ejemplo. Antes de pulsar, intenta adivinar en qué casilla terminará cada pieza.',
      moves: [
        { san: 'd4', text: 'Peón de d2 a d4: dos casillas hacia delante en la columna d.' },
        { san: 'd5', text: 'Las negras ocupan d5: los dos peones quedan frente a frente en la columna d.' },
        { san: 'c4', text: 'Peón de c2 a c4. Ahora ataca la casilla d5 en diagonal.', arrows: [a('c4', 'd5', 'threat')] },
      ],
    },
    guided: { type: 'squares', fen: START_FEN, prompt: 'Toca la casilla f6.', answer: 'square:f6', hints: ['Busca primero la columna f (la sexta empezando por la izquierda).', 'Ahora sube hasta la fila 6.'], explanation: 'f6 está en la columna f y la fila 6: es la casilla donde suele desarrollarse el caballo negro de g8.' },
    independent: { type: 'squares', fen: START_FEN, prompt: 'Marca todas las casillas vacías de la columna d.', answer: ['d3', 'd4', 'd5', 'd6'], hints: ['La columna d es la cuarta desde la izquierda.', 'Las filas 3, 4, 5 y 6 están vacías al empezar la partida.'], explanation: 'En la posición inicial, las filas 3 a 6 están vacías, así que en la columna d son d3, d4, d5 y d6.' },
    transfer: { type: 'squares', fen: START_FEN, orientation: 'b', prompt: 'Ahora miras el tablero desde el lado de las negras. Toca la casilla g3.', answer: 'square:g3', hints: ['Desde el lado de las negras, la columna a queda a tu derecha.', 'La fila 1 está ahora arriba.'], explanation: 'Las coordenadas no cambian al girar el tablero: g3 sigue siendo la casilla delante del caballo blanco de g1.' },
    assessment: [
      { type: 'squares', fen: START_FEN, prompt: 'Toca la casilla b6.', answer: 'square:b6', hints: [], explanation: 'Columna b, fila 6.' },
      { type: 'squares', fen: START_FEN, orientation: 'b', prompt: '(Vista desde las negras) Toca la casilla h3.', answer: 'square:h3', hints: [], explanation: 'Columna h, fila 3.' },
      { type: 'squares', fen: KK, prompt: 'Marca las 8 casillas de la gran diagonal a1–h8.', answer: ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8'], hints: [], explanation: 'La diagonal a1–h8 recorre las casillas oscuras desde la esquina de las blancas hasta la de las negras.' },
      { type: 'choice', prompt: '¿De qué color es siempre la casilla h1?', options: [{ text: 'Clara', correct: true, why: '«Blanca a la derecha»: la esquina derecha de cada jugador es clara.' }, { text: 'Oscura', correct: false, why: 'Recuerda la regla: la casilla de la esquina inferior derecha es clara.' }] },
    ],
  }),

  lesson({
    id: 'n0-movimientos', level: 0, module: 'fundamentos', concept: 'fun-movimientos', requires: ['n0-coordenadas'],
    title: 'Cómo se mueve cada pieza',
    summary: 'Repasamos los movimientos de las seis piezas fijándonos en algo nuevo: su alcance, qué las bloquea y qué casillas controlan.',
    intuitive: {
      text: 'Cada pieza tiene su forma de caminar:\n\n**Torre**: en línea recta (filas y columnas). **Alfil**: en diagonal. **Dama**: como torre y alfil juntos. **Rey**: una casilla en cualquier dirección. **Caballo**: en forma de «L» y es la única pieza que **salta**. **Peón**: avanza recto, pero **captura en diagonal**.\n\nEn el tablero ves las casillas a las que puede ir el caballo de d4: forman un círculo a su alrededor.',
      fen: '4k3/8/8/8/3N4/8/8/4K3 w - - 0 1',
      marks: ['b5', 'c6', 'e6', 'f5', 'f3', 'e2', 'c2', 'b3'].map((s) => m(s, 'escape')),
    },
    technical: {
      text: 'Las piezas de largo alcance (torre, alfil y dama) se detienen al encontrar otra pieza: si es rival pueden **capturarla**; si es propia, la casilla queda **bloqueada**. El caballo no se bloquea porque salta.\n\nEl peón tiene reglas especiales: en su primera jugada puede avanzar dos casillas; nunca retrocede; no puede avanzar si tiene una pieza delante, y captura una casilla en diagonal hacia delante.\n\nEl rey nunca puede ir a una casilla atacada por el rival: eso sería ponerse en jaque, y es ilegal.',
      terms: { 'Pieza de largo alcance': 'torre, alfil o dama: recorren varias casillas en una jugada.', Bloquear: 'interponer una pieza en el camino de otra.', 'Pieza menor': 'alfil o caballo. Piezas mayores: torre y dama.' },
    },
    demo: {
      fen: START_FEN, intro: 'Mira cómo cada pieza sale a jugar según su forma de moverse.',
      moves: [
        { san: 'e4', text: 'Peón: en su primera jugada avanza dos casillas.' },
        { san: 'e5', text: 'Las negras hacen lo mismo.' },
        { san: 'Bc4', text: 'Alfil: viaja en diagonal de f1 a c4, ahora que el peón de e2 ya no le estorba.', arrows: [a('f1', 'c4')] },
        { san: 'Nc6', text: 'Caballo: salta por encima de los peones, en «L», de b8 a c6.', arrows: [a('b8', 'c6')] },
        { san: 'Qf3', text: 'Dama: puede ir en diagonal como el alfil (de d1 a f3).', arrows: [a('d1', 'f3')] },
      ],
    },
    example: {
      fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', intro: 'En un tablero casi vacío se aprecia mejor el alcance de la torre y del rey.',
      moves: [
        { san: 'Ra4', text: 'La torre sube por la columna a hasta a4: ahora controla toda la fila 4.', marks: ['b4', 'c4', 'd4', 'e4', 'f4', 'g4', 'h4'].map((s) => m(s, 'controlled')) },
        { san: 'Kc5', text: 'El rey negro solo avanza una casilla. Fíjate: no puede pisar la fila 4.' },
        { san: 'Rh4', text: 'La torre recorre toda la fila hasta h4 porque nada la bloquea.' },
        { san: 'Kd5', text: 'El rey negro vuelve al centro.' },
        { san: 'Ke2', text: 'El rey blanco también avanza solo una casilla.' },
      ],
    },
    guided: { type: 'squares', fen: '4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', prompt: 'Marca todas las casillas a las que puede saltar el caballo de d4.', answer: 'targets:d4', hints: ['El caballo se mueve dos casillas en una dirección y una en perpendicular.', 'Desde el centro, un caballo tiene 8 casillas posibles.'], explanation: 'Un caballo en el centro alcanza 8 casillas. En una esquina solo tendría 2: por eso «caballo en el borde, caballo que no rinde».' },
    independent: { type: 'squares', fen: '4k3/8/8/1p6/2B5/8/4P3/4K3 w - - 0 1', prompt: 'Marca todas las casillas a las que puede ir el alfil de c4.', answer: 'targets:c4', hints: ['Recorre las cuatro diagonales que salen de c4.', 'Tu propio peón de e2 bloquea una diagonal; el peón negro de b5 se puede capturar.'], explanation: 'El alfil se detiene ante el peón propio de e2 (no puede ir a e2) y puede capturar el peón rival de b5, pero no seguir más allá.' },
    transfer: { type: 'squares', fen: '3k4/8/3p4/8/1P1R2n1/8/8/4K3 w - - 0 1', prompt: 'Marca todas las casillas a las que puede ir la torre de d4.', answer: 'targets:d4', hints: ['La torre se mueve por la fila 4 y por la columna d.', 'Puede capturar piezas rivales, pero no saltar por encima de ninguna.'], explanation: 'Hacia arriba llega a d6 capturando el peón; a la derecha, a g4 capturando el caballo; a la izquierda la bloquea el peón propio de b4; hacia abajo llega hasta d1.' },
    assessment: [
      { type: 'squares', fen: '4k3/8/8/8/8/8/8/N3K3 w - - 0 1', prompt: 'Marca las casillas a las que puede ir el caballo de a1.', answer: 'targets:a1', hints: [], explanation: 'Desde la esquina, el caballo solo tiene 2 casillas: b3 y c2.' },
      { type: 'squares', fen: '4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1', prompt: 'Marca todas las casillas a las que puede ir la dama de d4.', answer: 'targets:d4', hints: [], explanation: 'La dama combina torre y alfil: desde el centro alcanza 27 casillas en un tablero vacío.' },
      { type: 'squares', fen: '4k3/8/8/8/8/2r5/8/4K3 w - - 0 1', prompt: 'Marca las casillas a las que puede ir el rey blanco.', answer: 'targets:e1', hints: [], explanation: 'La torre negra controla la fila 3 y la columna c, pero el rey solo se mueve una casilla: d1, d2, e2, f1 y f2 están libres.' },
      { type: 'squares', fen: '4k3/8/8/8/8/3p4/4P3/4K3 w - - 0 1', prompt: 'Marca las casillas a las que puede ir el peón de e2.', answer: 'targets:e2', hints: [], explanation: 'Puede avanzar una o dos casillas (e3, e4) y también capturar en diagonal el peón de d3.' },
    ],
  }),

  lesson({
    id: 'n0-capturas-valor', level: 0, module: 'fundamentos', concept: 'fun-capturas-valor', requires: ['n0-movimientos'],
    title: 'Capturas y valor de las piezas',
    summary: 'No todas las piezas valen lo mismo. Aprende la escala de valores y a decidir si una captura te conviene.',
    intuitive: {
      text: 'Cuando capturas, quitas una pieza rival del tablero y la tuya ocupa su casilla. Pero ¡ojo!: si tu pieza puede ser capturada después, quizá pierdas más de lo que ganaste.\n\nPara decidir, los jugadores usan una escala de valores aproximada:\n\n**Peón = 1 · Caballo = 3 · Alfil = 3 · Torre = 5 · Dama = 9.** El rey no tiene valor numérico: es imprescindible.',
    },
    technical: {
      text: 'Una captura es **favorable** si ganas más puntos de los que puedes perder. Ejemplos: capturar un caballo (3) con un peón (1) aunque te recapturen el peón: ganas 3 y pierdes 1. Capturar un peón defendido con la dama es un mal negocio: ganas 1 y pierdes 9.\n\nA este cálculo de «quién captura qué y en qué orden» se le llama **intercambio**. Una pieza **colgada** es una pieza que se puede capturar gratis o con ganancia.',
      terms: { Material: 'el conjunto de piezas de cada bando, medido en puntos.', Intercambio: 'secuencia de capturas mutuas en una casilla.', 'Pieza colgada': 'pieza que el rival puede ganar porque está mal defendida.', Calidad: 'diferencia entre torre (5) y pieza menor (3). «Ganar la calidad» = cambiar un alfil o caballo por una torre.' },
    },
    demo: {
      fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3', intro: 'Veamos una captura buena y entendamos por qué lo es.',
      moves: [
        { san: 'Nf3', text: 'Las blancas atacan el peón de e5 con el caballo.', arrows: [a('f3', 'e5', 'threat')] },
        { san: 'Nxe4', text: 'Las negras capturan el peón de e4 con su caballo… ¿Es buena idea?', marks: [m('e4', 'attack')] },
        { san: 'Nxe4', text: 'El caballo de c3 recaptura. Resultado: las negras perdieron un caballo (3) por un peón (1). Mal negocio.', marks: [m('e4', 'good')] },
      ],
    },
    example: {
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 1 3', intro: 'Un intercambio equilibrado paso a paso.',
      moves: [
        { san: 'dxe5', text: 'El peón blanco de d4 captura el peón de e5: +1 para las blancas.' },
        { san: 'Nxe5', text: 'El caballo negro recaptura el peón: material igualado de nuevo.' },
        { san: 'Nf3', text: 'Ahora el caballo blanco ataca al caballo de e5, que deberá moverse. El intercambio fue justo: peón por peón.', arrows: [a('f3', 'e5', 'threat')] },
      ],
    },
    guided: { type: 'move', fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1', prompt: 'La dama negra está mal colocada. ¿Puedes ganarla?', solutions: ['Nxd5'], verify: 'wins-material', hints: ['Mira qué casillas ataca tu caballo.', 'El caballo de c3 llega a d5.'], explanation: 'El caballo captura la dama: ganas 9 puntos sin perder nada, porque nadie defiende d5.' },
    independent: { type: 'move', fen: '4k3/8/8/2b1r3/3P4/8/8/4K3 w - - 0 1', prompt: 'Tu peón puede capturar dos piezas. ¿Cuál te conviene más?', solutions: ['dxe5'], verify: 'wins-material', hints: ['Compara los valores: alfil 3, torre 5.'], wrong: { dxc5: 'Capturar el alfil gana 3 puntos, pero la torre vale 5. Elige siempre la captura más valiosa si ambas son seguras.' }, explanation: 'La torre vale 5 y el alfil 3: si ambas capturas son seguras, toma la de más valor.' },
    transfer: { type: 'move', fen: '4k3/8/5p2/4n3/8/8/1B6/4K3 w - - 0 1', prompt: 'Las blancas pueden capturar el caballo de e5. ¿Es buena idea? Juega la mejor jugada.', solutions: ['Bxe5'], hints: ['El caballo está defendido por el peón de f6.', 'Si capturas y te recapturan: ganas 3 y pierdes 3.'], explanation: 'Capturar el caballo con el alfil es un intercambio de pieza por pieza (3 por 3): no pierdes material y eliminas una pieza activa del rival.', acceptWithinCp: 80 },
    assessment: [
      { type: 'choice', prompt: '¿Cuántos puntos vale aproximadamente una torre?', options: [{ text: '3', correct: false, why: 'Eso vale una pieza menor (alfil o caballo).' }, { text: '5', correct: true, why: 'Correcto: torre = 5.' }, { text: '9', correct: false, why: 'Eso vale la dama.' }] },
      { type: 'move', fen: '4k3/8/8/8/8/2q5/1P6/4K3 w - - 0 1', prompt: 'Gana material.', solutions: ['bxc3'], verify: 'wins-material', hints: [], explanation: 'El peón captura la dama: ¡9 puntos por nada!' },
      { type: 'choice', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 2 3', prompt: '¿Es buena idea capturar el peón de e5 con la dama?', options: [{ text: 'Sí, gana un peón', correct: false, why: 'El caballo de c6 defiende e5: perderías la dama (9) por un peón (1).' }, { text: 'No: el peón está defendido por el caballo y perdería la dama', correct: true, why: 'Exacto: cuenta siempre los defensores antes de capturar.' }] },
      { type: 'move', fen: '4k3/8/8/8/3r4/8/4N3/4K3 w - - 0 1', prompt: 'Una pieza rival está colgada. Captúrala.', solutions: ['Nxd4'], verify: 'wins-material', hints: [], explanation: 'La torre de d4 no tenía defensores: el caballo la captura gratis.' },
    ],
  }),
];
