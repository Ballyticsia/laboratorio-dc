"""Analiza con Stockfish cada posición de cada partida del PGN. Reanudable: salta las ya hechas.

Necesita python-chess y Stockfish (aquí, Stockfish 16 de Ubuntu en /usr/games/stockfish).
Uso: python3 -I analyze.py Carlsen.pgn all.jsonl 40000
Escribe una línea JSON por partida: {"i": índice en el PGN, "a": [[evaluación blancas (cp; mate ±(30000-n)), mejor jugada UCI], ...]}.
Con 4 procesos y 40.000 nodos por posición, las 2.851 partidas tardan alrededor de una hora y cuarto.
"""
import chess, chess.engine, chess.pgn, json, sys, os
from multiprocessing import Pool

SRC, OUT, NODES = sys.argv[1], sys.argv[2], int(sys.argv[3])
eng = None

def init():
    global eng
    eng = chess.engine.SimpleEngine.popen_uci('/usr/games/stockfish')
    eng.configure({'Threads': 1, 'Hash': 32})

def work(item):
    idx, sans, fen = item
    b = chess.Board(fen) if fen else chess.Board()
    out = []
    try:
        for i in range(len(sans) + 1):
            if b.is_game_over():
                out.append([None, None]); 
                if i < len(sans): b.push_san(sans[i])
                continue
            info = eng.analyse(b, chess.engine.Limit(nodes=NODES))
            sc = info['score'].white().score(mate_score=30000)
            pv = info.get('pv') or []
            out.append([sc, pv[0].uci() if pv else None])
            if i < len(sans): b.push_san(sans[i])
    except Exception as e:
        return idx, None, str(e)
    return idx, out, None

def games():
    f = open(SRC, encoding='latin-1')
    idx = 0
    while True:
        g = chess.pgn.read_game(f)
        if g is None: break
        b = g.board(); sans = []
        ok = not g.errors
        if ok:
            for mv in g.mainline_moves():
                sans.append(b.san(mv)); b.push(mv)
        yield idx, (sans if ok and sans else None), g.headers.get('FEN')
        idx += 1

if __name__ == '__main__':
    done = set()
    if os.path.exists(OUT):
        for line in open(OUT):
            done.add(json.loads(line)['i'])
    todo = [(i, s, f) for i, s, f in games() if s and i not in done]
    print('pendientes', len(todo), 'hechas', len(done), flush=True)
    with Pool(4, initializer=init) as pool, open(OUT, 'a') as fo:
        for k, (idx, out, err) in enumerate(pool.imap_unordered(work, todo, chunksize=2)):
            fo.write(json.dumps({'i': idx, 'a': out, 'e': err}) + '\n'); fo.flush()
            if k % 100 == 0: print(k, 'de', len(todo), flush=True)
    print('fin', flush=True)
