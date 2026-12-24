import type { Square } from '../chess/util';
import type { Arrow, Mark } from '../board/Board';

/**
 * Respuestas de ejercicios de casillas que se CALCULAN a partir de la posición
 * (así nunca pueden estar mal escritas a mano):
 *  - 'targets:e4'      casillas a las que puede ir la pieza de e4
 *  - 'attacks:e4'      casillas que ataca la pieza de e4
 *  - 'hanging:w'       piezas blancas que se pueden ganar
 *  - 'undefended:b'    piezas negras sin defensa
 *  - 'attacked:w'      piezas blancas atacadas
 *  - 'escape:b'        casillas libres del rey negro
 *  - 'controlled:b'    casillas vecinas del rey negro controladas por el rival
 *  - 'attackers:e5:w'  piezas blancas que atacan e5
 *  - 'checks'          casillas de origen de las piezas que pueden dar jaque
 *  - 'square:e4'       una casilla concreta (coordenadas)
 */
export type ComputedAnswer = string;

export interface MoveExercise {
  type: 'move';
  fen: string;
  /** Orientación del tablero (por defecto, el bando que mueve). */
  orientation?: 'w' | 'b';
  prompt: string;
  /** Jugadas aceptadas (SAN). La primera es la principal. */
  solutions: string[];
  /** Continuación forzada tras la primera jugada: [respuesta rival, tu jugada, ...]. */
  line?: string[];
  /** Si se indica, también se acepta cualquier jugada que el motor valore a menos de N cp de la mejor. */
  acceptWithinCp?: number;
  /** Comprobación automática que se valida en las pruebas. */
  verify?: 'mate' | 'fork' | 'pin' | 'skewer' | 'discovered' | 'double-check' | 'wins-material' | 'safe' | 'promotes' | 'castles' | 'en-passant';
  hints: string[];
  /** Pista 2: zona del tablero. */
  zone?: Square[];
  /** Pista 3: piezas importantes. */
  keyPieces?: Square[];
  explanation: string;
  /** Comentarios para errores frecuentes (SAN → explicación). */
  wrong?: Record<string, string>;
  concept?: string;
  marks?: Mark[];
  arrows?: Arrow[];
}

export interface SquaresExercise {
  type: 'squares';
  fen: string;
  prompt: string;
  answer: string[] | ComputedAnswer;
  /** Orientación del tablero (por defecto, blancas abajo). */
  orientation?: 'w' | 'b';
  hints: string[];
  explanation: string;
  concept?: string;
  marks?: Mark[];
  arrows?: Arrow[];
}

export interface ChoiceExercise {
  type: 'choice';
  fen?: string;
  orientation?: 'w' | 'b';
  prompt: string;
  options: { text: string; correct: boolean; why: string }[];
  hints?: string[];
  concept?: string;
  marks?: Mark[];
  arrows?: Arrow[];
}

export interface GoalExercise {
  type: 'goal';
  fen: string;
  orientation?: 'w' | 'b';
  prompt: string;
  goal: 'mate' | 'promote' | 'win-material' | 'hold-draw' | 'develop' | 'survive';
  /** Número máximo de jugadas propias para cumplir el objetivo. */
  maxMoves: number;
  /** Nivel del rival (1–10). */
  level: number;
  hints: string[];
  explanation: string;
  concept?: string;
  /** Para 'win-material': ventaja material mínima a alcanzar respecto al inicio. */
  materialGain?: number;
}

export type Exercise = MoveExercise | SquaresExercise | ChoiceExercise | GoalExercise;

export type Phase =
  | 'intuitiva' | 'tecnica' | 'demostracion' | 'ejemplo'
  | 'guiado' | 'independiente' | 'transferencia' | 'evaluacion';

export const PHASE_LABEL: Record<Phase, string> = {
  intuitiva: '1 · Idea sencilla',
  tecnica: '2 · Explicación técnica',
  demostracion: '3 · Demostración',
  ejemplo: '4 · Ejemplo paso a paso',
  guiado: '5 · Ejercicio guiado',
  independiente: '6 · Ejercicio independiente',
  transferencia: '8 · Nueva posición',
  evaluacion: '9 · Evaluación',
};

export interface DemoMove { san: string; text: string; arrows?: Arrow[]; marks?: Mark[] }

export type Step =
  | { kind: 'explain'; phase: 'intuitiva' | 'tecnica'; title: string; text: string; fen?: string; marks?: Mark[]; arrows?: Arrow[]; terms?: Record<string, string>; /** Por defecto, blancas abajo. */ orientation?: 'w' | 'b' }
  | { kind: 'demo'; phase: 'demostracion' | 'ejemplo'; title: string; fen: string; intro: string; moves: DemoMove[]; marks?: Mark[]; arrows?: Arrow[] }
  | { kind: 'exercise'; phase: 'guiado' | 'independiente' | 'transferencia'; title: string; exercise: Exercise }
  | { kind: 'assessment'; phase: 'evaluacion'; title: string; exercises: Exercise[]; pass: number };

export type ModuleId = 'fundamentos' | 'pensar' | 'aperturas' | 'tacticas' | 'estrategia' | 'mate' | 'finales' | 'avanzado';

export interface Lesson {
  id: string;
  level: number;
  module: ModuleId;
  title: string;
  concept: string;
  summary: string;
  /** Lecciones que conviene dominar antes. */
  requires?: string[];
  steps: Step[];
}

export interface Concept { id: string; name: string; module: ModuleId; description: string }
