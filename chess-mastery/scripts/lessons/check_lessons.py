"""Revisa con Stockfish ejercicios de jugada (solución, línea y alternativas), objetivos y demostraciones."""
import chess, chess.engine, json, sys
data = json.load(sys.stdin)
eng = chess.engine.SimpleEngine.popen_uci('/usr/games/stockfish')
eng.configure({'Threads': 4, 'Hash': 256})
NODES = int(sys.argv[1]) if len(sys.argv) > 1 else 1_000_000
def val(s):
    s = s.relative
    if s.is_mate():
        m = s.mate()
        return 100000 - m if m > 0 else -100000 - m
    return s.score()
def txt(s):
    s = s.relative
    return f"M{s.mate()}" if s.is_mate() else f"{s.score():+d}"
def top(b, k=4):
    return eng.analyse(b, chess.engine.Limit(nodes=NODES), multipv=k)
bad = 0
try:
    for ex in data:
        # Primero, que todas las jugadas sean legales (si no, el motor no puede revisarlas).
        try:
            t = chess.Board(ex['fen'])
            seq0 = ex['moves'] if ex['type'] == 'demo' else ([ex['solutions'][0]] + ex.get('line', []) if ex['type'] == 'move' else [])
            for san in seq0: t.push_san(san)
        except ValueError as e:
            bad += 1; print('MAL  ', ex['where'], 'jugada ilegal:', e); continue
        w = ex['where']; b = chess.Board(ex['fen'])
        probs, notes = [], []
        if ex['type'] == 'demo':
            for i, san in enumerate(ex['moves']):
                infos = top(b, 2)
                mv = b.parse_san(san)
                best = infos[0]
                if best['pv'][0] != mv:
                    # valor de la jugada mostrada
                    b2 = b.copy(); b2.push(mv)
                    if b2.is_checkmate(): played = 100000
                    else:
                        r = eng.analyse(b2, chess.engine.Limit(nodes=NODES))
                        played = -val(r['score'])
                    diff = val(best['score']) - played
                    if diff > 150 and not (played >= 99000 and val(best['score']) >= 99000):
                        notes.append(f"jugada {i+1} {san}: el motor prefiere {b.san(best['pv'][0])} ({txt(best['score'])}), pierde {diff}")
                b.push(mv)
            print(('AVISO ' if notes else 'OK    ') + w, 'demo', ' '.join(ex['moves']), '|', '; '.join(notes))
            continue
        if ex['type'] == 'goal':
            info = eng.analyse(b, chess.engine.Limit(nodes=NODES))
            sc = info['score'].relative
            g = ex['goal']; okg = True
            if g == 'mate': okg = sc.is_mate() and 0 < sc.mate() <= ex['maxMoves']
            elif g in ('promote', 'win-material'): okg = (sc.is_mate() and sc.mate() > 0) or (sc.score() or 0) > 150
            elif g == 'hold-draw': okg = not (sc.is_mate() and sc.mate() < 0) and (sc.score() or 0) > -150
            if not okg: bad += 1
            print(('OK    ' if okg else 'MAL   ') + w, f"objetivo {g} en {ex['maxMoves']}: {txt(info['score'])} |", b.variation_san(info['pv'][:8]))
            continue
        seq = [ex['solutions'][0]] + ex.get('line', [])
        sols = set(b.parse_san(s) for s in ex['solutions'])
        mate_ok = ex.get('verify') == 'mate'
        for ply, san in enumerate(seq):
            mv = b.parse_san(san)
            infos = top(b, 4)
            vals = [(i['pv'][0], val(i['score']), txt(i['score'])) for i in infos]
            best_v = vals[0][1]
            mine = [v for m_, v, _ in vals if m_ == mv]
            if not mine:
                b2 = b.copy(); b2.push(mv)
                mine_v = 100000 if b2.is_checkmate() else -val(eng.analyse(b2, chess.engine.Limit(nodes=NODES))['score'])
            else: mine_v = mine[0]
            if ply % 2 == 0:  # jugada del alumno
                accepted = sols if ply == 0 else {mv}
                if best_v - mine_v > 60 and not (mine_v >= 99000 and best_v >= 99000 and best_v - mine_v <= 1):
                    probs.append(f"ply{ply} {san}: mejor {b.san(vals[0][0])} {vals[0][2]}")
                for m_, v, t in vals:
                    if m_ in accepted: continue
                    b2 = b.copy(); b2.push(m_)
                    if b2.is_checkmate() and (mate_ok or ply > 0): continue  # el ejercicio acepta cualquier mate
                    if mine_v >= 99000:
                        if v >= mine_v: probs.append(f"ply{ply} otra mate igual: {b.san(m_)} {t}")
                    elif mine_v >= 400:
                        if v >= mine_v - 200 and v >= 300: probs.append(f"ply{ply} otra también gana: {b.san(m_)} {t}")
                    else:
                        if v >= mine_v - 80: probs.append(f"ply{ply} otra casi igual: {b.san(m_)} {t}")
            else:  # respuesta del rival
                if best_v - mine_v > 50 and not (best_v <= -99000 and mine_v <= -99000):
                    probs.append(f"ply{ply} respuesta {san} no es la mejor defensa: {b.san(vals[0][0])} {vals[0][2]}")
            b.push(mv)
        if ex.get('acceptWithinCp'): probs = [p for p in probs if 'otra' not in p]
        info = top(chess.Board(ex['fen']), 1)[0]
        if probs: bad += 1
        print(('MAL   ' if probs else 'OK    ') + w, ex['solutions'], ex.get('line', []), txt(info['score']), '|', '; '.join(probs))
finally:
    eng.quit()
print('PROBLEMAS:', bad)
