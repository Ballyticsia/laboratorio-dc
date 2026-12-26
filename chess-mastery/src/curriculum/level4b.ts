/**
 * Nivel 4 (continuación): estrategia.
 * Puestos avanzados, estructuras de peones, alfil bueno y malo, y cuándo cambiar piezas.
 * Las jugadas de las posiciones se revisaron con Stockfish (scripts/lessons/check_lessons.py):
 * en las posiciones de estrategia, la jugada pedida es la mejor o está muy cerca de la mejor.
 */
import { lesson, m, a } from './build';

export const LEVEL4B = [
  lesson({
    id: 'n4-puestos', level: 4, module: 'estrategia', concept: 'est-puestos', requires: ['n4-peor-pieza'],
    title: 'Casillas fuertes y puestos avanzados',
    summary: 'Una casilla del campo rival de la que ningún peón puede echar a tu pieza: el lugar ideal para un caballo.',
    intuitive: {
      text: 'Un **puesto avanzado** es una casilla en el campo rival en la que **ningún peón enemigo puede atacar** a tu pieza.\n\nEl caballo de d5 está protegido por el peón de e4, y ningún peón negro puede echarlo: no hay peón en la columna c y el de e5 ya no puede volver atrás. Desde allí molesta para siempre.',
      fen: '2rb2k1/pp3ppp/3p4/3Np3/4P3/8/PPP2PPP/3R2K1 w - - 0 1',
      marks: [m('d5', 'good')], arrows: [a('e4', 'd5', 'good')],
    },
    technical: {
      text: '- **Puesto avanzado**: casilla en la mitad del rival que ningún peón rival puede atacar, idealmente defendida por un peón propio.\n- El **caballo** es la pieza ideal para ocuparlo: necesita casillas estables cerca del rival.\n- Los **agujeros** aparecen porque los peones no retroceden: cada avance deja casillas que ya ningún peón podrá defender.\n- Si una pieza rival vigila tu puesto avanzado, **cámbiala** y la casilla será tuya.',
      terms: { 'Puesto avanzado': 'casilla del campo rival que ningún peón enemigo puede atacar.', Agujero: 'casilla que ya no puede defender ningún peón propio.' },
    },
    demo: {
      fen: '3r2k1/pp2bppp/3p4/4p3/4P3/8/PPP2PPP/1N1R2K1 w - - 0 1', intro: 'El caballo de b1 va hacia su casilla ideal.',
      marks: [m('d5', 'good')],
      moves: [
        { san: 'Nc3', text: 'Primer paso: el caballo apunta a d5.', arrows: [a('c3', 'd5', 'good')] },
        { san: 'Kf8', text: 'Las negras no pueden impedirlo: ningún peón negro vigila d5.' },
        { san: 'Nd5', text: 'El caballo llega al puesto avanzado, protegido por e4. Desde allí ataca el alfil de e7 y vigila c7 y f6.', arrows: [a('d5', 'e7', 'threat')] },
      ],
    },
    example: {
      fen: '3r2k1/pp2bppp/3p1n2/4p1B1/4P3/2N5/PPP2PPP/3R2K1 w - - 0 1', intro: 'El caballo negro de f6 vigila d5. Solución: eliminarlo.',
      marks: [m('d5', 'good'), m('f6', 'target')],
      moves: [
        { san: 'Bxf6', text: 'El alfil se cambia por el único defensor de d5.' },
        { san: 'Bxf6', text: 'Las negras recuperan la pieza.' },
        { san: 'Nd5', text: 'Ahora d5 es del caballo blanco: el alfil negro no puede disputarlo, porque es de casillas negras y d5 es blanca.' },
      ],
    },
    guided: {
      type: 'squares', fen: '3r2k1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/3R2K1 w - - 0 1',
      prompt: 'En el campo negro (filas 5 y 6), toca la casilla de la que ningún peón negro podría echar a tu caballo.',
      answer: ['d5'],
      hints: ['Los peones negros capturan en diagonal hacia abajo, y nunca retroceden.', 'Mira qué casilla no puede atacar ningún peón de las columnas vecinas.'],
      explanation: 'd5: no hay peón negro en la columna c y el de e5 ya no puede retroceder. En cualquier otra casilla de esas filas, algún peón negro podría atacar a tu caballo.',
    },
    independent: {
      type: 'move', fen: '3r2k1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/3R2K1 w - - 0 1', prompt: 'Lleva tu caballo a su mejor casilla.',
      solutions: ['Nd5'],
      hints: ['Busca el puesto avanzado.', 'Una casilla protegida por tu peón de e4.'],
      explanation: 'Cd5: el caballo se instala en el puesto avanzado, protegido por e4, y ataca el alfil de e7.',
    },
    transfer: {
      type: 'move', fen: '3r2k1/ppp2ppp/2n5/4p3/4P1b1/3P1N2/PP2BPPP/3R2K1 b - - 0 1', orientation: 'b',
      prompt: 'Juegas con negras. d4 sería un gran puesto avanzado para tu caballo, pero el caballo blanco de f3 lo vigila. Elimínalo.',
      solutions: ['Bxf3'],
      hints: ['¿Qué pieza tuya puede capturar el caballo de f3?'],
      explanation: '…Axf3: tras Axf3, …Cd4 instala tu caballo en el puesto avanzado. Ningún peón blanco puede atacarlo: no hay peón en la columna c y el de e4 ya pasó.',
    },
    assessment: [
      { type: 'move', fen: '1k2r3/pppb2pp/4p3/3p4/3P4/5N2/PPP2PPP/1K2R3 w - - 0 1', prompt: 'Ocupa el puesto avanzado con tu caballo.', solutions: ['Ne5'], hints: [], explanation: 'Ce5, protegido por d4: las negras no tienen peón en la columna f y el de d5 ya no puede retroceder.' },
      { type: 'choice', prompt: '¿Qué hace que una casilla sea un buen puesto avanzado?', options: [{ text: 'Que ningún peón rival pueda atacarla y que un peón tuyo la defienda', correct: true, why: 'Así tu pieza no puede ser expulsada y, si la cambian, recuperas con un peón.' }, { text: 'Que esté en el centro del tablero', correct: false, why: 'Estar en el centro ayuda, pero si un peón puede echar a tu pieza no es un puesto avanzado.' }, { text: 'Que la ataquen muchas piezas rivales', correct: false, why: 'Al contrario: cuantas menos piezas rivales la vigilen, mejor.' }] },
      { type: 'choice', prompt: 'Un caballo rival se instaló en un puesto avanzado en tu campo. ¿Qué te conviene?', options: [{ text: 'Cambiarlo por una de tus piezas menores', correct: true, why: 'Ningún peón puede echarlo: si no lo cambias, se queda allí.' }, { text: 'Atacarlo con un peón', correct: false, why: 'Por definición, ningún peón puede atacarlo.' }, { text: 'Esperar a que se vaya solo', correct: false, why: 'Un caballo en un puesto avanzado no tiene motivos para irse.' }] },
    ],
  }),

  lesson({
    id: 'n4-estructuras', level: 4, module: 'estrategia', concept: 'est-estructuras', requires: ['n4-puestos'],
    title: 'Estructuras de peones: aislados, doblados y pasados',
    summary: 'Reconocer las debilidades de peones y atacarlas con más piezas de las que las defienden.',
    intuitive: {
      text: 'Los peones **no retroceden**: cada avance cambia la estructura para siempre.\n\nEl peón negro de d5 está **aislado**: no tiene peones vecinos en las columnas c ni e que lo defiendan. Los peones blancos de f2 y f3 están **doblados**: dos en la misma columna, que se estorban.',
      fen: '6k1/pp3ppp/8/3p4/8/5P2/PP3PPP/6K1 w - - 0 1',
      marks: [m('d5', 'target'), m('f2', 'bad'), m('f3', 'bad')],
    },
    technical: {
      text: '- **Peón aislado**: sin peones propios en las columnas vecinas. Hay que defenderlo con piezas, y la casilla de delante es ideal para que el rival lo bloquee.\n- **Peones doblados**: dos peones en la misma columna. Se estorban y cuesta defenderlos.\n- **Peón retrasado**: se quedó detrás de sus vecinos y no puede avanzar sin perderse.\n- **Peón pasado**: ningún peón rival le cierra el paso ni puede capturarlo en su camino. En el final vale oro.\n- Contra una debilidad: **bloquéala** y **atácala con más piezas de las que la defienden**.',
      terms: { 'Peón aislado': 'peón sin peones propios en las columnas vecinas.', 'Peones doblados': 'dos peones del mismo color en una columna.', 'Peón pasado': 'peón sin peones rivales delante ni en las columnas vecinas.' },
    },
    demo: {
      fen: '3r2k1/pp3ppp/5n2/2bp4/8/2N1PB2/PP3PPP/3R2K1 w - - 0 1', intro: 'El peón de d5 está aislado. Cuenta: tres piezas blancas lo atacan y solo dos negras lo defienden.',
      marks: [m('d5', 'target')], arrows: [a('c3', 'd5', 'threat'), a('f3', 'd5', 'threat'), a('d1', 'd5', 'threat')],
      moves: [
        { san: 'Bxd5', text: 'El alfil captura: tres atacantes contra dos defensores.' },
        { san: 'Nxd5', text: 'Las negras recuperan…' },
        { san: 'Nxd5', text: '…y el caballo blanco vuelve a capturar. La torre de d8 no puede tomar: la de d1 defiende d5. Las blancas ganan un peón.' },
      ],
    },
    example: {
      fen: '3r2k1/pp3ppp/2n1pb2/8/2BP4/5N2/PP3PPP/3R2K1 b - - 0 1', intro: 'Ahora el peón aislado es el blanco de d4. El método es el mismo.',
      marks: [m('d4', 'target')], arrows: [a('f6', 'd4', 'threat'), a('c6', 'd4', 'threat'), a('d8', 'd4', 'threat')],
      moves: [
        { san: 'Bxd4', text: 'Tres piezas negras contra dos blancas: el alfil gana el peón.' },
        { san: 'Rd2', text: 'Las blancas no pueden recuperar el peón: tras Cxd4 Cxd4 Txd4 Txd4 perderían la torre a cambio de un caballo.' },
        { san: 'Kf8', text: 'Las negras tienen un peón de más y el rey se acerca al centro.' },
      ],
    },
    guided: {
      type: 'squares', fen: '6k1/pp3ppp/8/3p4/8/5P2/PP3PPP/6K1 w - - 0 1', prompt: 'Toca el peón aislado de las negras.',
      answer: ['d5'],
      hints: ['Busca un peón negro sin peones negros en las columnas de al lado.'],
      explanation: 'd5: las negras no tienen peones en las columnas c ni e.',
    },
    independent: {
      type: 'squares', fen: '6k1/pp3ppp/8/3p4/8/5P2/PP3PPP/6K1 w - - 0 1', prompt: 'Toca los dos peones doblados de las blancas.',
      answer: ['f2', 'f3'],
      hints: ['Busca dos peones blancos en la misma columna.'],
      explanation: 'f2 y f3 están en la misma columna: el de f2 no puede avanzar mientras f3 esté delante.',
    },
    transfer: {
      type: 'squares', fen: '6k1/p4ppp/8/2P5/8/8/P4PPP/6K1 w - - 0 1', prompt: 'Toca el peón pasado.',
      answer: ['c5'],
      hints: ['Un peón pasado no tiene peones rivales delante ni en las columnas vecinas.'],
      explanation: 'c5: no hay peones negros en las columnas b, c ni d que puedan frenarlo o capturarlo. El de a2 no es pasado: el peón de a7 le cierra el paso.',
    },
    assessment: [
      { type: 'move', fen: '1k2r3/ppp3pp/2n5/4pb2/8/2BP1N2/PPP3PP/1K2R3 w - - 0 1', prompt: 'Gana el peón aislado.', solutions: ['Bxe5'], hints: [], wrong: { Nxe5: 'También gana el peón, pero tras …Cxe5 Axe5 quedan alfiles de distinto color, un final con muchas tablas. Con Axe5 conservas el caballo.' }, explanation: 'Axe5: el peón de e5 está atacado tres veces (alfil, caballo y torre) y defendido dos (caballo y torre).' },
      { type: 'choice', prompt: 'Contra un peón aislado, ¿dónde conviene poner una pieza?', options: [{ text: 'En la casilla de delante, para bloquearlo', correct: true, why: 'Ningún peón rival puede echar a esa pieza, y el aislado queda inmóvil.' }, { text: 'Detrás del peón', correct: false, why: 'Desde detrás no lo frenas: el peón puede avanzar.' }, { text: 'Lo más lejos posible', correct: false, why: 'La debilidad hay que atacarla y bloquearla, no ignorarla.' }] },
      { type: 'choice', prompt: '¿Qué es un peón pasado?', options: [{ text: 'Uno sin peones rivales delante ni en las columnas vecinas', correct: true, why: 'Nada puede frenarlo salvo las piezas: por eso vale tanto en el final.' }, { text: 'Uno que ya pasó la mitad del tablero', correct: false, why: 'No depende de lo avanzado que esté.' }, { text: 'Uno sin peones propios al lado', correct: false, why: 'Ese es un peón aislado.' }] },
    ],
  }),

  lesson({
    id: 'n4-alfiles', level: 4, module: 'estrategia', concept: 'est-alfiles', requires: ['n4-estructuras'],
    title: 'Alfil bueno y alfil malo',
    summary: 'Un alfil encerrado por sus propios peones vale menos. Cómo reconocerlo y qué hacer con él.',
    intuitive: {
      text: 'Un alfil es **malo** cuando sus propios peones están fijos en casillas de su color: le tapan las diagonales.\n\nEl alfil negro de c8 es de casillas blancas, igual que los peones negros de d5 y e6: está encerrado. El alfil blanco de d3 tiene las diagonales libres, porque los peones blancos de d4 y e5 están en casillas negras: es el alfil **bueno**.',
      fen: '2b3k1/pp3ppp/4p3/3pP3/3P4/3B4/PP3PPP/6K1 w - - 0 1',
      marks: [m('c8', 'focus'), m('d5', 'bad'), m('e6', 'bad'), m('d3', 'good')],
    },
    technical: {
      text: '- **Alfil malo**: sus peones fijos están en casillas de su color. **Alfil bueno**: sus peones están en casillas del otro color.\n- Coloca tus peones en casillas del **color contrario** al de tu alfil.\n- Si tienes el alfil malo: **cámbialo** (mejor si es por el alfil bueno del rival), sácalo por delante de los peones antes de que se cierre la cadena o cambia la estructura con una ruptura.\n- Un alfil malo puede defender bien; lo grave es que no ataca.',
      terms: { 'Alfil malo': 'alfil encerrado por sus propios peones, fijos en casillas de su color.', 'Alfil bueno': 'alfil cuyos peones están en casillas del otro color.' },
    },
    demo: {
      fen: '1nb2rk1/p4ppp/1p2p3/3pP3/3P4/3B4/PP1N1PPP/5RK1 b - - 0 1', intro: 'Las negras tienen el alfil malo. Van a cambiarlo.',
      marks: [m('c8', 'focus')],
      moves: [
        { san: 'Ba6', text: 'El alfil sale por a6 y ofrece el cambio por el alfil bueno de las blancas.', arrows: [a('a6', 'd3', 'threat')] },
        { san: 'Bxa6', text: 'Si las blancas cambian…' },
        { san: 'Nxa6', text: '…las negras se libran de su alfil malo y las blancas pierden su mejor pieza menor.' },
      ],
    },
    example: {
      fen: '5rk1/pp1n1ppp/3b4/3p4/3Pp3/1P2P3/P4PPP/1NB2RK1 w - - 0 1', intro: 'Ahora el alfil malo es el blanco: sus peones de d4 y e3 están en casillas negras, como él.',
      marks: [m('c1', 'focus'), m('d4', 'bad'), m('e3', 'bad')],
      moves: [
        { san: 'Ba3', text: 'El alfil sale por a3 y ofrece el cambio por el alfil bueno de las negras.', arrows: [a('a3', 'd6', 'threat')] },
        { san: 'Bxa3', text: '' },
        { san: 'Nxa3', text: 'Alfiles fuera: las blancas ya no tienen una pieza mala.' },
      ],
    },
    guided: {
      type: 'choice', fen: '2b3k1/pp3ppp/4p3/3pP3/3P4/3B4/PP3PPP/6K1 w - - 0 1', prompt: '¿Cuál es el alfil malo?',
      options: [
        { text: 'El alfil negro de c8', correct: true, why: 'Sus peones de d5 y e6 están fijos en casillas blancas, como él.' },
        { text: 'El alfil blanco de d3', correct: false, why: 'Los peones blancos de d4 y e5 están en casillas negras: el alfil blanco tiene las diagonales libres.' },
        { text: 'Los dos son iguales', correct: false, why: 'La estructura de peones los hace muy distintos.' },
      ],
    },
    independent: {
      type: 'squares', fen: '2b3k1/pp3ppp/4p3/3pP3/3P4/3B4/PP3PPP/6K1 w - - 0 1', prompt: 'Toca los peones negros que están en casillas blancas (del color de su alfil).',
      answer: ['b7', 'd5', 'e6', 'f7', 'h7'],
      hints: ['a1 es una casilla negra; a2, blanca. Los colores se alternan.', 'Son cinco.'],
      explanation: 'b7, d5, e6, f7 y h7. Los que más estorban son d5 y e6: están fijos y no pueden avanzar.',
    },
    transfer: {
      type: 'move', fen: '1kr2bn1/ppp4p/3p2p1/3Pp3/4P3/4B3/PPP1N1PP/1KR5 b - - 0 1', orientation: 'b',
      prompt: 'Juegas con negras. Tu alfil de f8 es malo: tus peones de d6 y e5 están en casillas negras. Ofrece su cambio.',
      solutions: ['Bh6'],
      hints: ['¿Qué alfil blanco es de casillas negras?', 'Busca la diagonal que va hacia e3.'],
      explanation: '…Ah6 ofrece cambiar tu alfil malo por el alfil de e3.',
    },
    assessment: [
      { type: 'move', fen: '1kr5/ppp1n1pp/4b3/4p3/3pP3/3P2P1/PPP4P/1KR2BN1 w - - 0 1', prompt: 'Tu alfil de f1 es malo: tus peones de d3 y e4 están en casillas blancas. Ofrece su cambio.', solutions: ['Bh3'], hints: [], explanation: 'Ah3 ofrece cambiarlo por el alfil negro de e6.' },
      { type: 'choice', prompt: 'Tienes un alfil de casillas negras. ¿Dónde conviene poner tus peones?', options: [{ text: 'En casillas blancas, para no taparle las diagonales', correct: true, why: 'Así el alfil controla las casillas que los peones no pueden controlar.' }, { text: 'En casillas negras, para que el alfil los defienda', correct: false, why: 'Así el alfil se vuelve malo: sus propios peones le tapan.' }, { text: 'Da igual', correct: false, why: 'El color de las casillas de tus peones decide si tu alfil es bueno o malo.' }] },
      { type: 'choice', prompt: 'Tienes el alfil malo y el rival el bueno. ¿Qué plan es razonable?', options: [{ text: 'Cambiar tu alfil malo por el alfil bueno del rival', correct: true, why: 'Te quitas tu peor pieza y el rival pierde la mejor.' }, { text: 'Avanzar más peones a casillas de su color', correct: false, why: 'Eso lo encierra todavía más.' }, { text: 'Dejarlo así: no importa', correct: false, why: 'Una pieza que no ataca es casi una pieza de menos.' }] },
    ],
  }),

  lesson({
    id: 'n4-cambios', level: 4, module: 'estrategia', concept: 'est-cambios', requires: ['n4-columnas'],
    title: 'Cuándo cambiar piezas: espacio, ventaja y paso al final',
    summary: 'Cambiar piezas no es neutral: ayuda al que va ganando y al que tiene menos espacio. Y antes de entrar en un final hay que calcularlo.',
    intuitive: {
      text: 'Cada cambio de piezas cambia el tipo de partida.\n\nEn el tablero, las blancas tienen **más espacio**: sus peones de c4, d5 y e4 empujan a las piezas negras hacia atrás. Con poco sitio, las piezas se estorban. En general, al bando con menos espacio le alivia **cambiar piezas**, y el que tiene más espacio prefiere mantenerlas.',
      fen: 'rnbq1rk1/ppp2pbp/3p1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQK2R b KQ - 0 7',
      marks: [m('c4', 'ctrl-w'), m('d5', 'ctrl-w'), m('e4', 'ctrl-w')],
    },
    technical: {
      text: '- **Con ventaja material**: cambia piezas, no peones. Con menos piezas en el tablero, el material de más pesa más.\n- **Con menos espacio**: cambia piezas para que las tuyas tengan sitio. Con más espacio, evita los cambios.\n- **Si atacas al rey**: no cambies a tus atacantes. Si te atacan a ti, cambiar piezas te alivia.\n- **Cambia tus piezas malas por las buenas del rival**, nunca al revés.\n- **Paso al final**: antes de cambiar la última pieza, calcula el final que queda. Un final de peones no perdona: si el rey rival llega antes, no hay vuelta atrás.',
      terms: { 'Ventaja de espacio': 'controlar más casillas, sobre todo en el campo rival.', 'Simplificar': 'cambiar piezas para llegar a una posición más sencilla.' },
    },
    demo: {
      fen: '6k1/pp3ppp/4q3/8/2P5/1P2Q3/P4PPP/6K1 w - - 0 1', intro: 'Las blancas tienen un peón de más. ¿Cambiar las damas?',
      moves: [
        { san: 'Qxe6', text: 'Sí: sin damas, el peón de más pesa mucho más y desaparece cualquier peligro de jaques.' },
        { san: 'fxe6', text: '' },
        { san: 'f3', text: 'El final de peones está ganado: tres peones blancos contra dos en el flanco de dama crearán un peón pasado.' },
        { san: 'Kf7', text: '' },
        { san: 'Kf2', text: 'El rey blanco va hacia el centro.' },
      ],
    },
    example: {
      fen: '3r4/pp2kppp/8/8/2P5/4K3/PP3PPP/3R4 w - - 0 1', intro: 'Paso al final: ¿conviene cambiar las torres?',
      moves: [
        { san: 'Rxd8', text: 'Sí, porque el final de peones que queda está ganado.' },
        { san: 'Kxd8', text: '' },
        { san: 'Ke4', text: 'El rey blanco llega al centro antes que el negro…' },
        { san: 'Kc7', text: '' },
        { san: 'Kd5', text: '…y entra. Con un peón de más y el rey activo, el final de peones se gana.' },
      ],
    },
    guided: {
      type: 'choice', prompt: 'Vas un peón arriba en el medio juego. ¿Qué cambios te convienen?',
      options: [
        { text: 'Cambiar piezas, no peones', correct: true, why: 'Con menos piezas, el peón de más pesa más; y son los peones los que pueden coronar.' },
        { text: 'Cambiar peones, no piezas', correct: false, why: 'Cada cambio de peones acerca las tablas: con pocos peones, ganar es más difícil.' },
        { text: 'No cambiar nada', correct: false, why: 'Cambiar piezas simplifica la victoria.' },
      ],
    },
    independent: {
      type: 'move', fen: '4r3/pppk2pp/8/8/5P2/3K4/PPP3PP/4R3 w - - 0 1', prompt: 'Vas con un peón de más. Elige la mejor forma de seguir.',
      solutions: ['Rxe8'],
      hints: ['¿Qué pasa si cambias las torres?', 'Calcula el final de peones: ¿qué rey llega antes al centro?'],
      explanation: 'Txe8 Rxe8 y el rey blanco entra por d4 y e5: el final de peones está ganado.',
    },
    transfer: {
      type: 'move', fen: '3r4/pp3ppp/4k3/2p5/8/8/PP2KPPP/3R4 b - - 0 1', orientation: 'b', prompt: 'Juegas con negras y vas con un peón de más. ¿Cómo sigues?',
      solutions: ['Rxd1'],
      hints: ['Piensa en el final de peones.'],
      explanation: '…Txd1 Rxd1 y el rey negro entra por d5 y d4: el final de peones está ganado.',
    },
    assessment: [
      { type: 'choice', prompt: 'Tienes menos espacio y tus piezas se estorban. ¿Qué te suele convenir?', options: [{ text: 'Cambiar algunas piezas', correct: true, why: 'Con menos piezas, las que quedan tienen sitio.' }, { text: 'Evitar todos los cambios', correct: false, why: 'Eso conviene al que tiene más espacio.' }, { text: 'Avanzar todos los peones', correct: false, why: 'Los peones no retroceden: avanzar sin plan crea debilidades.' }] },
      { type: 'choice', prompt: 'Estás atacando al rey rival. ¿Te conviene cambiar las damas?', options: [{ text: 'Normalmente no: la dama es tu mejor atacante', correct: true, why: 'Sin dama, el ataque suele desaparecer.' }, { text: 'Sí, siempre', correct: false, why: 'Cambiar damas ayuda al que se defiende.' }, { text: 'Da igual', correct: false, why: 'Los cambios favorecen al defensor.' }] },
      { type: 'choice', prompt: 'Antes de cambiar la última pieza y entrar en un final de peones, ¿qué debes hacer?', options: [{ text: 'Calcular el final de peones: después no hay vuelta atrás', correct: true, why: 'En un final de peones cada tiempo cuenta y no quedan piezas para corregir errores.' }, { text: 'Nada: un final de peones siempre se gana con un peón de más', correct: false, why: 'No siempre: depende de los reyes, de los peones pasados y de los tiempos.' }, { text: 'Cambiar también algunos peones', correct: false, why: 'Con ventaja, conviene conservar los peones.' }] },
    ],
  }),
];
