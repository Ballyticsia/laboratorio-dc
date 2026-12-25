"""Genera los datos de «Partidas de Carlsen» para la app.

Entrada:
  1. PGN de la colección goatchess (licencia MIT):
     https://raw.githubusercontent.com/goatchess/goatchess.github.io/master/pgn/Carlsen.pgn
  2. Análisis de Stockfish de cada posición, hecho con analyze.py (una línea JSON por partida).

Salida (en public/carlsen/):
  index.json   partidas (cabeceras, ritmo, precisión), ideas con sus cifras y colecciones.
  p<N>.json    jugadas, evaluaciones y mejor jugada de cada posición, 100 partidas por archivo.

Las cifras de las ideas salen solo de estos datos; tests/carlsen.test.ts recalcula varias en
TypeScript para comprobar que coinciden.

Uso: python3 -I build_data.py Carlsen.pgn all.jsonl ../../public/carlsen
"""
import chess, chess.pgn, json, math, os, re, statistics, sys

PGN, ANALYSIS, OUT = sys.argv[1:4]
CHUNK = 100
MATE = 20000          # |v| >= MATE: mate; v = ±(30000 - jugadas hasta el mate)
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}


def tc_of(event):
    """Ritmo según el nombre del torneo: c clásica, r rápida, b relámpago, o exhibición."""
    e = event.lower()
    if re.search(r'simul|vs chess\.com|vienna blindfold', e): return 'o'
    if re.search(r'blitz|bullet|speed|banter|lightning|armageddon|titled|arena|\bicc\b|showdown g5$', e): return 'b'
    if re.search(r'rapid|pro league|amber|blind|showdown|\btb\b|tiebreak|tie-break|playoff|play-off|arctic stars|uva four|ccas|^ko$', e): return 'r'
    return 'c'


def clamp(v):
    if abs(v) >= MATE: return 1500 if v > 0 else -1500
    return max(-1500, min(1500, v))


def cls_of(loss):
    if loss <= 15: return 'excelente'
    if loss <= 40: return 'buena'
    if loss <= 80: return 'razonable'
    if loss <= 160: return 'imprecision'
    if loss <= 350: return 'error'
    return 'grave'


def material(b):
    return sum(VAL[p.piece_type] for p in b.piece_map().values())


def ratio_txt(a, b):
    r = a / b if b else 0
    if r >= 2.5: return f"más de {int(r)} veces más victorias que derrotas"
    if r >= 1.75: return 'casi el doble de victorias que de derrotas'
    if r >= 1.2: return 'más victorias que derrotas'
    return 'tantas victorias como derrotas'


def dec1(x):
    return f"{x:.1f}".replace('.', ',')


def center_dist(sq):
    f, r = chess.square_file(sq), chess.square_rank(sq)
    return max(min(abs(f - 3), abs(f - 4)), min(abs(r - 3), abs(r - 4)))


# ---------- 1. partidas y análisis ----------
analysis = {}
for line in open(ANALYSIS):
    j = json.loads(line)
    if j.get('a'): analysis[j['i']] = j['a']

