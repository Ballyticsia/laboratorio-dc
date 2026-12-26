import { lesson, m, a } from './build';

// Posiciones naturales de apertura usadas a lo largo del nivel
const ITA_ND4 = 'r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
const PHIL_BG4 = 'rn1qkbnr/ppp2ppp/3p4/4p3/2B1P1b1/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4';
const RUY_BB5 = 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';
const ITA4 = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 4';
const SCHOLAR = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3';

export const LEVEL1 = [
  lesson({
    id: 'n1-observar', level: 1, module: 'pensar', concept: 'pensar-observar', requires: ['n0-capturas-valor'],
    title: '¿Qué cambió con la última jugada?',
    summary: 'La primera pregunta de la rutina. Cada jugada del rival crea amenazas nuevas y deja casillas sin vigilar: aprende a verlas.',
    intuitive: {
      text: 'Imagina que entras a una habitación y alguien movió un mueble. Si no te fijas, tropiezas. En ajedrez pasa lo mismo: **la jugada del rival cambia la posición**, y la mayoría de los errores de principiante vienen de no preguntarse qué cambió.\n\nCada vez que el rival mueve, mira tres cosas: **¿qué ataca ahora la pieza que movió? ¿qué casillas dejó de vigilar? ¿abrió alguna línea para otra pieza?**\n\nEn el tablero: el caballo negro acaba de llegar a d4. Las flechas muestran lo que ataca.',
      fen: ITA_ND4, arrows: [a('d4', 'f3', 'threat'), a('d4', 'c2', 'threat')], marks: [m('d4', 'focus')],
    },
    technical: {
      text: 'Toda jugada produce tres tipos de cambio:\n\n1. **Ataques nuevos** de la pieza movida (desde su casilla de llegada).\n2. **Defensas perdidas**: la pieza ya no protege lo que protegía desde su casilla anterior.\n3. **Líneas abiertas**: al apartarse, puede despejar el camino de una torre, alfil o dama que estaba detrás (**ataque descubierto**).\n\nLos jugadores fuertes hacen este análisis de forma automática. Al principio lo harás de forma consciente; con práctica se volverá un hábito.',
      terms: { Amenaza: 'algo que el rival podrá hacer en su próxima jugada si no reaccionas.', 'Ataque descubierto': 'ataque que aparece cuando una pieza se aparta y libera la línea de otra.' },
    },
    demo: {
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', title: 'Demostración: la trampa de quien no observa',
      intro: 'Una trampa clásica. Las blancas no se preguntan qué cambió con cada jugada negra… y lo pagan caro.',
      moves: [
        { san: 'Nd4', text: 'El caballo negro llega a d4. ¿Qué cambió? Ataca el caballo de f3 y el peón de c2, y deja el peón de e5 sin un defensor.', arrows: [a('d4', 'f3', 'threat'), a('d4', 'c2', 'threat')] },
        { san: 'Nxe5', text: 'Las blancas ven solo el peón de e5 «gratis» y lo capturan sin preguntarse qué puede hacer el rival.' },
        { san: 'Qg5', text: '¡La dama ataca a la vez el caballo de e5 y el peón de g2, con amenaza sobre el enroque!', arrows: [a('g5', 'e5', 'threat'), a('g5', 'g2', 'threat')] },
        { san: 'Nxf7', text: 'Las blancas siguen comiendo sin mirar las amenazas…' },
        { san: 'Qxg2', text: 'La dama entra en g2 y ataca la torre de h1.' },
        { san: 'Rf1', text: 'La torre se salva, pero el rey blanco está cada vez más expuesto.' },
        { san: 'Qxe4+', text: 'Jaque. Las blancas deben interponer.' },
        { san: 'Be2', text: 'El alfil tapa el jaque…' },
        { san: 'Nf3#', text: 'Jaque mate. Todo empezó por no preguntarse: «¿qué cambió con la última jugada del rival?».', marks: [m('e1', 'attack')] },
      ],
    },
    example: {
      fen: PHIL_BG4, intro: 'Las negras acaban de jugar Ag4. Analicemos qué cambió y reaccionemos bien.',
      arrows: [a('g4', 'f3', 'threat'), a('g4', 'd1', 'alt')],
      moves: [
        { san: 'h3', text: 'Pregunta 1: ¿qué cambió? El alfil de g4 ataca el caballo de f3 y, detrás, apunta a la dama. Las blancas preguntan directamente al alfil: «¿te cambias o te retiras?».' },
        { san: 'Bxf3', text: 'Las negras cambian alfil por caballo.' },
        { san: 'Qxf3', text: 'La dama recaptura. Material igualado y las blancas tienen la pareja de alfiles.' },
      ],
    },
    guided: { type: 'squares', fen: ITA_ND4, prompt: 'El caballo negro acaba de llegar a d4. Marca todas las piezas blancas que están atacadas ahora.', answer: 'attacked:w', hints: ['Desde d4, el caballo salta a 8 casillas. Revisa cuáles tienen piezas blancas.', 'Mira hacia c2 y hacia f3.'], explanation: 'El caballo ataca el peón de c2 y el caballo de f3. Ambos están defendidos, pero ya sabes dónde mirar.' },
    independent: { type: 'squares', fen: PHIL_BG4, prompt: 'Las negras acaban de jugar Ag4. Marca las piezas blancas atacadas.', answer: 'attacked:w', hints: ['El alfil se mueve en diagonal: sigue la diagonal desde g4 hacia abajo a la izquierda.'], explanation: 'El alfil ataca el caballo de f3. Además, si el caballo se apartara, quedaría atacada la dama de d1 (esto se llama clavada, la verás en tácticas).' },
    transfer: { type: 'squares', fen: RUY_BB5, orientation: 'b', prompt: 'Juegas con negras. Las blancas acaban de jugar Ab5. Marca todas tus piezas atacadas.', answer: 'attacked:b', hints: ['No mires solo la pieza que se movió: revisa también el caballo de f3.'], explanation: 'El alfil ataca el caballo de c6, y el caballo de f3 ataca el peón de e5. Si el caballo de c6 desaparece, e5 queda sin defensa: ¡las amenazas se combinan!' },
    assessment: [
      { type: 'squares', fen: 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', prompt: 'Las negras jugaron d5. Marca tus piezas (blancas) atacadas.', answer: 'attacked:w', hints: [], explanation: 'El peón de d5 ataca el peón de e4.' },
      { type: 'squares', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', prompt: 'Las negras acaban de jugar Cf6. Marca tus piezas atacadas.', answer: 'attacked:w', hints: [], explanation: 'El caballo de f6 ataca el peón de e4.' },
      { type: 'squares', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR b KQkq - 1 2', orientation: 'b', prompt: 'Juegas con negras. Las blancas jugaron Df3. ¿Qué casillas de tu campo ataca ahora la dama a lo largo de la columna f? Marca solo la que contiene una pieza tuya.', answer: ['f7'], hints: [], explanation: 'La dama apunta a f7, el punto débil defendido solo por el rey.' },
    ],
  }),

  lesson({
    id: 'n1-desprotegidas', level: 1, module: 'pensar', concept: 'pensar-desprotegidas', requires: ['n1-observar'],
    title: 'Piezas atacadas, defendidas y colgadas',
    summary: 'Cuenta atacantes y defensores. Una pieza «colgada» es la forma más común de perder una partida de principiantes.',
    intuitive: {
      text: 'Una pieza está **atacada** cuando una pieza rival puede capturarla. Está **defendida** cuando, si la capturan, tú puedes recapturar.\n\nUna pieza está **colgada** cuando el rival puede ganarla: porque nadie la defiende, o porque la ataca una pieza de menos valor.\n\nRegla de oro: **«piezas sueltas se pierden»**. Una pieza sin defensores no está en peligro hoy, pero lo estará en cuanto el rival la ataque.',
      fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 5', marks: [m('e4', 'focus'), m('e5', 'focus')],
    },
    technical: {
      text: 'Para saber si una pieza está en peligro, **cuenta**:\n\n1. ¿Cuántas piezas rivales la atacan y cuántas propias la defienden?\n2. ¿Quién es el atacante más barato? Si una pieza de menos valor la ataca (por ejemplo, un peón ataca a tu caballo), está en peligro aunque esté defendida.\n3. Si hay varios atacantes y defensores, imagina las capturas en orden, empezando por las piezas más baratas.\n\nLa app usa exactamente este método (intercambio estático) para marcar las piezas colgadas en naranja.',
      terms: { Colgada: 'pieza que el rival puede ganar.', Suelta: 'pieza sin ningún defensor.', 'Pieza sobrecargada': 'pieza que defiende dos cosas a la vez y no puede cumplir ambas tareas.' },
    },
    demo: {
      fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', intro: 'Vamos a contar atacantes y defensores en una partida real.',
      moves: [
        { san: 'Nc3', text: 'Las blancas defienden su peón de e4 (atacado por el caballo de f6). Ahora tiene un defensor frente a un atacante.', marks: [m('e4', 'defend')] },
        { san: 'Bc5', text: 'Las negras desarrollan. Pregunta: ¿quién defiende ahora el peón de e5?', marks: [m('e5', 'focus')] },
        { san: 'Nxe5', text: 'El caballo blanco captura e5: el peón tenía un defensor (Cc6) frente a un atacante, pero…' },
        { san: 'Nxe5', text: 'Al recapturar, las negras ganan una pieza por un peón… de momento. Contar atacantes y defensores es el primer paso; el segundo es revisar las jugadas forzantes: aquí d4 atacaría a la vez alfil y caballo.' },
      ],
    },
    example: {
      fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 5', intro: 'Las negras acaban de capturar en e4. El caballo de e4 no tiene defensores: es una pieza suelta.',
      marks: [m('e4', 'focus')],
      moves: [
        { san: 'Re1', text: 'La torre ataca el caballo de e4, que no tiene defensores.', arrows: [a('e1', 'e4', 'threat')] },
        { san: 'd5', text: 'Las negras lo defienden con un peón.' },
        { san: 'd3', text: 'Ahora un peón ataca al caballo: un atacante barato contra una pieza valiosa. El caballo tendrá que retirarse.', arrows: [a('d3', 'e4', 'threat')] },
      ],
    },
    guided: { type: 'squares', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5', prompt: 'Marca todas las piezas negras que NO tienen ningún defensor (piezas sueltas).', answer: 'undefended:b', hints: ['Para cada pieza negra pregúntate: «si la capturan, ¿quién recaptura?».', 'Revisa el alfil de c5 y no olvides las torres de las esquinas.'], explanation: 'El alfil de c5, el peón de g7 (su alfil defensor se fue a c5) y las torres de las esquinas (aún no conectadas) no tienen defensores. No están atacadas ahora, pero son objetivos potenciales.' },
    independent: { type: 'squares', fen: 'rnb1kbnr/pppp1ppp/8/4p1q1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 1 3', prompt: 'Marca las piezas negras que puedes ganar ahora (colgadas).', answer: 'hanging:b', hints: ['¿Qué ataca tu alfil de c1?'], explanation: 'La dama de g5 está atacada por el alfil de c1 y no puede ser defendida de forma suficiente: está colgada.' },
    transfer: { type: 'squares', fen: 'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N1P/PPPP1PP1/R1BQK2R b KQkq - 0 5', orientation: 'b', prompt: 'Juegas con negras. Marca tus piezas colgadas (las que el rival puede ganar).', answer: 'hanging:b', hints: ['Revisa qué piezas atacan los peones blancos.'], explanation: 'El alfil de g4 está atacado por un peón (h3): aunque estuviera defendido, perder un alfil por un peón es mal negocio. Debes moverlo o cambiarlo.' },
    assessment: [
      { type: 'squares', fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPPQPPP/R1B1KBNR b KQkq - 3 3', orientation: 'b', prompt: 'Marca las piezas blancas sueltas (sin defensores).', answer: 'undefended:w', hints: [], explanation: 'Las torres de a1 y h1 y el peón de c2 no tienen defensores. El peón de e4 y el caballo de c3 sí están defendidos.' },
      { type: 'squares', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 3', orientation: 'b', prompt: 'Marca tus piezas (negras) atacadas.', answer: 'attacked:b', hints: [], explanation: 'El peón de d4 ataca e5.' },
      { type: 'move', fen: 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', prompt: 'Una pieza negra está colgada. Gánala.', solutions: ['Nxe5'], verify: 'wins-material', hints: [], explanation: 'El peón de e5 no tenía defensores.' },
      { type: 'choice', prompt: 'Tu caballo está atacado por un peón rival y defendido por tu dama. ¿Está a salvo?', options: [{ text: 'No: el peón vale menos que el caballo; si lo captura y recuperas, pierdes 2 puntos', correct: true, why: 'Un atacante más barato gana material aunque haya defensores.' }, { text: 'Sí, porque está defendido', correct: false, why: 'Estar defendido no basta si el atacante vale menos.' }] },
    ],
  }),

  lesson({
    id: 'n1-control', level: 1, module: 'pensar', concept: 'pensar-control', requires: ['n1-desprotegidas'],
    title: 'Controlar una casilla',
    summary: 'No hace falta ocupar una casilla para dominarla. Aprende a contar quién controla las casillas importantes.',
    intuitive: {
      text: '**Controlar** una casilla significa que tus piezas la atacan: si una pieza rival se coloca allí, puedes capturarla. Es como vigilar una puerta.\n\nLas casillas más valiosas son las del **centro** (d4, e4, d5, e5): desde ahí las piezas tienen más alcance.\n\nEn el tablero: tres piezas blancas vigilan d5 (en azul) frente a una negra.',
      fen: ITA4, marks: [m('d5', 'target'), m('c4', 'ctrl-w'), m('c3', 'ctrl-w'), m('e4', 'ctrl-w'), m('f6', 'ctrl-b')],
    },
    technical: {
      text: 'El **control** de una casilla se mide contando atacantes de cada bando (y considerando su valor). Si tienes más atacantes, el rival no puede instalar allí una pieza sin perderla.\n\nUn **puesto avanzado** es una casilla en campo rival que controlas con un peón y que el rival no puede atacar con sus peones: ideal para un caballo.\n\nEn la app, el Laboratorio puede pintar el **mapa de control** de toda la posición (azul: blancas, naranja: negras).',
      terms: { Control: 'número de piezas que atacan una casilla.', Centro: 'casillas d4, e4, d5, e5.', 'Centro ampliado': 'el cuadrado c3–f6.' },
    },
    demo: {
      fen: ITA4, intro: 'Mira cómo la lucha por d5 decide qué jugadas son posibles.', marks: [m('d5', 'target')],
      moves: [
        { san: 'd3', text: 'Las blancas refuerzan e4. Ahora controlan d5 con el alfil, el caballo y el peón de e4.' },
        { san: 'Bc5', text: 'Las negras desarrollan. ¿Pueden jugar ...d5? Contemos: atacan d5 con caballo, dama (por la columna, tras mover el peón) y peón; las blancas con tres piezas.' },
        { san: 'Bg5', text: 'Las blancas añaden presión clavando el caballo de f6, uno de los controladores negros de d5.', arrows: [a('g5', 'f6', 'threat')] },
      ],
    },
    example: {
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', intro: 'En la apertura, cada jugada lucha por el control del centro.',
      moves: [
        { san: 'Nf3', text: 'El caballo ataca e5 y controla d4.', marks: [m('e5', 'attack'), m('d4', 'ctrl-w')] },
        { san: 'Nc6', text: 'Las negras defienden e5 y controlan d4: ahora la casilla d4 está disputada.', marks: [m('d4', 'ctrl-both')] },
        { san: 'd4', text: 'Las blancas ocupan d4 con apoyo de dama y caballo: tienen más controladores que las negras.' },
      ],
    },
    guided: { type: 'squares', fen: ITA4, prompt: 'Marca todas las piezas blancas que controlan la casilla d5.', answer: 'attackers:d5:w', hints: ['Revisa los caballos, el alfil y los peones.', 'El peón de e4 ataca en diagonal hacia delante.'], explanation: 'Alfil de c4, caballo de c3 y peón de e4: tres controladores sobre d5.' },
    independent: { type: 'squares', fen: ITA4, orientation: 'b', prompt: 'Ahora desde el lado de las negras: marca las piezas negras que controlan d4.', answer: 'attackers:d4:b', hints: ['El peón de e5 ataca en diagonal hacia abajo.'], explanation: 'El caballo de c6 y el peón de e5 controlan d4.' },
    transfer: {
      type: 'choice', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4', prompt: '¿Quién controla más la casilla d5?',
      options: [
        { text: 'Las blancas: peón de c4 y caballo de c3', correct: false, why: 'Cuenta bien a las negras: peón de e6, caballo de f6 y la dama de d8 por la columna d (d7 y d6 están vacías).' },
        { text: 'Las negras: tienen más piezas apuntando a d5', correct: true, why: 'Negras: peón de e6, caballo de f6 y dama de d8 (tres). Blancas: peón de c4 y caballo de c3 (dos). Por eso las negras pueden mantener su peón en d5.' },
        { text: 'Está equilibrado', correct: false, why: 'Cuenta de nuevo los atacantes negros.' },
      ],
    },
    assessment: [
      { type: 'squares', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', prompt: 'Marca las piezas blancas que controlan d4.', answer: 'attackers:d4:w', hints: [], explanation: 'Solo el caballo de f3: la dama de d1 está tapada por su propio peón de d2.' },
      { type: 'squares', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', prompt: 'Marca las piezas negras que controlan d4.', answer: 'attackers:d4:b', hints: [], explanation: 'Caballo de c6 y peón de e5.' },
      { type: 'choice', prompt: '¿Por qué es importante controlar el centro?', options: [{ text: 'Las piezas centralizadas alcanzan más casillas y pueden ir rápido a cualquier flanco', correct: true, why: 'Exacto: el centro es el cruce de caminos del tablero.' }, { text: 'Porque así se da jaque más rápido', correct: false, why: 'El objetivo no es el jaque inmediato sino el dominio del espacio.' }] },
    ],
  }),

  lesson({
    id: 'n1-segura', level: 1, module: 'pensar', concept: 'pensar-jugada-segura', requires: ['n1-desprotegidas'],
    title: 'Jugada segura o jugada peligrosa',
    summary: 'Antes de soltar la pieza, comprueba que no la estás dejando colgada ni descuidando otra. El «chequeo de seguridad».',
    intuitive: {
      text: 'Has elegido una jugada. Antes de hacerla, hazte una pregunta sencilla: **«Si juego esto, ¿qué puede capturar el rival?»**.\n\nUna jugada **segura** no deja la pieza movida en una casilla donde se pierda, no deja sin defensa a otras piezas y no permite un mate.\n\nEste «chequeo de seguridad» de dos segundos te ahorrará la mitad de las derrotas.',
    },
    technical: {
      text: 'El chequeo de seguridad tiene tres partes:\n\n1. **Casilla de llegada**: ¿quién la ataca y quién la defiende? (intercambio).\n2. **Casilla de salida**: ¿qué defendía la pieza que voy a mover? Si era la única defensora de algo, eso queda suelto.\n3. **Rey**: ¿abre mi jugada alguna línea hacia mi rey o permite un mate en una?\n\nSi alguna falla, busca otra candidata.',
      terms: { 'Chequeo de seguridad': 'revisión de las consecuencias inmediatas de tu jugada antes de hacerla.', 'Defensor único': 'la única pieza que protege a otra.' },
    },
    demo: {
      fen: 'r1bqkbnr/p1pp1ppp/2n5/4p3/1p2P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 5', intro: 'El caballo de c3 está atacado por el peón de b4. Comparemos casillas.',
      marks: [m('c3', 'hanging')], arrows: [a('b4', 'c3', 'threat')],
      moves: [
        { san: 'Nd5', text: 'd5: ¿quién la ataca? Ningún peón ni pieza negra llega a d5 ahora. Es una casilla segura y central.', marks: [m('d5', 'good')] },
        { san: 'Nf6', text: 'Las negras atacan ahora el caballo y el peón de e4…' },
        { san: 'Nxf6+', text: 'Las blancas cambian el caballo atacado, con jaque. Buen hábito: si tu pieza es atacada, a veces la mejor respuesta es cambiarla.' },
      ],
    },
    example: {
      fen: 'rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', intro: 'Comparamos una jugada peligrosa con una segura.',
      moves: [
        { san: 'exd5', text: 'Antes de capturar en e5 conviene ver que el peón de d5 ataca nuestro peón de e4. Capturar en d5 elimina esa amenaza.' },
        { san: 'Qxd5', text: 'La dama negra recaptura en el centro… pero ¿es segura? Puede ser atacada por un caballo.' },
        { san: 'Nc3', text: 'El caballo ataca a la dama desarrollándose: las blancas ganan tiempo. La dama negra salió demasiado pronto.' },
      ],
    },
    guided: { type: 'move', fen: 'r1bqkbnr/p1pp1ppp/2n5/4p3/1p2P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 5', prompt: 'Tu caballo de c3 está atacado por un peón. Llévalo a una casilla segura.', solutions: ['Nd5', 'Ne2', 'Na4', 'Nb1'], verify: 'safe', hints: ['Para cada casilla posible, pregunta: «¿la ataca alguna pieza negra?».', 'Las casillas centrales seguras son las mejores.'], explanation: 'Cualquier casilla segura vale; d5 es la mejor porque además centraliza el caballo. Ojo con b5: parece segura, pero tras …c6 el caballo se queda sin casillas de huida.' },
    independent: { type: 'move', fen: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - 0 4', prompt: 'Desarrolla el alfil de c1 a una casilla activa y segura.', solutions: ['Bg5', 'Bf4', 'Bd2', 'Be3'], verify: 'safe', hints: ['Revisa qué peones negros pueden atacar cada casilla.', 'g5 clava el caballo de f6.'], wrong: { Bh6: 'El peón de g7 captura el alfil.' }, explanation: 'Bg5 es la más activa (clava el caballo); Bf4 también es buena. Lo importante: casillas donde el alfil no se pierde.' },
    transfer: { type: 'move', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 5 4', prompt: 'Juegan las negras. Desarrolla una pieza a una casilla segura sin perder material.', solutions: ['Bc5', 'Be7', 'Bb4'], verify: 'safe', hints: ['Antes de mover, revisa qué tenías atacado: el peón de e5 está atacado por el caballo de f3.', 'Cuidado con las piezas que dejas sin defensa.'], acceptWithinCp: 80, explanation: 'Ac5, Ae7 o Ab4 desarrollan sin perder nada. …d6 parece sólida, pero encierra al alfil y permite Cg5 con presión sobre f7.' },
    assessment: [
      { type: 'move', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR b KQkq - 1 2', prompt: 'Juegan las negras: desarrolla el caballo de g8 a una casilla segura.', solutions: ['Nf6', 'Ne7', 'Nh6'], verify: 'safe', hints: [], explanation: 'Cf6 es la casilla natural: segura, central y bloquea la diagonal de la dama hacia f7.' },
      { type: 'move', fen: 'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPPNPPPP/R1BQKBNR w KQkq - 2 2', prompt: 'Saca el caballo de g1 sin dejar nada colgado.', solutions: ['Ngf3', 'Nh3'], verify: 'safe', hints: [], explanation: 'Cgf3 desarrolla de forma natural.' },
      { type: 'choice', prompt: 'Tu alfil defiende un peón. Quieres mover el alfil para atacar. ¿Qué debes comprobar?', options: [{ text: 'Si el peón queda sin defensa y puede capturarse', correct: true, why: 'Es la segunda parte del chequeo: qué defendía la pieza que mueves.' }, { text: 'Nada, si el alfil ataca algo', correct: false, why: 'Atacar no sirve si pierdes material en otro lado.' }] },
    ],
  }),

  lesson({
    id: 'n1-candidatas', level: 1, module: 'pensar', concept: 'pensar-candidatas', requires: ['n1-segura'],
    title: 'Movimientos candidatos: jaques, capturas y amenazas',
    summary: 'No puedes calcularlo todo. Aprende a elegir 2–3 jugadas candidatas empezando por las más forzantes.',
    intuitive: {
      text: 'En una posición típica hay unas 30 jugadas legales. Nadie las calcula todas. Los buenos jugadores primero hacen una lista corta de **candidatas**.\n\nEl orden de búsqueda es: **Jaques → Capturas → Amenazas**. Son las jugadas **forzantes**: obligan al rival a responder, así que son más fáciles de calcular y suelen esconder las mejores oportunidades.',
    },
    technical: {
      text: 'Procedimiento:\n\n1. Lista **todos** los jaques posibles, aunque parezcan absurdos.\n2. Lista **todas** las capturas.\n3. Lista las jugadas que crean una **amenaza** (atacar una pieza suelta o más valiosa, amenazar mate).\n4. Si nada forzante funciona, piensa en jugadas **posicionales**: mejorar tu peor pieza, desarrollar, controlar el centro.\n\nDespués compara las candidatas imaginando la mejor respuesta del rival a cada una.',
      terms: { 'Jugada forzante': 'jaque, captura o amenaza: limita las respuestas del rival.', 'Movimiento candidato': 'jugada que merece ser analizada.' },
    },
    demo: {
      fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5', intro: 'Busquemos candidatas en orden.',
      moves: [
        { san: 'Bxf7+', text: 'Jaques: Axf7+ es el único. Lo analizamos: tras Rxf7, el rey queda expuesto pero perdimos un alfil por un peón. Es una candidata, no necesariamente la mejor.', arrows: [a('c4', 'f7', 'threat')] },
        { san: 'Kxf7', text: 'El rey captura.' },
        { san: 'Nxe5+', text: 'Captura con jaque (¡doble forzante!). Ahora el caballo ataca también c6 y d7.' },
        { san: 'Nxe5', text: 'Las negras recapturan.' },
        { san: 'd4', text: 'El peón ataca alfil y caballo a la vez (amenaza doble). Recuperan la pieza: mirar todas las forzantes descubre ideas así.', arrows: [a('d4', 'c5', 'threat'), a('d4', 'e5', 'threat')] },
      ],
    },
    example: {
      fen: 'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 2 5', intro: 'Revisemos las forzantes de las blancas aquí.',
      moves: [
        { san: 'Nxe5', text: 'Captura: Cxe5. Parece perder la dama por el alfil de g4… ¿o no?' },
        { san: 'Bxd1', text: 'Si las negras aceptan, se viene una sorpresa.' },
        { san: 'Bxf7+', text: 'Jaque.' },
        { san: 'Ke7', text: 'Única.' },
        { san: 'Nd5#', text: '¡Mate! Este es el famoso mate de Legal. Por eso conviene revisar todas las forzantes, incluso las que parecen perder material.' },
      ],
    },
    guided: { type: 'squares', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5', prompt: 'Paso 1 de la búsqueda: marca todas las piezas blancas que pueden dar jaque.', answer: 'checks', hints: ['Revisa cada pieza: ¿alguna puede llegar a una casilla que ataque al rey de e8?', 'El alfil de c4 mira hacia f7.'], explanation: 'Solo el alfil puede dar jaque (Axf7+). Primer paso completado: ahora sabes qué jaques existen.' },
    independent: { type: 'move', fen: 'r1b1kbnr/pppp1ppp/2n5/4p1q1/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', prompt: 'Busca jaques, capturas y amenazas. Encuentra la jugada que gana material.', solutions: ['Nxg5'], verify: 'wins-material', wrong: { 'Bxf7+': 'También gana material (…Rxf7 y Cxg5+), pero entregas el alfil. Cxg5 gana la dama gratis: entre dos capturas buenas, elige la que gana más.' }, hints: ['Revisa todas las capturas.', 'La dama negra está en g5.'], explanation: 'Cxg5: el caballo captura la dama, que estaba al alcance. Revisar todas las capturas evita perderse ganancias así.' },
    transfer: { type: 'move', fen: 'rnbqkb1r/pppp1ppp/5n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 3', prompt: 'Juegan las negras. El caballo blanco capturó en e5. Busca la candidata forzante más fuerte.', solutions: ['d6', 'Qe7'], hints: ['Antes de recuperar el peón, ataca al caballo.', 'El caballo de e5 no tiene buenas casillas defendidas.'], wrong: { Nxe4: 'Recuperas el peón, pero tras De2 tu caballo queda clavado/atacado en la columna e. Primero expulsa al caballo.' }, explanation: 'd6 (o De7) ataca el caballo, que debe retirarse; después las negras recuperarán el peón de e4. Es la defensa Petrov.', acceptWithinCp: 60 },
    assessment: [
      { type: 'move', fen: 'rnbqkbnr/ppp2ppp/8/3pp3/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3', prompt: 'Revisa todas las capturas y elige una buena.', solutions: ['dxe5', 'exd5'], hints: [], explanation: 'Hay dos capturas y las dos son jugables; el motor prefiere dxe5 (tras …dxe4 Dxd8+ el rey negro pierde el enroque). Lo importante es haberlas revisado todas antes de decidir.', acceptWithinCp: 120 },
      { type: 'move', fen: '6k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', prompt: 'Revisa los jaques: uno es decisivo.', solutions: ['Rb8#'], verify: 'mate', hints: [], explanation: 'Tb8#: mate del pasillo.' },
      { type: 'choice', prompt: '¿En qué orden revisas las jugadas forzantes?', options: [{ text: 'Jaques, capturas, amenazas', correct: true, why: 'De más a menos forzante.' }, { text: 'Amenazas, jaques, capturas', correct: false, why: 'Los jaques son los más forzantes: van primero.' }, { text: 'Solo las capturas', correct: false, why: 'Te perderías jaques y amenazas decisivas.' }] },
    ],
  }),

  lesson({
    id: 'n1-intenciones', level: 1, module: 'pensar', concept: 'pensar-intenciones', requires: ['n1-candidatas'],
    title: 'Las intenciones del rival y la respuesta probable',
    summary: 'Ponte en el lugar del rival: ¿qué haría si le tocara mover ahora? Anticipa y neutraliza sus planes.',
    intuitive: {
      text: 'Un truco poderoso: **imagina que el rival puede mover dos veces seguidas**. ¿Qué haría con la segunda jugada? Esa es su **amenaza**.\n\nEn el tablero, la dama y el alfil blancos apuntan a f7: si las negras no hacen nada, las blancas dan mate en f7 (el «mate del pastor»).',
      fen: SCHOLAR, arrows: [a('f3', 'f7', 'threat'), a('c4', 'f7', 'threat')], marks: [m('f7', 'hanging')],
    },
    technical: {
      text: 'Para descubrir la intención del rival:\n\n1. Mira su última jugada (¿qué cambió?).\n2. Haz su búsqueda de **jaques, capturas y amenazas** como si fuera tu turno.\n3. Si encuentras algo peligroso, tu jugada debe neutralizarlo: **defender, apartar, bloquear, contraatacar con algo mayor** o eliminar la pieza atacante.\n\nEsto se llama pensamiento **profiláctico** (prevenir antes que curar). Lo profundizarás en el nivel de estrategia.',
      terms: { Profilaxis: 'jugada que impide el plan del rival antes de que ocurra.', 'Respuesta forzada': 'la jugada que el rival está prácticamente obligado a hacer.' },
    },
    demo: {
      fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3', intro: 'Las blancas amenazan mate. Veamos una defensa correcta y su efecto.',
      moves: [
        { san: 'Nf6', text: 'El caballo bloquea la columna f: la dama ya no ve f7. Además desarrolla una pieza.', arrows: [a('f3', 'f7', 'threat')], marks: [m('f6', 'good')] },
        { san: 'Ne2', text: 'Las blancas desarrollan.' },
        { san: 'Bc5', text: 'Las negras siguen desarrollando y ahora amenazan a su vez el punto f2.' },
      ],
    },
    example: {
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', intro: 'El mate del pastor y cómo se defiende, jugada a jugada.',
      moves: [
        { san: 'Bc4', text: 'El alfil apunta a f7.' }, { san: 'Nc6', text: 'Las negras desarrollan sin mirar la intención rival…' },
        { san: 'Qh5', text: 'La dama también apunta a f7 y ataca e5. Amenaza: Dxf7#.', arrows: [a('h5', 'f7', 'threat')] },
        { san: 'g6', text: '¡Bien! g6 expulsa la dama y bloquea su diagonal hacia f7.' },
        { san: 'Qf3', text: 'La dama insiste por la columna f.' },
        { san: 'Nf6', text: 'El caballo bloquea de nuevo. Las negras han defendido y están desarrolladas.' },
      ],
    },
    guided: {
      type: 'choice', fen: SCHOLAR, prompt: 'Juegan las negras. ¿Qué amenaza el rival?', hints: ['Imagina que las blancas juegan otra vez.', '¿Qué pasaría si la dama captura en f7?'],
      options: [
        { text: 'Dxf7 jaque mate', correct: true, why: 'La dama captura en f7 apoyada por el alfil de c4: el rey no puede capturarla ni escapar.' },
        { text: 'Ganar el peón de e5', correct: false, why: 'El peón de e5 está defendido por el caballo de c6.' },
        { text: 'No amenaza nada', correct: false, why: 'Mira la columna f y la diagonal del alfil.' },
      ],
    },
    independent: { type: 'move', fen: SCHOLAR, prompt: 'Neutraliza la amenaza de mate con una jugada que además desarrolle.', solutions: ['Nf6'], verify: 'safe', hints: ['Necesitas defender o bloquear f7.', 'Un caballo puede tapar la columna f.'], explanation: 'Cf6 bloquea la línea de la dama hacia f7 y desarrolla una pieza. También servían De7 o Df6, aunque sacan la dama pronto.' },
    transfer: { type: 'move', fen: 'rnbqkb1r/pppp1ppp/5n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', prompt: 'Juegan las negras. Las blancas acaban de jugar Dh5 y amenazan Dxf7#. ¿Cuál es tu mejor respuesta?', solutions: ['Nxh5'], verify: 'wins-material', hints: ['¿Qué amenaza la dama de h5?', 'Antes de defenderte, revisa las capturas: ¿alguna pieza tuya ataca a la dama?'], wrong: { g6: 'Defiendes f7, pero ¡podías capturar la dama!', Qe7: 'Defiendes f7, pero ¡podías capturar la dama!' }, explanation: '¡La dama blanca está colgada! El caballo de f6 la captura. Antes de defenderte, revisa siempre si puedes capturar la pieza atacante.' },
    assessment: [
      { type: 'choice', fen: 'rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2', prompt: 'Juegan las negras. ¿Qué intención tiene el alfil de c4?', options: [{ text: 'Presionar el punto f7, defendido solo por el rey', correct: true, why: 'f7 es el punto débil de las negras al inicio.' }, { text: 'Atacar el peón de e5', correct: false, why: 'El alfil no ataca e5.' }] },
      { type: 'move', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', prompt: 'Las blancas amenazan mate. Defiéndete sin perder material.', solutions: ['g6', 'Qe7', 'Qf6'], verify: 'safe', hints: [], explanation: 'g6 expulsa la dama; De7 defiende f7 y e5.' },
      { type: 'move', fen: 'r1b1k1nr/pppp1ppp/2n5/2b1p3/2B1P2q/2N5/PPPP1PPP/R1BQK1NR w KQkq - 6 5', prompt: 'Juegan las blancas. Las negras amenazan algo grave. Encuentra una jugada segura que lo evite.', solutions: ['g3', 'Qe2', 'Qf3'], verify: 'safe', hints: [], explanation: 'La dama y el alfil apuntan a f2: amenazan Dxf2 mate. g3 corta la diagonal; De2 y Df3 defienden f2. ¡Cuidado! Cf3 ataca a la dama pero no defiende f2: …Dxf2 es mate.' },
    ],
  }),
];
