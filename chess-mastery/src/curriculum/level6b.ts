/**
 * Nivel 6 (continuación): zugzwang y jugadas de espera; finales de piezas menores.
 * Posiciones revisadas con Stockfish (scripts/lessons/check_lessons.py).
 */
import { lesson, m, a } from './build';

export const LEVEL6B = [
  lesson({
    id: 'n6-zugzwang', level: 6, module: 'finales', concept: 'fin-zugzwang', requires: ['n6-oposicion'],
    title: 'Zugzwang: cuando mover es un problema',
    summary: 'Posiciones en las que pierde quien tiene el turno, cómo pasarle el turno al rival con una jugada de espera y para qué sirve la triangulación.',
    intuitive: {
      text: 'A veces **tener que mover es una desventaja**. Mira el tablero: cada rey ataca el peón rival y defiende el suyo.\n\nEl rey que se mueva tendrá que apartarse y **dejará caer su peón**. Quien tenga el turno pierde. Esta posición tiene nombre: el **trébuchet**.',
      fen: '8/8/8/4pK2/3kP3/8/8/8 w - - 0 1',
      marks: [m('e4', 'target'), m('e5', 'target')], arrows: [a('f5', 'e5', 'threat'), a('d4', 'e4', 'threat')],
    },
    technical: {
      text: '- **Zugzwang**: estás obligado a mover y cualquier jugada empeora tu posición. En los finales es muy frecuente, porque quedan pocas piezas y pocas jugadas útiles.\n- **Zugzwang mutuo**: pierde quien tenga el turno, sea quien sea (el trébuchet es el ejemplo más claro).\n- **Jugada de espera**: una jugada que no cambia nada (casi siempre de peón) para pasarle el turno al rival. Antes de entrar en un final de peones, **cuenta las jugadas de espera de cada bando**.\n- **Triangulación**: si no te quedan jugadas de peón, a veces el rey puede perder un tiempo recorriendo tres casillas en triángulo y volver a la misma posición con el turno cambiado. Solo funciona si el rey rival no puede imitarte.',
      terms: { Zugzwang: 'obligación de mover cuando cualquier jugada empeora tu posición.', 'Jugada de espera': 'jugada que no cambia nada y pasa el turno al rival.', 'Triangulación': 'maniobra del rey en triángulo para perder un tiempo.' },
    },
    demo: {
      fen: '8/8/8/4pK2/3kP3/8/8/8 b - - 0 1', intro: 'El trébuchet con las negras al turno.',
      marks: [m('e5', 'target')],
      moves: [
        { san: 'Kd3', text: 'Cualquier jugada del rey negro abandona e5: no hay ninguna casilla desde la que siga defendiéndolo.' },
        { san: 'Kxe5', text: 'Cae el peón. El rey blanco queda delante de su peón y el final está ganado.' },
      ],
    },
    example: {
      fen: '8/8/8/4pK2/3kP3/8/7P/8 w - - 0 1', intro: 'El mismo trébuchet, pero juegan las blancas… y tienen un peón de reserva.',
      moves: [
        { san: 'h4', text: '¡Jugada de espera! El peón de h no cambia nada, pero le pasa el turno a las negras.', marks: [m('h4', 'good')] },
        { san: 'Ke3', text: 'Ahora es el rey negro el que tiene que apartarse.' },
        { san: 'Kxe5', text: 'Las blancas ganan el peón. Un tiempo de reserva decidió el final.' },
      ],
    },
    guided: {
      type: 'choice', fen: '8/8/8/4pK2/3kP3/8/8/8 w - - 0 1', prompt: 'Juegan las blancas. ¿Qué ocurre?',
      options: [
        { text: 'Las blancas pierden su peón: el rey tiene que apartarse de e4', correct: true, why: 'Desde f5 el rey no tiene ninguna casilla libre junto a e4: f4 la ataca el peón de e5.' },
        { text: 'Las blancas ganan el peón de e5', correct: false, why: 'El peón de e5 está defendido por el rey negro.' },
        { text: 'Nada: el rey blanco puede esperar sin perder nada', correct: false, why: 'No hay jugada de espera: todas las jugadas del rey dejan e4 sin defensa.' },
      ],
    },
    independent: {
      type: 'move', fen: '8/8/8/2Kp4/3Pk3/8/P7/8 w - - 0 1', prompt: 'Pon a las negras en zugzwang.',
      solutions: ['a3', 'a4'],
      hints: ['Si mueves el rey, dejas de defender d4.', 'Busca una jugada que no cambie nada y le pase el turno al rival.'],
      explanation: 'a3 (o a4) es una jugada de espera: las negras tienen que mover el rey, abandonan d5 y cae el peón.',
    },
    transfer: {
      type: 'move', fen: '8/7p/8/3Kp3/4Pk2/8/8/8 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Gana el peón de e4.',
      solutions: ['h6', 'h5'],
      hints: ['Si mueves el rey, dejas caer tu peón de e5.', 'Tu peón de h puede gastar un tiempo.'],
      explanation: '…h6 (o …h5) pasa el turno: el rey blanco tiene que apartarse de e4 y las negras lo capturan.',
    },
    assessment: [
      { type: 'move', fen: '8/p7/8/3pK3/2kP4/8/8/8 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Pon a las blancas en zugzwang.', solutions: ['a6', 'a5'], hints: [], explanation: '…a6 (o …a5): el rey blanco tiene que apartarse y cae el peón de d4.' },
      { type: 'choice', prompt: '¿Para qué sirve la triangulación?', options: [{ text: 'Para perder un tiempo con el rey y dejar al rival con el turno', correct: true, why: 'El rey vuelve a la misma casilla en tres jugadas y el rival, que solo puede ir y volver, queda con el turno.' }, { text: 'Para acercar el rey más rápido', correct: false, why: 'Es un rodeo: se tarda tres jugadas en volver al mismo sitio.' }, { text: 'Para dar jaques desde tres casillas', correct: false, why: 'No tiene que ver con los jaques: es una forma de ganar un tiempo.' }] },
      { type: 'choice', prompt: 'En un zugzwang mutuo, ¿quién está en apuros?', options: [{ text: 'El que tiene el turno', correct: true, why: 'Por eso las jugadas de espera valen tanto: le pasan el turno al rival.' }, { text: 'Siempre el bando con menos material', correct: false, why: 'El material no decide: decide quién tiene que mover.' }, { text: 'Nadie: son tablas seguro', correct: false, why: 'Pierde el que tiene que mover.' }] },
    ],
  }),

  lesson({
    id: 'n6-piezas-menores', level: 6, module: 'finales', concept: 'fin-piezas-menores', requires: ['n6-cuadrado'],
    title: 'Finales de piezas menores: el alfil equivocado y cómo frenar peones',
    summary: 'Cuándo un alfil y un peón de más no bastan para ganar, cómo un alfil para un peón desde lejos y por qué el caballo sufre contra los peones de torre.',
    intuitive: {
      text: 'Con un **peón de torre** (columna a o h), mira de qué color es la **casilla de coronación**.\n\nAquí el peón corona en a8, que es **blanca**, y el alfil es de casillas **negras**: nunca podrá echar al rey negro de la esquina. Son **tablas**, aunque las blancas tengan un alfil y un peón de más.',
      fen: '1k6/8/P7/2K5/8/8/3B4/8 w - - 0 1',
      marks: [m('a8', 'target'), m('b8', 'focus'), m('d2', 'focus')],
    },
    technical: {
      text: '- **Alfil del color equivocado**: con un peón de torre, si el alfil no controla la casilla de coronación y el rey defensor llega a la esquina, son tablas.\n- **El alfil frena peones desde lejos**: le basta con vigilar una casilla del camino del peón, aunque esté en la otra punta del tablero.\n- **El caballo es lento**: necesita varias jugadas para cambiar de lado, y contra un peón de torre lo pasa peor porque en el borde tiene pocas casillas.\n- **El rey es una pieza más**: en estos finales el rey activo suele decidir.',
      terms: { 'Peón de torre': 'peón de la columna a o de la columna h.', 'Casilla de coronación': 'la casilla de la última fila a la que llega el peón.' },
    },
    demo: {
      fen: '1k6/8/P7/2K5/8/8/3B4/8 w - - 0 1', intro: 'Las blancas tienen alfil y peón de más… y no pueden ganar.',
      moves: [
        { san: 'Kb6', text: 'El rey blanco se acerca.' },
        { san: 'Ka8', text: 'El rey negro se mete en la esquina. El alfil no puede atacar a8: es una casilla blanca.', marks: [m('a8', 'target')] },
        { san: 'a7', text: 'Las negras no tienen jugadas: es ahogado, tablas. Si las blancas no avanzan el peón, el rey negro se queda yendo de a8 a b8 para siempre.' },
      ],
    },
    example: {
      fen: '1k6/8/8/PK6/4B3/8/8/8 w - - 0 1', intro: 'Ahora el alfil es de casillas blancas: controla a8 y el final se gana.',
      moves: [
        { san: 'a6', text: 'El alfil de e4 vigila b7 y a8: el rey negro no puede refugiarse en la esquina.', arrows: [a('e4', 'a8', 'good')] },
        { san: 'Ka7', text: 'Bloquea el peón todo lo que puede.' },
        { san: 'Bf5', text: 'El alfil se aparta y quita la casilla c8.' },
        { san: 'Kb8', text: '' },
        { san: 'Kb6', text: 'El rey blanco ocupa la casilla clave.' },
        { san: 'Ka8', text: 'Ahora sí puede entrar en a8, pero está encerrado.' },
        { san: 'Be6', text: 'Jugada de espera que sigue vigilando c8.' },
        { san: 'Kb8', text: 'Única jugada.' },
        { san: 'a7+', text: 'El peón avanza con jaque.' },
        { san: 'Ka8', text: '' },
        { san: 'Bd5#', text: 'Mate: el alfil del color bueno controla a8 y b7.', marks: [m('a8', 'attack')] },
      ],
    },
    guided: {
      type: 'choice', fen: '7k/8/5K2/7P/8/3B4/8/8 w - - 0 1', prompt: 'Las blancas tienen alfil y peón de más. ¿Pueden ganar?',
      options: [
        { text: 'No: son tablas, el alfil no controla h8', correct: true, why: 'h8 es una casilla negra y el alfil es de casillas blancas. El rey negro se queda en la esquina.' },
        { text: 'Sí, coronando el peón', correct: false, why: 'El rey negro bloquea h8 y nada puede echarlo de allí.' },
        { text: 'Sí, dando mate con el alfil', correct: false, why: 'Rey, alfil y peón de torre no bastan si el alfil no controla la esquina.' },
      ],
    },
    independent: {
      type: 'move', fen: '8/8/3k4/8/P2K4/4B3/8/8 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Salva la partida.',
      solutions: ['Kc7', 'Kd7', 'Kc6'],
      hints: ['¿En qué casilla corona el peón? ¿De qué color es?', 'Lleva tu rey hacia la esquina a8.'],
      wrong: { Ke7: 'Te alejas de la esquina: el peón corre y tu rey ya no llega a tiempo.' },
      explanation: 'a8 es blanca y el alfil es de casillas negras: si tu rey llega a la esquina, son tablas. …Rc7, …Rd7 o …Rc6 van hacia allá.',
    },
    transfer: {
      type: 'move', fen: '8/8/7B/5k2/8/1p6/8/7K w - - 0 1', prompt: 'Detén el peón negro (las tablas bastan).',
      solutions: ['Bg7', 'Bc1'],
      hints: ['El peón corona en b1, pero antes tiene que pasar por b2.', 'Busca una diagonal que vigile b2.'],
      explanation: 'Ag7 (la diagonal larga) o Ac1 vigilan b2: si el peón avanza, el alfil lo captura. El alfil frena peones desde lejos.',
    },
    assessment: [
      { type: 'move', fen: 'k7/8/6P1/8/2K5/b7/8/8 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras. Detén el peón blanco.', solutions: ['Bb2', 'Bf8'], hints: [], explanation: '…Ab2 (la diagonal larga) o …Af8 vigilan g7, la casilla por la que tiene que pasar el peón.' },
      { type: 'choice', prompt: 'Rey, alfil y peón de h contra rey. ¿Qué alfil necesitas para ganar?', options: [{ text: 'Uno de casillas negras, porque h8 es negra', correct: true, why: 'El alfil tiene que poder controlar la casilla de coronación.' }, { text: 'Uno de casillas blancas', correct: false, why: 'Ese no controla h8: el rey rival se refugia en la esquina.' }, { text: 'Da igual', correct: false, why: 'Con un peón de torre el color del alfil decide.' }] },
      { type: 'choice', prompt: '¿Contra qué peón le cuesta más a un caballo?', options: [{ text: 'Contra un peón de torre (columna a o h)', correct: true, why: 'En el borde el caballo tiene muy pocas casillas y tarda más en llegar a vigilar el camino del peón.' }, { text: 'Contra un peón central', correct: false, why: 'En el centro el caballo tiene más casillas desde las que vigilar.' }, { text: 'Le da igual: frena cualquier peón igual de bien', correct: false, why: 'El caballo es lento y en el borde pierde fuerza.' }] },
    ],
  }),
];