games = []
f = open(PGN, encoding='latin-1')
idx = -1
while True:
    g = chess.pgn.read_game(f)
    if g is None: break
    idx += 1
    if idx not in analysis: continue
    h = g.headers
    white, black = h.get('White', '?'), h.get('Black', '?')
    color = 'w' if white.startswith('Carlsen,M') else 'b' if black.startswith('Carlsen,M') else None
    if color is None: continue
    b = g.board()
    sans, ucis, boards_info = [], [], []
    for mv in g.mainline_moves():
        san = b.san(mv)
        boards_info.append({
            'mat': material(b), 'queens': len(b.pieces(chess.QUEEN, chess.WHITE)) + len(b.pieces(chess.QUEEN, chess.BLACK)),
            'kw': b.king(chess.WHITE), 'kb': b.king(chess.BLACK),
            'piece': b.piece_at(mv.from_square).piece_type, 'capture': b.is_capture(mv),
            'check': b.gives_check(mv), 'promo': mv.promotion is not None,
        })
        sans.append(san); ucis.append(mv.uci()); b.push(mv)
    a = analysis[idx]
    if len(a) != len(sans) + 1: continue
    evals, bests = [], []
    for i, (sc, best) in enumerate(a):
        if sc is None:  # posición final: mate o tablas
            sc = (-30000 if b.turn == chess.WHITE else 30000) if b.is_checkmate() else 0
        evals.append(sc)
        if i < len(sans): bests.append(best or '')
    res = h.get('Result', '*')
    score = {'1-0': 1.0, '0-1': 0.0, '1/2-1/2': 0.5}.get(res)
    if score is not None and color == 'b': score = 1 - score
    # pérdida y categoría de cada jugada (misma regla que la app)
    plies = []
    for i in range(len(sans)):
        sign = 1 if i % 2 == 0 else -1  # la colección no tiene posiciones iniciales propias
        mated = abs(evals[i + 1]) >= MATE and 30000 - abs(evals[i + 1]) == 0
        isbest = not bests[i] or ucis[i] == bests[i] or mated  # sin mejor jugada guardada cuenta como la mejor (igual que la app)
        loss = 0 if isbest else max(0, sign * clamp(evals[i]) - sign * clamp(evals[i + 1]))
        plies.append({'loss': loss, 'cls': cls_of(loss), 'best': isbest, 'mine': (i % 2 == 0) == (color == 'w'), **boards_info[i]})
    mine = [p['loss'] for p in plies if p['mine']]
    theirs = [p['loss'] for p in plies if not p['mine']]
    acc = lambda xs: round(sum(100 * math.exp(-x / 300) for x in xs) / len(xs), 1) if xs else None
    ce = [clamp(v) * (1 if color == 'w' else -1) for v in evals]  # evaluación vista por Carlsen
    games.append({
        'id': idx, 'white': white, 'black': black, 'result': res, 'score': score,
        'date': h.get('Date', '????.??.??'), 'event': h.get('Event', ''), 'site': h.get('Site', ''), 'round': h.get('Round', ''),
        'eco': h.get('ECO', ''), 'welo': h.get('WhiteElo', ''), 'belo': h.get('BlackElo', ''),
        'color': color, 'tc': tc_of(h.get('Event', '')), 'sans': sans, 'evals': evals, 'bests': bests, 'ucis': ucis,
        'plies': plies, 'ce': ce, 'acc': acc(mine), 'oacc': acc(theirs),
        'oelo': int((h.get('BlackElo') if color == 'w' else h.get('WhiteElo')) or 0),
        'opp': black if color == 'w' else white,
    })

print('partidas con análisis:', len(games), file=sys.stderr)
classical = [g for g in games if g['tc'] == 'c' and g['score'] is not None]
pct = lambda a, b: round(100 * a / b) if b else 0


def ex(g, ply, label, show=None):
    """Un ejemplo de una idea: abre la partida en `ply`; `fen` y `last` son la posición que se dibuja
    (en `show`, si se da: por ejemplo, el medio juego de una partida que se abre desde el principio)."""
    k = ply if show is None else show
    b = chess.Board()
    for u in g['ucis'][:k]: b.push_uci(u)
    return {'id': g['id'], 'ply': ply, 'label': label, 'fen': b.fen(), 'last': g['ucis'][k - 1] if k > 0 else None}


def vs(g):
    return f"{g['opp'].split(',')[0]} ({g['date'][:4]})"


# ---------- 2. ideas ----------
ideas = []

# 2.1 apertura: igualdad tras la jugada 15
s = [g for g in classical if len(g['sans']) >= 40]
eq = [g for g in s if abs(g['ce'][30]) <= 50]
w = [g for g in eq if g['score'] == 1]
l = [g for g in eq if g['score'] == 0]
exs = sorted(w, key=lambda g: -g['oelo'])[:3]
ideas.append({
    'id': 'apertura', 'icon': 'opening', 'title': 'No necesita ganar en la apertura',
    'fig': f"{pct(len(eq), len(s))}%", 'figLabel': 'de sus partidas clásicas seguían igualadas tras la jugada 15',
    'data': f"Contando {len(s)} partidas clásicas de más de 20 jugadas: en {len(eq)} la evaluación seguía entre −0,5 y +0,5 al llegar a la jugada 15. Aun así ganó {len(w)} de esas partidas ({pct(len(w), len(eq))}%) y perdió {len(l)} ({pct(len(l), len(eq))}%).",
    'tip': 'Elige aperturas que conozcas bien y que lleven a posiciones con piezas y planes claros. La ventaja no tiene que venir de la memoria: se puede ganar más adelante jugando mejor que el rival.',
    'think': '¿Mi posición es sana y tengo un plan? Entonces no necesito más de la apertura.',
    'examples': [ex(g, 30, f"Contra {vs(g)}: igualada en la jugada 15") for g in exs],
    'n': {'set': len(s), 'eq': len(eq), 'win': len(w), 'loss': len(l)},
})

# 2.2 finales igualados
ends = []
for g in classical:
    k = next((i for i, p in enumerate(g['plies']) if p['mat'] <= 26), None)
    if k is not None and abs(g['ce'][k]) <= 50: ends.append((g, k))
ew = [(g, k) for g, k in ends if g['score'] == 1]
ed = [(g, k) for g, k in ends if g['score'] == 0.5]
el = [(g, k) for g, k in ends if g['score'] == 0]
exs = sorted(ew, key=lambda t: -(len(t[0]['sans']) - t[1]) - t[0]['oelo'] / 50)[:3]
ideas.append({
    'id': 'finales', 'icon': 'flag', 'title': 'Sigue jugando los finales igualados',
    'fig': f"{len(ew)} a {len(el)}", 'figLabel': 'victorias contra derrotas en finales que el motor veía igualados (partidas clásicas)',
    'data': f"En {len(ends)} partidas clásicas llegó a un final con la evaluación entre −0,5 y +0,5. La mayoría terminaron en tablas ({len(ed)}, el {pct(len(ed), len(ends))}%), pero ganó {len(ew)} ({pct(len(ew), len(ends))}%) y perdió solo {len(el)} ({pct(len(el), len(ends))}%): {ratio_txt(len(ew), len(el))}.",
    'tip': 'Un final igualado no es un final terminado. Sigue haciendo jugadas útiles sin arriesgar: activa el rey, mejora la peor pieza, crea un peón pasado y espera a que el rival tenga que encontrar jugadas difíciles.',
    'think': '¿Puedo seguir presionando sin arriesgar nada? Si es así, todavía no son tablas.',
    'examples': [ex(g, k, f"Contra {vs(g)}: final igualado en la jugada {k // 2 + 1}") for g, k in exs],
    'n': {'set': len(ends), 'win': len(ew), 'draw': len(ed), 'loss': len(el)},
})


# 2.3 ventaja y defensa
def first_run(g, test, start=20):
    for i in range(start, len(g['ce']) - 1):
        if test(g['ce'][i]) and test(g['ce'][i + 1]): return i
    return None


adv = [(g, first_run(g, lambda v: v >= 200)) for g in classical]
adv = [(g, i) for g, i in adv if i is not None]
aw = [t for t in adv if t[0]['score'] == 1]
dis = [(g, first_run(g, lambda v: v <= -200)) for g in classical]
dis = [(g, i) for g, i in dis if i is not None]
saved = [t for t in dis if t[0]['score'] >= 0.5]
turned = [t for t in dis if t[0]['score'] == 1]
exs = sorted(aw, key=lambda t: -(len(t[0]['sans']) - t[1]) - t[0]['oelo'] / 50)[:2] + sorted(turned, key=lambda t: -t[0]['oelo'])[:1]
ideas.append({
    'id': 'ventaja', 'icon': 'trend', 'title': 'Cuando tiene ventaja, no la suelta',
    'fig': f"{pct(len(aw), len(adv))}%", 'figLabel': 'de las partidas clásicas en que llegó a +2 terminaron en victoria',
    'data': f"En {len(adv)} partidas clásicas tuvo al menos +2 (dos peones de ventaja, según el motor) y ganó {len(aw)}. En las {len(dis)} en que fue el rival quien tuvo +2, Carlsen salvó {len(saved)} ({pct(len(saved), len(dis))}%), y {len(turned)} las terminó ganando.",
    'tip': 'Con ventaja: no tengas prisa, quita primero el contrajuego del rival y después cambia piezas. En desventaja: busca la defensa más tenaz y crea problemas; convertir una ventaja también es difícil para el rival.',
    'think': 'Voy ganando: ¿qué es lo único que puede hacer mi rival? Voy perdiendo: ¿qué jugada le pone más difícil ganar?',
    'examples': [ex(g, i, f"Contra {vs(g)}: {'convierte desde' if g['score'] == 1 and g['ce'][i] > 0 else 'remonta desde'} la jugada {i // 2 + 1}") for g, i in exs],
    'n': {'adv': len(adv), 'advWin': len(aw), 'dis': len(dis), 'saved': len(saved), 'turned': len(turned)},
})

# 2.4 pocos errores
mineP = [p for g in classical for p in g['plies'] if p['mine']]
oppP = [p for g in classical for p in g['plies'] if not p['mine']]
good = lambda ps: pct(sum(1 for p in ps if p['loss'] <= 40), len(ps))
errs = lambda ps: sum(1 for p in ps if p['loss'] > 160)
every = lambda ps: round(len(ps) / max(1, errs(ps)))
exs = sorted([g for g in classical if g['score'] == 1 and len(g['sans']) >= 80 and g['oelo'] >= 2700], key=lambda g: -g['acc'])[:3]
ideas.append({
    'id': 'errores', 'icon': 'shield', 'title': 'Su fuerza está en evitar errores',
    'fig': f"1 de cada {every(mineP)}", 'figLabel': 'de sus jugadas en partidas clásicas fue un error (pierde más de 1,6 peones)',
    'data': f"Revisando {len(mineP)} jugadas suyas en partidas clásicas, el {good(mineP)}% fueron excelentes o buenas (pierden 0,4 peones o menos). Sus rivales, en esas mismas partidas, cometieron un error cada {every(oppP)} jugadas.",
    'tip': 'Antes de soltar la pieza, haz siempre la misma revisión: ¿qué deja sin defensa mi jugada? ¿qué amenaza el rival? ¿qué jaques y capturas tiene después? Evitar un error grave suma más que encontrar una jugada genial.',
    'think': 'Si juego esto, ¿cuál es la mejor respuesta del rival?',
    'examples': [ex(g, 0, f"Contra {vs(g)}: precisión del {int(g['acc'])}%", show=(len(g['sans']) // 4) * 2) for g in exs],
    'n': {'mine': len(mineP), 'mineErr': errs(mineP), 'opp': len(oppP), 'oppErr': errs(oppP)},
})


# 2.5 el momento decisivo llega tarde
def decisive(g):
    ce = g['ce']
    k = None
    for i in range(len(ce) - 1):
        if ce[i] < 150 <= ce[i + 1]: k = i
    if k is None or any(v < 100 for v in ce[k + 1:]): return None
    return k


wins = [g for g in classical if g['score'] == 1]
dec = [(g, decisive(g)) for g in wins]
dec = [(g, k) for g, k in dec if k is not None]
moves = sorted(k // 2 + 1 for _, k in dec)
med = int(statistics.median(moves)) if moves else 0
late = sum(1 for m in moves if m > 40)
long_w = sum(1 for g in wins if len(g['sans']) > 120)
exs = sorted([t for t in dec if t[1] // 2 + 1 >= 45], key=lambda t: -t[0]['oelo'])[:3]
ideas.append({
    'id': 'paciencia', 'icon': 'clock', 'title': f"Paciencia: 1 de cada {round(len(dec) / max(1, late))} victorias se decide tarde",
    'fig': f"{pct(late, len(dec))}%", 'figLabel': 'de sus victorias clásicas se decidieron después de la jugada 40',
    'data': f"En {len(dec)} de sus {len(wins)} victorias clásicas se puede ver el momento en que la evaluación pasó de menos de +1,5 a más de +1,5 para no volver a bajar. La mitad de esos momentos llegaron después de la jugada {med}, y en {late} ({pct(late, len(dec))}%) después de la jugada 40. {long_w} victorias ({pct(long_w, len(wins))}%) duraron más de 60 jugadas.",
    'tip': 'No te apresures a forzar. Mantén la tensión, haz jugadas que no empeoren tu posición y que le den al rival algo que resolver. Con el tiempo y el cansancio, los errores aparecen.',
    'think': '¿Hay una jugada útil que no arriesga nada? Hazla y deja que el rival piense.',
    'examples': [ex(g, k, f"Contra {vs(g)}: la partida se decide en la jugada {k // 2 + 1}") for g, k in exs],
    'n': {'wins': len(wins), 'dec': len(dec), 'median': med, 'late': late, 'long': long_w},
})

# 2.6 jugadas tranquilas
mid_best = [(g, i, p) for g in classical for i, p in enumerate(g['plies']) if p['mine'] and p['best'] and 20 <= i and p['mat'] > 26]
quiet = [t for t in mid_best if not t[2]['capture'] and not t[2]['check'] and not t[2]['promo']]
cands = [t for t in quiet if t[0]['score'] == 1 and 30 <= t[0]['ce'][t[1]] <= 150 and t[2]['piece'] != chess.KING]
cands.sort(key=lambda t: (-t[0]['oelo'], t[0]['id']))  # contra los rivales más fuertes
seen, exs = set(), []
for t in cands:
    if t[0]['id'] in seen: continue
    seen.add(t[0]['id']); exs.append(t)
    if len(exs) == 3: break
ideas.append({
    'id': 'tranquilas', 'icon': 'feather', 'title': 'Muchas de sus mejores jugadas son tranquilas',
    'fig': f"{pct(len(quiet), len(mid_best))}%", 'figLabel': 'de sus jugadas en el medio juego que coinciden con la del motor no son capturas ni jaques',
    'data': f"En el medio juego de sus partidas clásicas, {len(mid_best)} de sus jugadas fueron la primera opción del motor. De ellas, {len(quiet)} ({pct(len(quiet), len(mid_best))}%) no capturan, no dan jaque y no coronan: mejoran una pieza, preparan un avance o quitan casillas al rival.",
    'tip': 'Cuando no hay nada táctico, pregúntate cuál es tu peor pieza y llévala a una casilla mejor. Una torre a una columna abierta, un caballo a un puesto avanzado o un peón que gana espacio también son grandes jugadas.',
    'think': '¿Cuál es mi peor pieza? ¿Dónde estaría mejor?',
    'examples': [ex(g, i, f"Contra {vs(g)}: adivina la jugada {i // 2 + 1}") for g, i, _ in exs],
    'n': {'best': len(mid_best), 'quiet': len(quiet)},
})

# 2.7 sin damas
s = [g for g in classical if len(g['sans']) >= 60]
nq = [g for g in s if g['plies'][50]['queens'] == 0]
rest = [g for g in s if g['plies'][50]['queens'] > 0]
wr = lambda gs: pct(sum(1 for g in gs if g['score'] == 1), len(gs))
exs = sorted([g for g in nq if g['score'] == 1 and abs(g['ce'][50]) <= 50], key=lambda g: -g['oelo'])[:3]
ideas.append({
    'id': 'damas', 'icon': 'crown', 'title': 'Sin damas también se gana',
    'fig': f"{pct(len(nq), len(s))}%", 'figLabel': 'de sus partidas clásicas largas ya no tenían damas en la jugada 25',
    'data': f"De {len(s)} partidas clásicas de más de 30 jugadas, en {len(nq)} ya se habían cambiado las damas al llegar a la jugada 25. En ellas ganó el {wr(nq)}%; en las demás, el {wr(rest)}%.",
    'tip': 'No evites el cambio de damas por miedo a que la partida se apague. Si tu estructura de peones o tu rey están mejor, el final te favorece: cambiar damas puede ser el camino a ganar.',
    'think': 'Si cambiamos damas, ¿qué final queda y quién lo juega mejor?',
    'examples': [ex(g, 50, f"Contra {vs(g)}: sin damas e igualados en la jugada 25") for g in exs],
    'n': {'set': len(s), 'noQueens': len(nq), 'winNq': wr(nq), 'winRest': wr(rest)},
})

# 2.8 rey activo
kd_m, kd_o, km, tot, okm, otot = [], [], 0, 0, 0, 0
per_game = []
for g in classical:
    gk = 0
    for i, p in enumerate(g['plies']):
        if p['mat'] > 26 or p['queens'] > 0: continue
        me_k, op_k = (p['kw'], p['kb']) if g['color'] == 'w' else (p['kb'], p['kw'])
        kd_m.append(center_dist(me_k)); kd_o.append(center_dist(op_k))
        if p['mine']:
            tot += 1
            if p['piece'] == chess.KING: km += 1; gk += 1
        else:
            otot += 1
            if p['piece'] == chess.KING: okm += 1
    per_game.append((g, gk))
exs = [g for g, k in sorted([t for t in per_game if t[0]['score'] == 1], key=lambda t: -t[1] - t[0]['oelo'] / 400)[:3]]
ideas.append({
    'id': 'rey', 'icon': 'king', 'title': 'En el final, el rey trabaja',
    'fig': f"{pct(km, tot)}%", 'figLabel': 'de sus jugadas en finales sin damas mueven el rey',
    'data': f"En los finales sin damas de sus partidas clásicas, {km} de sus {tot} jugadas movieron el rey ({pct(km, tot)}%); sus rivales, el {pct(okm, otot)}%. No es un truco suyo sino un principio que siguen los dos jugadores: el rey de Carlsen estuvo, de media, a {dec1(statistics.mean(kd_m))} casillas del centro, y el del rival a {dec1(statistics.mean(kd_o))}.",
    'tip': 'Cuando salen las damas, el rey ya no corre peligro: llévalo al centro o hacia los peones. Un rey activo defiende, ataca peones y escolta a los suyos hasta coronar.',
    'think': 'Ya no hay damas: ¿a dónde va mi rey?',
    'examples': [ex(g, next((i for i, p in enumerate(g['plies']) if p['mat'] <= 26 and p['queens'] == 0), 0), f"Contra {vs(g)}: muchas jugadas de rey en el final") for g in exs],
    'n': {'kingMoves': km, 'endMoves': tot, 'oppKingMoves': okm, 'oppEndMoves': otot},
})

# 2.9 variedad de aperturas
first = {}
for g in classical:
    if g['color'] == 'w' and g['sans']: first[g['sans'][0]] = first.get(g['sans'][0], 0) + 1
nw = sum(first.values())
top = sorted(first.items(), key=lambda t: -t[1])
eco_w = {g['eco'] for g in classical if g['color'] == 'w' and g['eco']}
eco_b = {g['eco'] for g in classical if g['color'] == 'b' and g['eco']}
names = {'e4': '1.e4', 'd4': '1.d4', 'Nf3': '1.Cf3', 'c4': '1.c4', 'g3': '1.g3', 'b3': '1.b3', 'f4': '1.f4', 'Nc3': '1.Cc3', 'e3': '1.e3', 'd3': '1.d3', 'c3': '1.c3', 'a3': '1.a3', 'b4': '1.b4', 'g4': '1.g4', 'h3': '1.h3', 'a4': '1.a4', 'h4': '1.h4'}
tops = ', '.join(f"{names.get(m, '1.' + m)} el {pct(n, nw)}%" for m, n in top[:4])
exs = []
for m, _ in top[:3]:
    c = sorted([g for g in classical if g['color'] == 'w' and g['sans'] and g['sans'][0] == m and g['score'] == 1], key=lambda g: -g['oelo'])
    if c: exs.append(ex(c[0], 0, f"Con {names.get(m, m)} contra {vs(c[0])}", show=1))
ideas.append({
    'id': 'aperturas', 'icon': 'book', 'title': 'No depende de una sola apertura',
    'fig': f"{len(eco_w | eco_b)}", 'figLabel': 'códigos de apertura distintos en sus partidas clásicas',
    'data': f"Con blancas jugó {len(eco_w)} códigos de apertura distintos y con negras {len(eco_b)}. Como primera jugada con blancas eligió {tops}.",
    'tip': 'Aprende las ideas de varias aperturas, no solo las jugadas. Así podrás llevar la partida a posiciones que conoces y que incomodan a tu rival.',
    'think': '¿Qué tipo de posición le gusta a mi rival? ¿Y a mí?',
    'examples': exs,
    'n': {'ecoW': len(eco_w), 'ecoB': len(eco_b), 'first': dict(top[:6])},
})

# ---------- 3. evolución por año ----------
by_year = {}
for g in classical:
    y = g['date'][:4]
    if not y.isdigit() or g['acc'] is None: continue
    e = by_year.setdefault(y, {'y': int(y), 'n': 0, 'acc': 0.0, 'pts': 0.0, 'mv': 0, 'good': 0, 'err': 0})
    e['n'] += 1; e['acc'] += g['acc']; e['pts'] += g['score']
    for p in g['plies']:
        if not p['mine']: continue
        e['mv'] += 1; e['good'] += p['loss'] <= 40; e['err'] += p['loss'] > 160
# Separador de miles en los textos (67445 → 67.445); los años (1990–2030) se dejan como están.
def thousands(txt):
    return re.sub(r'(?<![\d,.])(\d{4,})(?![\d,])', lambda m: m.group(1) if len(m.group(1)) == 4 and 1990 <= int(m.group(1)) <= 2030 else f"{int(m.group(1)):,}".replace(',', '.'), txt)


for i in ideas:
    for k in ('fig', 'figLabel', 'data'):
        i[k] = thousands(i[k])

years = [{'y': e['y'], 'n': e['n'], 'acc': round(e['acc'] / e['n'], 1), 'good': pct(e['good'], e['mv']), 'err': round(100 * e['err'] / e['mv'], 1), 'score': pct(e['pts'], e['n'])}
         for e in sorted(by_year.values(), key=lambda e: e['y'])]

# ---------- 4. colecciones ----------
def ids(gs, n=12): return [g['id'] for g in gs][:n]

cols = [
    {'id': 'mundial', 'title': 'Campeonatos del mundo', 'text': 'Las partidas de sus matches por el título mundial (2013, 2014, 2016 y 2018).',
     'ids': [g['id'] for g in games if re.match(r'^WCh 20\d\d$', g['event'])]},
    {'id': 'nino', 'title': 'De niño a gran maestro', 'text': 'Victorias de 2001 a 2004, cuando tenía entre 10 y 13 años.',
     'ids': ids(sorted([g for g in classical if g['score'] == 1 and g['date'][:4] in ('2001', '2002', '2003', '2004')], key=lambda g: -g['oelo']), 12)},
    {'id': 'finales', 'title': 'Finales igualados que ganó', 'text': 'Llegó al final con la evaluación entre −0,5 y +0,5 y acabó ganando.',
     'ids': ids([g for g, k in sorted(ew, key=lambda t: -t[0]['oelo'])], 12)},
    {'id': 'remontadas', 'title': 'Remontadas', 'text': 'Su rival llegó a tener +2 y Carlsen terminó ganando.',
     'ids': ids([g for g, i in sorted(turned, key=lambda t: -t[0]['oelo'])], 12)},
    {'id': 'top', 'title': 'Victorias contra los mejores', 'text': 'Partidas clásicas ganadas a rivales de 2780 o más.',
     'ids': ids(sorted([g for g in classical if g['score'] == 1 and g['oelo'] >= 2780], key=lambda g: (-g['oelo'], g['id'])), 12)},
]

# ---------- 5. archivos ----------
os.makedirs(OUT, exist_ok=True)
games.sort(key=lambda g: g['id'])
cnt = {k: sum(1 for g in games if g['tc'] == k) for k in 'crbo'}
positions = sum(len(g['evals']) for g in games)


def dump_lines(path, head, rows):
    """JSON de una sola lista con un registro por línea (o un objeto cuyo campo `games` es esa lista)."""
    with open(path, 'w', encoding='utf-8') as fo:
        if head is None:
            fo.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')
        else:
            h = json.dumps(head, ensure_ascii=False, separators=(',', ':'))
            fo.write(h[:-1] + ',"games":[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]}\n')


meta = {
    'source': 'Colección «Carlsen.pgn» de goatchess (github.com/goatchess/goatchess.github.io), licencia MIT',
    'engine': 'Stockfish 16, 40.000 nodos por posición',
    'chunk': CHUNK, 'count': len(games), 'positions': positions, 'byTc': cnt,
    'from': min(g['date'][:4] for g in games), 'to': max(g['date'][:4] for g in games),
    'fields': ['id', 'white', 'black', 'result', 'date', 'event', 'site', 'round', 'eco', 'whiteElo', 'blackElo', 'plies', 'carlsen', 'tc', 'acc'],  # acc: precisión de Carlsen
    'ideas': ideas, 'years': years, 'collections': cols,
}
rows = [[g['id'], g['white'], g['black'], g['result'], g['date'], g['event'], g['site'], g['round'], g['eco'], g['welo'], g['belo'], len(g['sans']), g['color'], g['tc'], g['acc']] for g in games]
dump_lines(os.path.join(OUT, 'index.json'), meta, rows)
chunks = {}
for g in games:
    chunks.setdefault(g['id'] // CHUNK, []).append([g['id'], ' '.join(g['sans']), g['evals'], ' '.join(b if b and b != u else '-' for b, u in zip(g['bests'], g['ucis']))])
for k, rows in chunks.items():
    dump_lines(os.path.join(OUT, f'p{k}.json'), None, rows)
print(json.dumps({'games': len(games), 'positions': positions, 'byTc': cnt, 'chunks': len(chunks)}), file=sys.stderr)
for i in ideas: print(i['id'], '|', i['fig'], i['figLabel'], '|', i['data'], file=sys.stderr)
